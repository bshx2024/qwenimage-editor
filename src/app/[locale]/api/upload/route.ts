import { NextResponse } from "next/server";
import { R2, r2Bucket, storageURL } from "~/libs/R2";
import { v4 as uuidv4 } from "uuid";
import { getAISettings } from "~/servers/keyValue";
import { uploadImageToKie } from "~/libs/kieai";
import { scanImageSafety } from "~/servers/contentSafety";
import {
  extractClientIp,
  isUserOrIpBanned,
  recordSafetyAllow,
  recordSafetyBlock,
} from "~/servers/moderation";

// In-memory rate limiting map: max 10 uploads per 60s per IP
const uploadRateLimitMap = new Map<string, { count: number; resetAt: number }>();

function checkUploadRateLimit(req: Request): boolean {
  try {
    const forwarded =
      req.headers.get("cf-connecting-ip") ||
      req.headers.get("x-forwarded-for") ||
      req.headers.get("x-real-ip");
    const ip = forwarded ? forwarded.split(",")[0].trim() : "127.0.0.1";
    const now = Date.now();
    const windowMs = 60 * 1000;
    const maxUploads = 10;

    // Periodic cleanup of expired entries
    if (uploadRateLimitMap.size > 2000) {
      uploadRateLimitMap.forEach((val, key) => {
        if (now > val.resetAt) {
          uploadRateLimitMap.delete(key);
        }
      });
    }

    const current = uploadRateLimitMap.get(ip);
    if (!current || now > current.resetAt) {
      uploadRateLimitMap.set(ip, { count: 1, resetAt: now + windowMs });
      return true;
    }

    if (current.count >= maxUploads) {
      return false;
    }

    current.count += 1;
    return true;
  } catch {
    return true;
  }
}

/**
 * Helper to moderate image (Base64 Data URL or URL) via SeeAPI BEFORE storage upload (Fail-Closed).
 * Cleans up R2 object if a post-upload key is ever passed.
 */
async function auditAndVerifyUrl(
  imageInput: string,
  r2Key?: string,
  context?: { ip?: string; userId?: string }
): Promise<{ allowed: boolean; response?: NextResponse }> {
  try {
    const safety = await scanImageSafety(imageInput);
    if (!safety.safe) {
      console.warn(
        `[ContentSafety] Upload blocked! Categories: ${safety.categories.join(", ")}, input: ${imageInput.slice(0, 60)}`
      );

      await recordSafetyBlock({
        userId: context?.userId,
        ip: context?.ip,
        endpoint: "/api/upload",
        action: safety.action,
        categories: safety.categories,
        taskId: safety.taskId,
      }).catch(() => {});

      // Delete from R2 if a key was provided
      if (r2Key && r2Bucket && process.env.R2_ACCOUNT_ID) {
        await R2.deleteObject({ Bucket: r2Bucket, Key: r2Key })
          .promise()
          .catch((delErr) => {
            console.warn("[ContentSafety] Failed to delete blocked image from R2:", delErr);
          });
      }

      return {
        allowed: false,
        response: NextResponse.json(
          {
            error:
              safety.message ||
              "The uploaded image was flagged for violating content safety policies (NSFW / prohibited content).",
            safetyBlock: true,
            categories: safety.categories,
          },
          { status: 400 }
        ),
      };
    }

    await recordSafetyAllow({
      userId: context?.userId,
      ip: context?.ip,
    }).catch(() => {});

    return { allowed: true };
  } catch (auditErr: any) {
    console.error("[ContentSafety] Image moderation check error (Fail-Closed):", auditErr);
    await recordSafetyBlock({
      userId: context?.userId,
      ip: context?.ip,
      endpoint: "/api/upload",
      action: "block",
      categories: ["moderation_error"],
    }).catch(() => {});

    return {
      allowed: false,
      response: NextResponse.json(
        {
          error: "Image safety verification failed and upload was blocked.",
          safetyBlock: true,
          categories: ["moderation_error"],
        },
        { status: 400 }
      ),
    };
  }
}

