import { NextResponse } from 'next/server';
import { verifyAdmin } from '~/libs/adminAuth';
import { getFunnelMetrics } from '~/libs/paymentFunnel';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const auth = await verifyAdmin(request);
  if (!auth.isAdmin) {
    return NextResponse.json({ error: 'Unauthorized admin access' }, { status: 401 });
  }

  try {
    const data = await getFunnelMetrics();
    return NextResponse.json({ ok: true, data });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err?.message }, { status: 500 });
  }
}
