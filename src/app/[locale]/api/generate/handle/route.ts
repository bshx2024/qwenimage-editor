import { getUserById } from "~/servers/user";
import { checkUserTimes, countDownUserTimes } from "~/servers/manageUserTimes";
import { v4 as uuidv4 } from "uuid";
import { getReplicateClient } from "~/libs/replicateClient";
import { getQwenEditInput, getQwenGeneratorInput } from "~/libs/replicate";
import { getDb } from "~/libs/db";
import { getLanguage } from "~/servers/language";
import { checkSubscribe } from "~/servers/subscribe";
import { checkSensitiveInputText, inspectSensitiveInputText } from "~/servers/checkInput";
import { getAISettings, getSetting, setSetting } from "~/servers/keyValue";
import { submitBailianTask, processBailianTaskInBackground } from "~/libs/bailian";
import { submitKieTask } from "~/libs/kieai";
import { scanPromptSafety, scanImageSafety } from "~/servers/contentSafety";
import {
  extractClientIp,
  isUserOrIpBanned,
  recordSafetyAllow,
  recordSafetyBlock,
} from "~/servers/moderation";

export async function POST(req: Request) {
  try {
    const json = await req.json();
    const textStr = json.textStr || "";
    const user_id = json.user_id || "";
    // Enforce strict UGC privacy: All user and guest generations are private by default
    // Public gallery exposure is strictly restricted to admin-curated works to prevent unmoderated NSFW contamination
    const is_public = false;
    let imageUrl = json.imageUrl || ""; // Input image for editing
    if (imageUrl && imageUrl.startsWith("/")) {
      const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.qwenimage-editor.com").replace(/\/+$/, "");
      imageUrl = `${siteUrl}${imageUrl}`;
    }
    const taskType = json.taskType || (imageUrl ? "image_edit" : "text2image");
    const requestedModel = String(json.model || "");
    const aspectRatio = String(json.aspectRatio || "1:1");

    // Compute target dimensions & size string for text-to-image / image-edit
    let resolvedSize = "1024*1024";
    let width = 1024;
    let height = 1024;

    if (aspectRatio === "auto") {
      resolvedSize = imageUrl ? "auto" : "1024*1024";
    } else if (aspectRatio === "16:9") {
      resolvedSize = "1344*768";
      width = 1344;
      height = 768;
    } else if (aspectRatio === "9:16") {
      resolvedSize = "768*1344";
      width = 768;
      height = 1344;
    } else if (aspectRatio === "4:3") {
      resolvedSize = "1152*864";
      width = 1152;
      height = 864;
    } else if (aspectRatio === "3:4") {
      resolvedSize = "864*1152";
      width = 864;
      height = 1152;
    } else if (json.size) {
      resolvedSize = String(json.size).replace("x", "*");
      const parts = resolvedSize.split("*");
      if (parts.length === 2 && !isNaN(Number(parts[0])) && !isNaN(Number(parts[1]))) {
        width = Number(parts[0]);
        height = Number(parts[1]);
      }
    }

    // Differentiated Credit Deduction:
    // Standard models (Qwen-Image-2.1 Inpaint, 1K): 1 Credit
    // 2K / Plus / Pro models (Qwen-Image-2.1 2K): 2 Credits
    const isProModel =
      requestedModel.includes("2k") ||
      requestedModel.includes("2K") ||
      requestedModel.includes("pro") ||
      requestedModel.includes("plus") ||
      requestedModel.includes("3.0");
    const creditCost = isProModel ? 2 : 1;

    const clientIp = extractClientIp(req) || "127.0.0.1";

    // 1. Enforce strict authentication (no anonymous / guest generation allowed)
    if (!user_id || user_id === "guest" || user_id === "undefined" || user_id === "null") {
      return Response.json(
        {
          error: "LOGIN_REQUIRED",
          msg: "Please sign in to generate or edit images.",
          status: 601,
        },
        { status: 401 }
      );
    }

    const resultsUser = await getUserById(user_id);
    if (!resultsUser?.email) {
      return Response.json(
        { error: "LOGIN_REQUIRED", msg: "Login to continue.", status: 601 },
        { status: 401 }
      );
    }

    // 2. Consecutive Violation Ban Check
    const banStatus = await isUserOrIpBanned({ userId: user_id, ip: clientIp });
    if (banStatus.banned) {
      return Response.json(
        {
          error: "ACCOUNT_BANNED",
          msg: banStatus.reason || "Your account or IP has been suspended due to repeated content safety violations.",
          status: 403,
          safetyBlock: true,
        },
        { status: 403 }
      );
    }

    const checkSubscribeStatus = await checkSubscribe(user_id);

    if (!checkSubscribeStatus) {
      const check = await checkUserTimes(user_id, creditCost);
      if (!check) {
        return Response.json({ msg: "Pricing to continue.", status: 602 });
      }
    }

    const checkSensitive = await inspectSensitiveInputText(textStr);
    if (!checkSensitive.isSafe) {
      await recordSafetyBlock({
        userId: user_id,
        ip: clientIp,
        endpoint: "/api/generate/handle",
        action: "block",
        categories: [checkSensitive.matchedWord || "sensitive_keyword"],
      }).catch(() => {});
      return Response.json(
        {
          msg: "Your prompt contains prohibited, NSFW, or sensitive content and cannot be processed.",
          status: 400,
          safetyBlock: true,
          matchedReason: checkSensitive.reason,
        },
        { status: 400 }
      );
    }

    // Waffo Content Safety Screening API check
    const safetyCheck = await scanPromptSafety(textStr, json.locale || 'en');
    if (!safetyCheck.safe) {
      await recordSafetyBlock({
        userId: user_id,
        ip: clientIp,
        endpoint: "/api/generate/handle",
        action: safetyCheck.action,
        categories: safetyCheck.matchedCategories || [safetyCheck.reasonCode || "prompt_blocked"],
        taskId: safetyCheck.requestId,
      }).catch(() => {});
      return Response.json(
        {
          msg: safetyCheck.message || "Prompt contains restricted content. Generation aborted.",
          status: 400,
          safetyBlock: true,
          reasonCode: safetyCheck.reasonCode,
          requestId: safetyCheck.requestId
        },
        { status: 400 }
      );
    }

    // SeeAPI Image NSFW Content Screening (for image edit / reference image tasks, supporting both URLs and Base64 Data URLs)
    if (imageUrl) {
      const imageSafety = await scanImageSafety(imageUrl, json.locale || 'en');
      if (!imageSafety.safe) {
        await recordSafetyBlock({
          userId: user_id,
          ip: clientIp,
          endpoint: "/api/generate/handle",
          action: imageSafety.action,
          categories: imageSafety.categories,
          taskId: imageSafety.taskId,
        }).catch(() => {});
        return Response.json(
          {
            msg: imageSafety.message || "The input/reference image contains NSFW or prohibited content and cannot be processed.",
            status: 400,
            safetyBlock: true,
            categories: imageSafety.categories,
            taskId: imageSafety.taskId,
          },
          { status: 400 }
        );
      }
    }

    await recordSafetyAllow({ userId: user_id, ip: clientIp }).catch(() => {});

    const uid = uuidv4();
    const origin_language = await getLanguage(textStr);

    // Retrieve active AI Provider settings from DB / Environment
    const aiSettings = await getAISettings();
    const activeProvider = aiSettings.provider;
    let revisedText = textStr;

    let initialOutputUrl = "";
    let dispatched = false;

    // 1. Primary Route: KIE AI (Qwen-Image-2.1 @ $0.02/image) with Bailian Standby Failover
    if (activeProvider === 'kie' && aiSettings.kieApiKey) {
      try {
        const kieTask = await submitKieTask({
          uid,
          prompt: textStr,
          imageUrl: imageUrl || undefined,
          taskType: imageUrl ? "image_edit" : "text2image",
          model: requestedModel || "qwen2-1/text-to-image",
          apiKey: aiSettings.kieApiKey,
          baseUrl: aiSettings.kieBaseUrl,
          aspectRatio,
          size: resolvedSize,
        });

        if (kieTask?.taskId) {
          initialOutputUrl = `kie:${kieTask.taskId}`;
          await setSetting(`kie_task_${uid}`, kieTask.taskId).catch(() => {});
          dispatched = true;
        }
      } catch (kieErr: any) {
        console.warn('[KIE AI] Task dispatch failed, checking Bailian fallback:', kieErr?.message);
        if (!aiSettings.bailianApiKey) {
          throw kieErr;
        }
      }
    }

    // 2. Bailian Route (Primary if provider === 'bailian', or Fallback for KIE AI)
    if (!dispatched && aiSettings.bailianApiKey && (activeProvider === 'bailian' || activeProvider === 'kie')) {
      const bailianTask = await submitBailianTask({
        uid,
        prompt: textStr,
        imageUrl: imageUrl || undefined,
        taskType: imageUrl ? "image_edit" : "text2image",
        model: requestedModel || aiSettings.bailianModel || "wanx2.1-t2i-turbo",
        apiKey: aiSettings.bailianApiKey,
        baseUrl: aiSettings.bailianBaseUrl,
        size: resolvedSize,
      });

      if (bailianTask?.taskId) {
        initialOutputUrl = `bailian:${bailianTask.taskId}`;
      }

      await setSetting(`bailian_task_${uid}`, bailianTask.taskId).catch(() => {});
      processBailianTaskInBackground(
        uid,
        bailianTask.taskId,
        aiSettings.bailianApiKey,
        aiSettings.bailianBaseUrl
      );
      dispatched = true;
    }

    // 3. Fallback Route: Replicate (Legacy)
    if (!dispatched) {
      const replicateClient = getReplicateClient(aiSettings.replicateToken);
      let input: any;
      let predictionParams: any = {
        webhook: `${process.env.REPLICATE_WEBHOOK || process.env.NEXT_PUBLIC_SITE_URL}/api/generate/callByReplicate?uid=${uid}`,
        webhook_events_filter: ["completed"],
      };

      if (imageUrl) {
        input = await getQwenEditInput(imageUrl, textStr, checkSubscribeStatus);
        if (process.env.REPLICATE_EDIT_VERSION) {
          predictionParams.version = process.env.REPLICATE_EDIT_VERSION;
        } else {
          predictionParams.model = "qwen/qwen-image-edit";
        }
      } else {
        input = await getQwenGeneratorInput(textStr, checkSubscribeStatus, { width, height });
        if (process.env.REPLICATE_API_VERSION) {
          predictionParams.version = process.env.REPLICATE_API_VERSION;
        } else {
          predictionParams.model = "qwen/qwen-image-2.1";
        }
      }

      predictionParams.input = input;
      revisedText = input?.prompt || textStr;
      const prediction = await replicateClient.predictions.create(predictionParams);
      initialOutputUrl = prediction.id;
    }

    // Save record to database with fallback if new columns aren't migrated yet
    try {
      const db = getDb();
      try {
        await db.query(
          "insert into works(uid, input_text, output_url, is_public, status, user_id, revised_text, is_origin, origin_language, current_language, input_image_url, task_type) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)",
          [
            uid,
            textStr,
            initialOutputUrl,
            is_public,
            0,
            user_id,
            revisedText,
            true,
            origin_language,
            origin_language,
            imageUrl,
            taskType,
          ]
        );
      } catch (colErr) {
        // Fallback for base table without new columns
        await db.query(
          "insert into works(uid, input_text, output_url, is_public, status, user_id, revised_text, is_origin, origin_language, current_language) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)",
          [
            uid,
            textStr,
            initialOutputUrl,
            is_public,
            0,
            user_id,
            revisedText,
            true,
            origin_language,
            origin_language,
          ]
        );
      }
    } catch (dbErr) {
      console.warn("DB insert error in generate/handle:", dbErr);
    }

    // Deduct credits for authenticated user
    if (!checkSubscribeStatus) {
      await countDownUserTimes(user_id, creditCost).catch(() => {});
    }

    return Response.json({ uid });
  } catch (error: any) {
    console.error("Generate error:", error);
    return Response.json(
      { error: error?.message || "Generation request failed", status: 500 },
      { status: 500 }
    );
  }
}