export async function POST(req: Request) {
  try {
    const clientIp = extractClientIp(req) || "127.0.0.1";

    // 0. Consecutive Violation Ban Check
    const banStatus = await isUserOrIpBanned({ ip: clientIp });
    if (banStatus.banned) {
      return NextResponse.json(
        { error: banStatus.reason || "Access suspended due to repeated content safety violations.", safetyBlock: true },
        { status: 403 }
      );
    }

    // 1. IP Rate Limiting gate
    if (!checkUploadRateLimit(req)) {
      return NextResponse.json(
        { error: "Too many upload requests. Please slow down and try again later." },
        { status: 429 }
      );
    }

    const contentType = req.headers.get("content-type") || "";

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const file = formData.get("file") as File | null;
      if (!file) {
        return NextResponse.json({ error: "No file provided" }, { status: 400 });
      }

      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);
      const ext = file.name ? file.name.split(".").pop() || "png" : "png";
      const key = `uploads/${uuidv4()}.${ext}`;
      const mime = file.type || "image/png";

      // Convert in memory to Base64 Data URL and scan BEFORE uploading to R2 or KIE CDN
      const base64 = buffer.toString("base64");
      const dataUrl = `data:${mime};base64,${base64}`;
      const preUploadAudit = await auditAndVerifyUrl(dataUrl, undefined, { ip: clientIp });
      if (!preUploadAudit.allowed && preUploadAudit.response) {
        return preUploadAudit.response;
      }

      // 1. Cloudflare R2 Upload (if configured)
      if (r2Bucket && process.env.R2_ACCOUNT_ID) {
        try {
          await R2.upload({
            Bucket: r2Bucket,
            Key: key,
            Body: buffer,
            ContentType: mime,
          }).promise();
          const publicUrl = `${storageURL}/${key}`;
          return NextResponse.json({ url: publicUrl });
        } catch (r2Err) {
          console.warn("R2 upload error, falling back:", r2Err);
        }
      }

      // 2. KIE AI Cloud Storage Upload (free public CDN URL for downstream model tasks)
      try {
        const aiSettings = await getAISettings().catch(() => null);
        if (aiSettings?.kieApiKey) {
          const kieUrl = await uploadImageToKie(dataUrl, aiSettings.kieApiKey);
          if (kieUrl && (kieUrl.startsWith("http://") || kieUrl.startsWith("https://"))) {
            return NextResponse.json({ url: kieUrl });
          }
        }
      } catch (kieErr) {
        console.warn("KIE storage upload fallback:", kieErr);
      }

      // 3. Fallback to Data URL (already audited in memory above)
      return NextResponse.json({ url: dataUrl });
    }

    // JSON base64 support
    let json: any = null;
    try {
      json = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON or unsupported upload format" }, { status: 400 });
    }

    if (json?.imageBase64) {
      const rawInput = String(json.imageBase64).trim();
      const dataUrl = rawInput.startsWith("data:image/")
        ? rawInput
        : `data:image/png;base64,${rawInput}`;

      // Scan in memory BEFORE uploading to R2 or KIE CDN
      const preUploadAudit = await auditAndVerifyUrl(dataUrl, undefined, { ip: clientIp });
      if (!preUploadAudit.allowed && preUploadAudit.response) {
        return preUploadAudit.response;
      }

      const base64Data = dataUrl.replace(/^data:image\/\w+;base64,/, "");
      const buffer = Buffer.from(base64Data, "base64");
      const key = `uploads/${uuidv4()}.png`;

      if (r2Bucket && process.env.R2_ACCOUNT_ID) {
        try {
          await R2.upload({
            Bucket: r2Bucket,
            Key: key,
            Body: buffer,
            ContentType: "image/png",
          }).promise();
          const publicUrl = `${storageURL}/${key}`;
          return NextResponse.json({ url: publicUrl });
        } catch (r2Err) {
          console.warn("R2 upload error:", r2Err);
        }
      }

      try {
        const aiSettings = await getAISettings().catch(() => null);
        if (aiSettings?.kieApiKey) {
          const kieUrl = await uploadImageToKie(dataUrl, aiSettings.kieApiKey);
          if (kieUrl && (kieUrl.startsWith("http://") || kieUrl.startsWith("https://"))) {
            return NextResponse.json({ url: kieUrl });
          }
        }
      } catch (kieErr) {
        console.warn("KIE storage upload fallback:", kieErr);
      }

      // Fallback Data URL (already audited in memory above)
      return NextResponse.json({ url: dataUrl });
    }

    return NextResponse.json({ error: "Unsupported upload format" }, { status: 400 });
  } catch (error: any) {
    console.error("Upload error:", error);
    return NextResponse.json({ error: error?.message || "Upload failed" }, { status: 500 });
  }
}
