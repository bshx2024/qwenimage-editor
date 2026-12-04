import {getDb} from "~/libs/db";
import {getArrayUrlResult} from "~/configs/buildLink";
import {getAISettings, getSetting, countSticker} from "~/servers/keyValue";
import {queryBailianTask} from "~/libs/bailian";
import {queryKieTask} from "~/libs/kieai";
import {R2, r2Bucket, storageURL} from "~/libs/R2";
import {scanImageSafety} from "~/servers/contentSafety";
import {recordSafetyBlock} from "~/servers/moderation";
import {v4 as uuidv4} from "uuid";

export const revalidate = 0;

export const GET = async (req: Request) => {
  const query = new URL(req.url).searchParams;

  const userId = query.get("userId");
  const uid = query.get("uid");

  const result = {
    status: 404,
    uid: uid,
    input_text: '',
    output_url: [] as any[],
    is_public: false,
    message: 'error',
    user_id: userId,
    revised_text: ''
  };

  const isGuestQuery = !userId || userId === 'undefined' || userId === 'guest';

  const db = getDb();

  let results;
  if (!isGuestQuery && process.env.NEXT_PUBLIC_CHECK_GOOGLE_LOGIN != '0') {
    results = await db.query('select * from works where uid=$1 and user_id=$2 and is_origin=$3 and is_delete=$4', [uid, userId, true, false]);
  } else {
    results = await db.query('select * from works where uid=$1 and is_origin=$2 and is_delete=$3', [uid, true, false]);
  }

  const resultData = results.rows;
  if (resultData.length <= 0) {
    return Response.json(result);
  }

  const data = resultData[0];

  // If work is still pending, poll KIE AI task on-demand (Primary)
  if (data.status === 0 && uid) {
    try {
      let kieTaskId = '';
      if (typeof data.output_url === 'string' && data.output_url.startsWith('kie:')) {
        kieTaskId = data.output_url.replace('kie:', '').trim();
      } else {
        kieTaskId = await getSetting(`kie_task_${uid}`).catch(() => '');
      }

      if (kieTaskId) {
        const aiSettings = await getAISettings();
        if (aiSettings.kieApiKey) {
          const taskData = await queryKieTask(
            kieTaskId,
            aiSettings.kieApiKey,
            aiSettings.kieBaseUrl
          );

          if (taskData.status === 'success' && taskData.outputUrl) {
            let finalUrl = taskData.outputUrl;
            let currentKey = '';
            if (r2Bucket && process.env.R2_ACCOUNT_ID) {
              try {
                const fileContent = await fetch(taskData.outputUrl)
                  .then((v) => v.arrayBuffer())
                  .then(Buffer.from);
                currentKey = `generated/${uuidv4()}.png`;
                await R2.upload({
                  Bucket: r2Bucket,
                  Key: currentKey,
                  Body: fileContent,
                  ContentType: 'image/png',
                }).promise();
                finalUrl = `${storageURL}/${currentKey}`;
              } catch (r2Err) {
                console.warn('[KIE AI] R2 upload error, keeping source URL:', r2Err);
              }
            }

            // Output Gate: Content Safety scan on generated image (Fail-Closed)
            const outputSafety = await scanImageSafety(finalUrl);
            if (!outputSafety.safe) {
              console.warn(`[ContentSafety] Output blocked for uid ${uid}: ${outputSafety.categories?.join(', ')}`);
              await recordSafetyBlock({
                userId: data.user_id,
                endpoint: '/api/works/getResultInfo',
                action: outputSafety.action,
                categories: outputSafety.categories,
                taskId: outputSafety.taskId,
              }).catch(() => {});
              if (currentKey && r2Bucket && process.env.R2_ACCOUNT_ID) {
                await R2.deleteObject({ Bucket: r2Bucket, Key: currentKey }).promise().catch(() => {});
              }
              const blockMsg = "The generated image violated content safety guidelines and was blocked.";
              await db.query(
                'UPDATE works SET output_url = $1, status = 2, revised_text = $2, updated_at = NOW() WHERE uid = $3',
                [JSON.stringify([]), blockMsg, uid]
              );
              data.status = 2;
              data.message = blockMsg;
              data.output_url = JSON.stringify([]);
              return Response.json(result);
            }

            if (data.is_public) {
              await countSticker('countSticker', 1).catch(() => {});
            }

            await db.query(
              'UPDATE works SET output_url = $1, status = 1, updated_at = NOW() WHERE uid = $2',
              [JSON.stringify([finalUrl]), uid]
            );
            data.status = 1;
            data.output_url = JSON.stringify([finalUrl]);
          } else if (taskData.status === 'fail') {
            const errorMsg = taskData.message || 'KIE AI generation failed';
            const { markWorkFailedAndRefund } = await import('~/servers/manageUserTimes');
            await markWorkFailedAndRefund(uid, errorMsg);
            data.status = 2;
            data.message = errorMsg;
          }
        }
      }
    } catch (pollErr: any) {
      console.warn('[KIE AI Poll] Error querying task status:', pollErr?.message);
    }
  }

  // If work is still pending, poll Bailian task on-demand (Fallback / Standby)
  if (data.status === 0 && uid) {
    try {
      let bailianTaskId = '';
      if (typeof data.output_url === 'string' && data.output_url.startsWith('bailian:')) {
        bailianTaskId = data.output_url.replace('bailian:', '').trim();
      } else {
        bailianTaskId = await getSetting(`bailian_task_${uid}`).catch(() => '');
      }

      if (bailianTaskId) {
        const aiSettings = await getAISettings();
        if ((aiSettings.provider === 'bailian' || aiSettings.provider === 'kie') && aiSettings.bailianApiKey) {
          const taskData = await queryBailianTask(
            bailianTaskId,
            aiSettings.bailianApiKey,
            aiSettings.bailianBaseUrl
          );
          const taskStatus = taskData?.output?.task_status;

          if (taskStatus === 'SUCCEEDED') {
            const rawUrl = taskData?.output?.results?.[0]?.url || '';
            if (rawUrl) {
              let finalUrl = rawUrl;
              let currentKey = '';
              if (r2Bucket && process.env.R2_ACCOUNT_ID) {
                try {
                  const fileContent = await fetch(rawUrl)
                    .then((v) => v.arrayBuffer())
                    .then(Buffer.from);
                  currentKey = `generated/${uuidv4()}.png`;
                  await R2.upload({
                    Bucket: r2Bucket,
                    Key: currentKey,
                    Body: fileContent,
                    ContentType: 'image/png',
                  }).promise();
                  finalUrl = `${storageURL}/${currentKey}`;
                } catch (r2Err) {
                  console.warn('[Bailian] R2 upload error, keeping OSS URL:', r2Err);
                }
              }

              // Output Gate: Content Safety scan on generated image (Fail-Closed)
              const outputSafety = await scanImageSafety(finalUrl);
              if (!outputSafety.safe) {
                console.warn(`[ContentSafety] Bailian output blocked for uid ${uid}: ${outputSafety.categories?.join(', ')}`);
                await recordSafetyBlock({
                  userId: data.user_id,
                  endpoint: '/api/works/getResultInfo',
                  action: outputSafety.action,
                  categories: outputSafety.categories,
                  taskId: outputSafety.taskId,
                }).catch(() => {});
                if (currentKey && r2Bucket && process.env.R2_ACCOUNT_ID) {
                  await R2.deleteObject({ Bucket: r2Bucket, Key: currentKey }).promise().catch(() => {});
                }
                const blockMsg = "The generated image violated content safety guidelines and was blocked.";
                await db.query(
                  'UPDATE works SET output_url = $1, status = 2, revised_text = $2, updated_at = NOW() WHERE uid = $3',
                  [JSON.stringify([]), blockMsg, uid]
                );
                data.status = 2;
                data.message = blockMsg;
                data.output_url = JSON.stringify([]);
                return Response.json(result);
              }

              if (data.is_public) {
                await countSticker('countSticker', 1).catch(() => {});
              }

              await db.query(
                'UPDATE works SET output_url = $1, status = 1, updated_at = NOW() WHERE uid = $2',
                [JSON.stringify([finalUrl]), uid]
              );
              data.status = 1;
              data.output_url = JSON.stringify([finalUrl]);
            }
          } else if (taskStatus === 'FAILED' || taskStatus === 'CANCELED') {
            const errorMsg = taskData?.output?.message || 'Bailian generation failed';
            const { markWorkFailedAndRefund } = await import('~/servers/manageUserTimes');
            await markWorkFailedAndRefund(uid, errorMsg);
            data.status = 2;
            data.message = errorMsg;
          }
        }
      }
    } catch (pollErr: any) {
      console.warn('[Bailian Poll] Error querying task status:', pollErr?.message);
    }
  }

  // If work is still pending, poll Ark Seedance video task on-demand
  if (data.status === 0 && uid && (data.task_type?.startsWith('video_') || (typeof data.output_url === 'string' && data.output_url.startsWith('ark:')))) {
    try {
      let arkTaskId = '';
      if (typeof data.output_url === 'string' && data.output_url.startsWith('ark:')) {
        arkTaskId = data.output_url.replace('ark:', '').trim();
      }

      let apiKey = process.env.ARK_API_KEY || process.env.VOLCENGINE_ARK_API_KEY;
      const baseUrl = process.env.ARK_BASE_URL || "https://ark.cn-beijing.volces.com/api/v3";

      if (!apiKey && typeof process !== "undefined") {
        try {
          const fs = require("fs");
          const path = require("path");
          const envLocal = path.join(process.cwd(), ".env.local");
          if (fs.existsSync(envLocal)) {
            const text = fs.readFileSync(envLocal, "utf8");
            const keyMatch = text.match(/^\s*ARK_API_KEY\s*=\s*(.+)$/m);
            if (keyMatch && keyMatch[1]) apiKey = keyMatch[1].trim();
          }
        } catch (e) {}
      }

      // If arkTaskId is not stored directly, look up recent completed Ark task
      if (!arkTaskId && apiKey) {
        try {
          const listRes = await fetch(`${baseUrl}/contents/generations/tasks?page_num=1&page_size=5`, {
            headers: { Authorization: `Bearer ${apiKey}` },
          });
          if (listRes.ok) {
            const listData = await listRes.json();
            const matched = listData.items?.find((item: any) => item.status === 'succeeded' || item.status === 'running');
            if (matched && matched.id) {
              arkTaskId = matched.id;
            }
          }
        } catch (e) {}
      }

      if (arkTaskId && apiKey) {
        const arkResponse = await fetch(`${baseUrl}/contents/generations/tasks/${arkTaskId}`, {
          headers: { Authorization: `Bearer ${apiKey}` },
        });
        if (arkResponse.ok) {
          const arkTask = await arkResponse.json();
          if (arkTask.status === 'succeeded') {
            const videoUrl = arkTask.content?.video_url || arkTask.output?.video_url;
            if (videoUrl) {
              await db.query(
                'UPDATE works SET output_url = $1, status = 1, updated_at = NOW() WHERE uid = $2',
                [JSON.stringify([videoUrl]), uid]
              );
              data.status = 1;
              data.output_url = JSON.stringify([videoUrl]);
            }
          } else if (arkTask.status === 'failed') {
            const { markWorkFailedAndRefund } = await import('~/servers/manageUserTimes');
            const errorMsg = arkTask.error?.message || 'Ark Seedance video generation failed';
            await markWorkFailedAndRefund(uid, errorMsg);
            data.status = 2;
            data.message = errorMsg;
          }
        }
      }
    } catch (arkErr: any) {
      console.warn('[Ark Video Poll] Error querying task status:', arkErr?.message);
    }
  }

  result.status = data.status;
  result.input_text = data.input_text;
  result.output_url = getArrayUrlResult(data.output_url);
  result.is_public = data.is_public;
  result.user_id = data.user_id;
  result.uid = data.uid;
  result.revised_text = data.revised_text;
  result.message = data.message || '';

  // --- Server-Side Progressive Slow-Queue Time-Lock Engine ---
  if (data.status === 1) {
    let isPaidCustomer = false;
    if (userId && userId !== 'guest' && userId !== 'undefined') {
      try {
        const { checkSubscribe } = await import('~/servers/subscribe');
        const isSub = await checkSubscribe(userId);
        if (isSub) {
          isPaidCustomer = true;
        } else {
          const orderRes = await db.query(
            "SELECT id FROM payment_orders WHERE user_id = $1 AND status IN ('completed', 'paid', 'success') LIMIT 1",
            [userId]
          );
          if (orderRes.rows.length > 0) {
            isPaidCustomer = true;
          }
        }
      } catch (checkErr) {
        // Fallback gracefully on query warning
      }
    }

    if (!isPaidCustomer) {
      // Free / Organic user: calculate progressive delay
      let userCompletedCount = 1;
      if (userId && userId !== 'guest' && userId !== 'undefined') {
        try {
          const countRes = await db.query(
            "SELECT count(*) as total FROM works WHERE user_id = $1 AND status = 1",
            [userId]
          );
          userCompletedCount = parseInt(countRes.rows[0]?.total || '1', 10);
        } catch {}
      }

      // 1st generation: 0s extra delay (Immediate Aha Moment!)
      // 2nd generation: 20s target delay
      // 3rd generation and beyond: 35s ~ 45s progressive target delay
      let targetDelaySeconds = 0;
      if (userCompletedCount === 2) {
        targetDelaySeconds = 20;
      } else if (userCompletedCount >= 3) {
        targetDelaySeconds = Math.min(45, 25 + (userCompletedCount - 2) * 10);
      }

      if (targetDelaySeconds > 0 && data.created_at) {
        const createdTime = new Date(data.created_at).getTime();
        const elapsedSeconds = Math.max(0, (Date.now() - createdTime) / 1000);

        if (elapsedSeconds < targetDelaySeconds) {
          // Still in artificial delay window: hold output and report Eco Queue status
          const remainingSec = Math.max(1, Math.round(targetDelaySeconds - elapsedSeconds));
          const queuePosition = Math.max(1, Math.ceil(remainingSec / 7));

          return Response.json({
            ...result,
            status: 0, // Keep in progress for frontend and scrapers
            output_url: [],
            is_eco_queue: true,
            queue_position: queuePosition,
            elapsed_seconds: Number(elapsedSeconds.toFixed(1)),
            target_seconds: targetDelaySeconds,
            remaining_seconds: remainingSec,
            can_upgrade_turbo: true,
            queue_stage: elapsedSeconds < 8 ? 'queue' : elapsedSeconds < targetDelaySeconds - 6 ? 'sampling' : 'upscaling',
          });
        }
      }
    }
  }

  return Response.json(result);
};
