import { NextResponse } from 'next/server';
import { RunRecord } from '@/lib/types';

/**
 * GET /api/run-history
 * Return the last 20 runs from Vercel KV (or empty array for local dev).
 */
export async function GET() {
  try {
    if (process.env.KV_REST_API_URL) {
      const { kv } = await import('@vercel/kv');
      const runIds = await kv.lrange<string>('run:history', 0, 19);
      const runs: RunRecord[] = [];

      for (const runId of runIds) {
        const run = await kv.get<RunRecord>(runId);
        if (run) {
          runs.push({ ...run, runId });
        }
      }

      return NextResponse.json({ runs });
    } else {
      // Local development: no persistent run history
      return NextResponse.json({ runs: [] });
    }
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch run history', details: String(error) },
      { status: 500 }
    );
  }
}
