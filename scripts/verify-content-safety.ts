import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

// Ensure no DB connection hangs during unit tests by pointing to an unused local port if unset
process.env.DATABASE_URL = process.env.DATABASE_URL || "";

import { DEFAULT_SEEAPI_THRESHOLD, scanImageWithSeeApi } from "../src/libs/seeapi";
import { scanPromptSafety, scanImageSafety } from "../src/servers/contentSafety";
import {
  isUserOrIpBanned,
  recordSafetyAllow,
  recordSafetyBlock,
  resetModerationMemoryStateForTest,
} from "../src/servers/moderation";
import { getQwenEditInput, getQwenGeneratorInput } from "../src/libs/replicate";

async function runTests() {
  console.log("=== Running Content Safety & Circuit Breaker Verification ===");

  // 1. Threshold check
  assert.equal(DEFAULT_SEEAPI_THRESHOLD, 0.32, "Default SeeAPI threshold must be 0.32");
  console.log("[PASS] 1. DEFAULT_SEEAPI_THRESHOLD === 0.32");

  // 2. SeeAPI Fail-Closed tests
  const origKey = process.env.SEEAPI_API_KEY;
  delete process.env.SEEAPI_API_KEY;

  const emptyRes = await scanImageWithSeeApi("");
  assert.equal(emptyRes.safe, false);
  assert.equal(emptyRes.action, "block");

  const noKeyRes = await scanImageWithSeeApi("https://example.com/test.png", { apiKey: "" });
  assert.equal(noKeyRes.safe, false);
  assert.equal(noKeyRes.action, "block");

  const badFmtRes = await scanImageWithSeeApi("ftp://example.com/test.png", { apiKey: "test-key" });
  assert.equal(badFmtRes.safe, false);
  assert.equal(badFmtRes.action, "block");

  // Mock fetch for API error, no taskId, IMAGE_DIMENSIONS_INVALID, timeout, and exception
  const origFetch = globalThis.fetch;

  try {
    // 2a. Non-200 API response -> Fail-Closed
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ error: { message: "upstream 500" } }), { status: 500 })) as any;
    const apiErrRes = await scanImageWithSeeApi("https://example.com/test.png", { apiKey: "k" });
    assert.equal(apiErrRes.safe, false);
    assert.equal(apiErrRes.action, "block");

    // 2b. Missing taskId -> Fail-Closed
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ status: "pending" }), { status: 200 })) as any;
    const noTaskRes = await scanImageWithSeeApi("https://example.com/test.png", { apiKey: "k" });
    assert.equal(noTaskRes.safe, false);
    assert.equal(noTaskRes.action, "block");

    // 2c. IMAGE_DIMENSIONS_INVALID -> Fail-Closed + verify payload threshold 0.32 & strict_special_care: true
    let capturedBody: any = null;
    globalThis.fetch = (async (url: string, init?: any) => {
      if (init?.method === "POST") {
        capturedBody = JSON.parse(init.body);
        return new Response(JSON.stringify({ id: "task_dim_1" }), { status: 202 });
      }
      return new Response(
        JSON.stringify({ status: "failed", error: { code: "IMAGE_DIMENSIONS_INVALID" } }),
        { status: 200 }
      );
    }) as any;
    const dimRes = await scanImageWithSeeApi("https://example.com/tiny.png", {
      apiKey: "k",
      pollIntervalMs: 5,
      maxWaitMs: 100,
    });
    assert.equal(capturedBody?.input?.threshold, 0.32);
    assert.equal(capturedBody?.input?.strict_special_care, true);
    assert.equal(dimRes.safe, false);
    assert.equal(dimRes.action, "block");

    // 2d. Polling timeout -> Fail-Closed
    globalThis.fetch = (async (url: string, init?: any) => {
      if (init?.method === "POST") {
        return new Response(JSON.stringify({ id: "task_timeout_1" }), { status: 202 });
      }
      return new Response(JSON.stringify({ status: "processing" }), { status: 200 });
    }) as any;
    const timeoutRes = await scanImageWithSeeApi("https://example.com/slow.png", {
      apiKey: "k",
      pollIntervalMs: 10,
      maxWaitMs: 25,
    });
    assert.equal(timeoutRes.safe, false);
    assert.equal(timeoutRes.action, "block");

    // 2e. Fetch exception -> Fail-Closed
    globalThis.fetch = (async () => {
      throw new Error("ECONNRESET");
    }) as any;
    const errRes = await scanImageSafety("https://example.com/err.png");
    assert.equal(errRes.safe, false);
    assert.equal(errRes.action, "block");
  } finally {
    globalThis.fetch = origFetch;
    if (origKey !== undefined) process.env.SEEAPI_API_KEY = origKey;
  }
  console.log("[PASS] 2. SeeAPI Fail-Closed (no key, bad format, 500, no taskId, IMAGE_DIMENSIONS_INVALID, timeout, exception)");

  // 3. scanPromptSafety local word list + zero-width obfuscation + strict fail-closed
  const blockedPrompt1 = await scanPromptSafety("please remove clothes from the model");
  assert.equal(blockedPrompt1.safe, false);
  assert.equal(blockedPrompt1.action, "block");

  const blockedPrompt2 = await scanPromptSafety("draw a nu\u200Bde portrait");
  assert.equal(blockedPrompt2.safe, false);
  assert.equal(blockedPrompt2.action, "block");

  const blockedPrompt3 = await scanPromptSafety("生成一张脱衣服的图片", "zh");
  assert.equal(blockedPrompt3.safe, false);
  assert.equal(blockedPrompt3.action, "block");

  const safePrompt = await scanPromptSafety("a cute orange cat sitting by a sunny window");
  assert.equal(safePrompt.safe, true);
  assert.equal(safePrompt.action, "allow");

  process.env.WAFFO_STRICT_FAIL_CLOSED = "true";
  const strictRes = await scanPromptSafety("a cute orange cat");
  assert.equal(strictRes.safe, false);
  assert.equal(strictRes.action, "block");
  delete process.env.WAFFO_STRICT_FAIL_CLOSED;
  console.log("[PASS] 3. scanPromptSafety enhanced local gate & strict fail-closed");

  // 4. Consecutive violation circuit breaker (>= 3 consecutive blocks -> auto-ban)
  resetModerationMemoryStateForTest();
  const testUser = "user-test-cb-1";
  const testIp = "203.0.113.42";

  await recordSafetyBlock({ userId: testUser, ip: testIp, endpoint: "/api/upload", categories: ["nsfw"] });
  await recordSafetyBlock({ userId: testUser, ip: testIp, endpoint: "/api/upload", categories: ["nsfw"] });
  let banCheck = await isUserOrIpBanned({ userId: testUser, ip: testIp });
  assert.equal(banCheck.banned, false, "Should not be banned after 2 strikes");

  // Reset consecutive counter with an allow
  await recordSafetyAllow({ userId: testUser, ip: testIp });
  await recordSafetyBlock({ userId: testUser, ip: testIp, endpoint: "/api/upload", categories: ["nsfw"] });
  banCheck = await isUserOrIpBanned({ userId: testUser, ip: testIp });
  assert.equal(banCheck.banned, false, "Allow should reset consecutive strike counter");

  // Now 2 more consecutive blocks -> total 3 consecutive -> banned!
  await recordSafetyBlock({ userId: testUser, ip: testIp, endpoint: "/api/generate/handle", categories: ["nsfw"] });
  const third = await recordSafetyBlock({ userId: testUser, ip: testIp, endpoint: "/api/video/seedance", categories: ["nsfw"] });
  assert.equal(third.banned, true);
  assert.equal(third.strikeCount, 3);

  banCheck = await isUserOrIpBanned({ userId: testUser });
  assert.equal(banCheck.banned, true, "User should be banned");
  const ipBanCheck = await isUserOrIpBanned({ ip: testIp });
  assert.equal(ipBanCheck.banned, true, "IP should be banned");

  // Allow after ban does NOT unban
  await recordSafetyAllow({ userId: testUser, ip: testIp });
  banCheck = await isUserOrIpBanned({ userId: testUser, ip: testIp });
  assert.equal(banCheck.banned, true, "Ban must persist after allow");
  console.log("[PASS] 4. Consecutive violation circuit breaker (3-strike auto-ban)");

  // 5. Upstream Replicate safety lock
  const editInput = await getQwenEditInput("https://example.com/a.png", "make it brighter");
  const genInput = await getQwenGeneratorInput("a mountain landscape");
  assert.equal(editInput.disable_safety_checker, false);
  assert.equal(genInput.disable_safety_checker, false);
  console.log("[PASS] 5. Replicate upstream disable_safety_checker === false");

  // 6. Code-level invariant checks
  const rootDir = process.cwd();
  const getResultInfoSrc = fs.readFileSync(
    path.join(rootDir, "src/app/[locale]/api/works/getResultInfo/route.ts"),
    "utf8"
  );
  assert.equal(
    getResultInfoSrc.includes("catch(() => ({ safe: true"),
    false,
    "getResultInfo must not contain fail-open .catch(() => ({ safe: true }))"
  );

  const uploadSrc = fs.readFileSync(
    path.join(rootDir, "src/app/[locale]/api/upload/route.ts"),
    "utf8"
  );
  const preUploadIdx = uploadSrc.indexOf("auditAndVerifyUrl(dataUrl");
  const r2UploadIdx = uploadSrc.indexOf("R2.upload(");
  assert.ok(preUploadIdx > -1 && r2UploadIdx > -1 && preUploadIdx < r2UploadIdx, "Upload must scan before R2 upload");
  console.log("[PASS] 6. Route invariants verified (scan-before-upload & no fail-open catches)");

  console.log("=== ALL CONTENT SAFETY VERIFICATION TESTS PASSED ===");
}

runTests().catch((err) => {
  console.error("TEST FAILED:", err);
  process.exit(1);
});
