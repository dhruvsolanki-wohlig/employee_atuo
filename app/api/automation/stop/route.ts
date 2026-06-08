import { NextResponse } from 'next/server';

/**
 * POST /api/automation/stop
 * Disable the weekly automation cron job.
 */
export async function POST() {
  try {
    if (process.env.KV_REST_API_URL) {
      const { kv } = await import('@vercel/kv');
      await kv.set('automation:enabled', false);
    }

    return NextResponse.json({ success: true, enabled: false });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to stop automation', details: String(error) },
      { status: 500 }
    );
  }
}
