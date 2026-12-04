import { NextResponse } from 'next/server';
import { createWaffoCheckoutSession } from '~/libs/waffo';
import { recordFunnelStep } from '~/libs/paymentFunnel';
import { extractClientIp, isUserOrIpBanned } from '~/servers/moderation';

export const revalidate = 0;

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { planId, userId, userEmail, redirectUrl, bonusCredits } = body;

    if (!userId) {
      return NextResponse.json(
        { error: 'User must be authenticated to start checkout' },
        { status: 401 }
      );
    }

    const clientIp = extractClientIp(req);
    const banStatus = await isUserOrIpBanned({ userId, ip: clientIp });
    if (banStatus.banned) {
      return NextResponse.json(
        {
          error: 'ACCOUNT_BANNED',
          message: banStatus.reason || 'Your account or IP has been suspended due to repeated content safety violations.',
        },
        { status: 403 }
      );
    }

    if (!planId) {
      return NextResponse.json(
        { error: 'Missing planId' },
        { status: 400 }
      );
    }

    const { checkoutUrl } = await createWaffoCheckoutSession({
      planId,
      userId,
      userEmail,
      redirectUrl,
      bonusCredits: Number(bonusCredits) || undefined
    });

    const forwarded = req.headers.get('x-forwarded-for') || '';
    const ip = forwarded.split(',')[0].trim() || '';

    // Record session_created in telemetry funnel
    recordFunnelStep({
      step: 'session_created',
      userId,
      userEmail,
      planId,
      ip,
      source: 'waffo_api',
      meta: { checkoutUrl: checkoutUrl ? 'generated' : 'failed' }
    }).catch((err) => console.warn('funnel record session_created err:', err));

    return NextResponse.json({ checkoutUrl });
  } catch (err: any) {
    console.error('Error creating Waffo checkout session:', err?.message);
    return NextResponse.json(
      { error: err?.message || 'Failed to create checkout session' },
      { status: 500 }
    );
  }
}
