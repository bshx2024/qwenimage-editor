import { R2, r2Bucket, storageURL } from "~/libs/R2";
import { getDb } from "~/libs/db";
import { countSticker } from "~/servers/keyValue";
import { scanImageSafety } from "~/servers/contentSafety";
import { recordSafetyBlock } from "~/servers/moderation";
import { v4 as uuidv4 } from "uuid";

export const POST = async (req: Request) => {
  try {
    const query = new URL(req.url).searchParams;
    const uid = query.get("uid");

    if (!uid) {
      return Response.json({ error: "Missing uid parameter" }, { status: 400 });
    }

    const json = await req.json();
    const rawOutput = json.output;
    const taskStatus = json.status;
    console.log("callByReplicate received for uid:", uid, "status:", taskStatus, "output:", rawOutput);

    // If Replicate explicitly reported failure or canceled
    if (taskStatus === 'failed' || taskStatus === 'canceled' || json.error) {
      const errorMsg = json.error || `Replicate task ${taskStatus}`;
      const { markWorkFailedAndRefund } = await import('~/servers/manageUserTimes');
      await markWorkFailedAndRefund(uid, typeof errorMsg === 'string' ? errorMsg : JSON.stringify(errorMsg));
      return Response.json({ msg: 200, uid, status: 'failed' });
    }

    // Replicate may return string, array of strings, or object
    const rawList: string[] = Array.isArray(rawOutput)
      ? rawOutput
      : typeof rawOutput === "string"
      ? [rawOutput]
      : [];

    if (rawList.length === 0 && taskStatus === 'succeeded') {
      const { markWorkFailedAndRefund } = await import('~/servers/manageUserTimes');
      await markWorkFailedAndRefund(uid, 'No output image generated');
      return Response.json({ msg: 200, uid, status: 'failed' });
    }

    const output_urls: string[] = [];
    const uploadedKeys: string[] = [];

    for (let i = 0; i < rawList.length; i++) {
      const url = rawList[i];
      let finalUrl = url;
      let currentKey = "";

      if (r2Bucket && process.env.R2_ACCOUNT_ID) {
        try {
          const currentFileContent = await fetch(url)
            .then((v) => v.arrayBuffer())
            .then(Buffer.from);

          currentKey = `generated/${uuidv4()}.png`;
          await R2.upload({
            Bucket: r2Bucket,
            Key: currentKey,
            Body: currentFileContent,
            ContentType: "image/png",
          }).promise();

          finalUrl = `${storageURL}/${currentKey}`;
          uploadedKeys.push(currentKey);
        } catch (r2Err) {
          console.warn("R2 transfer failed, using direct URL:", r2Err);
        }
      }

      // Output Gate: Synchronously verify generated image via SeeAPI (Fail-Closed) before marking status=1
      const outputSafety = await scanImageSafety(finalUrl);
      if (!outputSafety.safe) {
        console.warn(`[ContentSafety] Replicate output blocked for uid ${uid}: ${outputSafety.categories?.join(", ")}`);
        for (const k of uploadedKeys) {
          if (r2Bucket && process.env.R2_ACCOUNT_ID) {
            await R2.deleteObject({ Bucket: r2Bucket, Key: k }).promise().catch(() => {});
          }
        }
        try {
          const db = getDb();
          const workRes = await db.query("SELECT user_id FROM works WHERE uid=$1", [uid]);
          const workUserId = workRes.rows[0]?.user_id || "";
          await recordSafetyBlock({
            userId: workUserId,
            endpoint: "/api/generate/callByReplicate",
            action: outputSafety.action,
            categories: outputSafety.categories,
            taskId: outputSafety.taskId,
          }).catch(() => {});
          await db.query(
            "update works set output_url=$1, status=$2, revised_text=$3, updated_at=now() where uid=$4",
            [JSON.stringify([]), 2, "The generated image violated content safety guidelines and was blocked.", uid]
          );
        } catch (dbErr) {
          console.warn("DB update failed on blocked output in callByReplicate:", dbErr);
        }
        return Response.json({ msg: 200, uid, status: "blocked" });
      }

      output_urls.push(finalUrl);
    }

    const output_url = JSON.stringify(output_urls);

    try {
      const db = getDb();
      const results = await db.query("select * from works where uid=$1", [uid]);
      const rows = results.rows;
      if (rows.length > 0) {
        const row = rows[0];
        if (row.is_public) {
          await countSticker("countSticker", 1);
        }
        await db.query(
          "update works set output_url=$1, status=$2, updated_at=now() where uid=$3",
          [output_url, 1, uid]
        );
      }
    } catch (dbErr) {
      console.warn("DB update failed in callByReplicate:", dbErr);
    }

    return Response.json({ msg: 200, uid, count: output_urls.length });
  } catch (err: any) {
    console.error("Webhook processing error:", err);
    return Response.json({ error: err?.message || "Internal error" }, { status: 500 });
  }
};
