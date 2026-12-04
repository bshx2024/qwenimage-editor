import { NextRequest, NextResponse } from 'next/server';
import { recordFunnelStep } from '~/libs/paymentFunnel';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { step, userId, userEmail, planId, amount, source, country, meta } = body;

    const forwarded =
      req.headers.get('x-forwarded-for') ||
      req.headers.get('x-real-ip') ||
      req.headers.get('cf-connecting-ip');
    const ip = forwarded ? forwarded.split(',')[0].trim() : '127.0.0.1';

    const geoCountry = country || req.headers.get('cf-ipcountry') || '';

    const success = await recordFunnelStep({
      step,
      userId,
      userEmail,
      planId,
      amount,
      source: source || 'web',
      country: geoCountry,
      ip,
      meta,
    });

    return NextResponse.json({ ok: success });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err?.message }, { status: 500 });
  }
}
