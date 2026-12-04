import { getWaffoClientAsync } from '~/libs/waffo';
import { ScanSemanticMode } from '@waffo/pancake-ts';
import { scanImageWithSeeApi } from '~/libs/seeapi';
import { inspectSensitiveInputText } from '~/servers/checkInput';

export interface PromptScanResult {
  safe: boolean;
  action: 'allow' | 'review' | 'block' | 'skipped';
  reasonCode?: string;
  matchedCategories?: string[];
  requestId?: string;
  message?: string;
}

export interface ImageSafetyScanResult {
  safe: boolean;
  action: 'allow' | 'block' | 'skipped';
  flagged: boolean;
  categories: string[];
  message?: string;
  taskId?: string;
}

/**
 * Audit an image URL or Base64 Data URL for NSFW and illegal content via SeeAPI (Fail-Closed)
 */
export async function scanImageSafety(
  imageUrl: string,
  rawLocale: string = 'en'
): Promise<ImageSafetyScanResult> {
  try {
    const result = await scanImageWithSeeApi(imageUrl);

    let userFriendlyMessage = result.message || '';
    if (!result.safe) {
      const isZh = (rawLocale || '').toLowerCase().startsWith('zh');
      if (result.flagged) {
        userFriendlyMessage = isZh
          ? `检测到上传的图片包含违规或不适宜内容 (${result.categories.join(', ') || 'NSFW'})，已被系统拦截。`
          : `The image contains prohibited or NSFW content (${result.categories.join(', ') || 'NSFW'}) and was blocked.`;
      } else {
        userFriendlyMessage = isZh
          ? `图片安全审核未通过或服务不可用 (${result.message || 'blocked'})，已被系统拦截。`
          : result.message || 'Image safety verification failed and was blocked.';
      }
    }

    return {
      safe: result.safe,
      action: result.action,
      flagged: result.flagged,
      categories: result.categories,
      message: userFriendlyMessage,
      taskId: result.taskId,
    };
  } catch (err: any) {
    console.error('[ContentSafety] scanImageSafety unexpected error (Fail-Closed):', err?.message || err);
    return {
      safe: false,
      action: 'block',
      flagged: false,
      categories: ['moderation_error'],
      message: 'Image safety verification failed and was blocked.',
    };
  }
}

/**
 * Scans a user's generative prompt using Waffo Content Safety Prompt Screening API
 * Docs: https://docs.waffo.ai/zh/api-reference/endpoints/content-safety/scan-prompt
 *
 * Rules:
 * - 'allow': Safe to proceed with generation.
 * - 'review': Needs manual review or service degraded. Block generation for compliance.
 * - 'block': Violates content safety policies. Strictly block generation.
 */
export async function scanPromptSafety(
  prompt: string,
  rawLocale: string = 'en'
): Promise<PromptScanResult> {
  const cleanPrompt = (prompt || '').trim();
  if (!cleanPrompt) {
    return {
      safe: false,
      action: 'block',
      message: 'Prompt cannot be empty.',
    };
  }

  // Waffo API supports: 'ja', 'en', 'zh'
  let locale: 'en' | 'zh' | 'ja' = 'en';
  const lowerLocale = (rawLocale || '').toLowerCase();
  if (lowerLocale.startsWith('zh')) {
    locale = 'zh';
  } else if (lowerLocale.startsWith('ja')) {
    locale = 'ja';
  }

  try {
    // 1. Mandatory local & DB sensitive-word gate (never allow un-audited pass-through)
    const localCheck = await inspectSensitiveInputText(cleanPrompt);
    if (!localCheck.isSafe) {
      return {
        safe: false,
        action: 'block',
        reasonCode: 'LOCAL_SENSITIVE_WORD',
        matchedCategories: [localCheck.matchedWord || 'sensitive_keyword'],
        message:
          locale === 'zh'
            ? '您的提示词包含受限或不合规内容，未通过内容安全扫描，请修改后重试。'
            : locale === 'ja'
            ? 'プロンプトに不適切なコンテンツが含まれているため、生成を続行できません。'
            : 'Your prompt contains sensitive or restricted content and cannot be processed.',
      };
    }

    const client = await getWaffoClientAsync();
    if (!client) {
      // If strict fail-closed is requested when Waffo is unconfigured, block;
      // otherwise allow ONLY because enhanced local + DB keyword screening already passed.
      if (process.env.WAFFO_STRICT_FAIL_CLOSED === 'true') {
        return {
          safe: false,
          action: 'block',
          reasonCode: 'WAFFO_NOT_CONFIGURED',
          matchedCategories: ['moderation_unavailable'],
          message: 'Content safety service is not configured; request blocked.',
        };
      }
      return {
        safe: true,
        action: 'allow',
        reasonCode: 'LOCAL_FALLBACK_ALLOW',
        message: 'Passed enhanced local content safety screening (Waffo not configured).',
      };
    }

    // 2. Call Waffo official Prompt Screening API
    const verdict = await client.contentSafety.scanPrompt({
      prompt: cleanPrompt.slice(0, 10000), // Max 10,000 characters
      locale,
      semantic: ScanSemanticMode.Enforce,
    });

    if (verdict.action === 'allow') {
      return {
        safe: true,
        action: 'allow',
        reasonCode: verdict.reasonCode,
        requestId: verdict.requestId,
      };
    }

    // Handled blocked or review status
    let userFriendlyMessage = 'Your prompt contains sensitive or restricted content and cannot be processed.';
    if (locale === 'zh') {
      userFriendlyMessage = '您的提示词包含受限或不合规内容，未通过内容安全扫描，请修改后重试。';
    } else if (locale === 'ja') {
      userFriendlyMessage = 'プロンプトに不適切なコンテンツが含まれているため、生成を続行できません。';
    }

    return {
      safe: false,
      action: verdict.action,
      reasonCode: verdict.reasonCode,
      matchedCategories: verdict.matchedCategories || [],
      requestId: verdict.requestId,
      message: userFriendlyMessage,
    };
  } catch (error: any) {
    console.error('Waffo Prompt Screening API error (Fail-Closed):', error?.message || error);
    return {
      safe: false,
      action: 'block',
      reasonCode: 'WAFFO_API_ERROR',
      matchedCategories: ['moderation_error'],
      message:
        locale === 'zh'
          ? '内容安全审核服务暂时不可用，请求已被安全拦截，请稍后重试。'
          : 'Content safety screening service is temporarily unavailable; request blocked.',
    };
  }
}
