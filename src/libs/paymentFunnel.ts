import { getDb } from './db';
import { resolveCountryFromIp } from './geoip';

let funnelTableEnsured = false;
let funnelTablePromise: Promise<void> | null = null;

export async function ensurePaymentFunnelTable(): Promise<void> {
  if (funnelTableEnsured) return;
  if (funnelTablePromise) return funnelTablePromise;

  funnelTablePromise = (async () => {
    try {
      const db = getDb();
      await db.query(`
        CREATE TABLE IF NOT EXISTS payment_funnel_logs (
          id SERIAL PRIMARY KEY,
          step VARCHAR(64) NOT NULL,
          user_id VARCHAR(128),
          user_email VARCHAR(255),
          plan_id VARCHAR(64),
          amount NUMERIC(10, 2) DEFAULT 0,
          source VARCHAR(64) DEFAULT 'web',
          country VARCHAR(64) DEFAULT '',
          ip VARCHAR(64) DEFAULT '',
          meta JSONB,
          created_at TIMESTAMPTZ DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS idx_payment_funnel_step ON payment_funnel_logs(step);
        CREATE INDEX IF NOT EXISTS idx_payment_funnel_created ON payment_funnel_logs(created_at);
      `);
      funnelTableEnsured = true;
    } catch (err: any) {
      console.warn('ensurePaymentFunnelTable warning:', err?.message);
    } finally {
      funnelTablePromise = null;
    }
  })();

  return funnelTablePromise;
}

export interface RecordFunnelParams {
  step: 'pricing_view' | 'plan_click' | 'session_created' | 'checkout_redirect' | 'order_completed' | 'turbo_upsell_click';
  userId?: string;
  userEmail?: string;
  planId?: string;
  amount?: number;
  source?: string;
  country?: string;
  ip?: string;
  meta?: Record<string, any>;
}

export async function recordFunnelStep(params: RecordFunnelParams): Promise<boolean> {
  const { step, userId = '', userEmail = '', planId = '', amount = 0, source = 'web', country = '', ip = '', meta = {} } = params;
  if (!step) return false;

  try {
    await ensurePaymentFunnelTable();
    const db = getDb();

    let resolvedCountry = country;
    if (!resolvedCountry && ip && ip !== '127.0.0.1' && ip !== '--') {
      resolvedCountry = await resolveCountryFromIp(ip).catch(() => '');
    }

    await db.query(
      `INSERT INTO payment_funnel_logs (step, user_id, user_email, plan_id, amount, source, country, ip, meta)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        step,
        userId || null,
        userEmail || null,
        planId || null,
        Number(amount) || 0,
        source || 'web',
        resolvedCountry || null,
        ip || null,
        JSON.stringify(meta || {}),
      ]
    );
    return true;
  } catch (err: any) {
    console.error('recordFunnelStep error:', err?.message);
    return false;
  }
}

export async function getFunnelMetrics() {
  await ensurePaymentFunnelTable();
  const db = getDb();

  // 1. Step counts
  const stepsRes = await db.query(`
    SELECT step, COUNT(*) as count
    FROM payment_funnel_logs
    GROUP BY step
  `);

  const stepCounts: Record<string, number> = {
    pricing_view: 0,
    plan_click: 0,
    session_created: 0,
    checkout_redirect: 0,
    order_completed: 0,
    turbo_upsell_click: 0,
  };

  for (const row of stepsRes.rows) {
    stepCounts[row.step] = parseInt(row.count, 10);
  }

  // 2. Conversion conversion rates
  const views = stepCounts.pricing_view || 0;
  const clicks = stepCounts.plan_click || 0;
  const sessions = stepCounts.session_created || 0;
  const redirects = stepCounts.checkout_redirect || 0;
  const completions = stepCounts.order_completed || 0;

  const funnelRates = {
    viewToClick: views > 0 ? Number(((clicks / views) * 100).toFixed(1)) : 0,
    clickToSession: clicks > 0 ? Number(((sessions / clicks) * 100).toFixed(1)) : 0,
    sessionToRedirect: sessions > 0 ? Number(((redirects / sessions) * 100).toFixed(1)) : 0,
    redirectToPaid: redirects > 0 ? Number(((completions / redirects) * 100).toFixed(1)) : 0,
    overallConversion: views > 0 ? Number(((completions / views) * 100).toFixed(2)) : 0,
  };

  // 3. Recent 40 funnel entries
  const recentRes = await db.query(`
    SELECT id, step, user_id, user_email, plan_id, amount, source, country, meta, created_at
    FROM payment_funnel_logs
    ORDER BY created_at DESC
    LIMIT 40
  `);

  // 4. Country breakdown for checkouts
  const countryRes = await db.query(`
    SELECT COALESCE(NULLIF(country, ''), 'Unknown') as country_name, COUNT(*) as count
    FROM payment_funnel_logs
    WHERE step IN ('plan_click', 'checkout_redirect')
    GROUP BY country_name
    ORDER BY count DESC
    LIMIT 10
  `);

  return {
    stepCounts,
    funnelRates,
    recentEntries: recentRes.rows,
    countryBreakdown: countryRes.rows,
  };
}
