import { NextResponse } from 'next/server';

/**
 * POST /api/automation/start
 * Enable the weekly automation cron job.
 */
export async function POST() {
  try {
    if (process.env.KV_REST_API_URL) {
      const { kv } = await import('@vercel/kv');
      await kv.set('automation:enabled', true);
    }
    // For local dev, the state is toggled via the response
    // The dashboard manages state client-side

    return NextResponse.json({ success: true, enabled: true });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to start automation', details: String(error) },
      { status: 500 }
    );
  }
}
