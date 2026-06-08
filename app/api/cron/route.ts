import { NextRequest, NextResponse } from 'next/server';
import { parseExcelBuffer } from '@/lib/ingestion/sheetjs-parser';
import { mapToCanonicalSchema } from '@/lib/groq/schema-mapper';

import { CanonicalEmployee } from '@/lib/types';

/**
 * GET /api/cron
 * Vercel Cron handler — runs every Thursday at 02:30 UTC (08:00 IST).
 * Orchestrates the full pipeline across ALL uploaded files and ALL their sheets:
 * fetch files → parse all sheets → Groq map each → merge → deduplicate → analytics → PDF → email.
 */
export async function GET(req: NextRequest) {
  // Security: verify cron authorization
  const authHeader = req.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;

  if (cronSecret && cronSecret !== 'local_dev_secret_replace_in_production') {
    if (authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
  }

  const runId = `run:${Date.now()}`;
  const startedAt = new Date().toISOString();

  // Helper to log run status
  async function logRun(status: string, data: Record<string, unknown> = {}) {
    const runData = { status, startedAt, ...data };
    if (process.env.KV_REST_API_URL) {
      const { kv } = await import('@vercel/kv');
      await kv.set(runId, runData, { ex: 60 * 60 * 24 * 30 }); // 30 days
      await kv.lpush('run:history', runId);
      await kv.ltrim('run:history', 0, 19);
    }
  }

  try {
    // Check if automation is enabled
    let enabled = true;
    if (process.env.KV_REST_API_URL) {
      const { kv } = await import('@vercel/kv');
      enabled = (await kv.get<boolean>('automation:enabled')) ?? false;
    }

    if (!enabled) {
      return NextResponse.json({ skipped: true, reason: 'automation disabled' });
    }

    await logRun('running');

    // Get ALL uploaded files (not just the latest one)
    const fileBuffers: { buffer: Buffer; filename: string }[] = [];

    if (process.env.BLOB_READ_WRITE_TOKEN) {
      const { list } = await import('@vercel/blob');
      const { blobs } = await list({ prefix: 'uploads/', limit: 100 });

      if (blobs.length === 0) {
        await logRun('error', { error: 'No uploaded Excel files found' });
        return NextResponse.json({ error: 'No uploaded files found' }, { status: 400 });
      }

      // Sort by upload time, newest first
      const sortedBlobs = blobs.sort(
        (a, b) =>
          new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()
      );

      // Group by batch — files uploaded within 60 seconds of each other are considered the same batch
      const latestBatch: typeof sortedBlobs = [];
      const latestTime = new Date(sortedBlobs[0].uploadedAt).getTime();

      for (const blob of sortedBlobs) {
        const blobTime = new Date(blob.uploadedAt).getTime();
        if (latestTime - blobTime <= 60000) {
          // Within 60 seconds of the latest upload
          latestBatch.push(blob);
        } else {
          break; // Past the batch window
        }
      }

      // Fetch all files in the latest batch
      for (const blob of latestBatch) {
        const fileRes = await fetch(blob.url);
        fileBuffers.push({
          buffer: Buffer.from(await fileRes.arrayBuffer()),
          filename: blob.pathname,
        });
      }
    } else {
      // Local dev: read all files from .tmp-uploads/
      const fs = await import('fs');
      const path = await import('path');
      const tmpDir = path.join(process.cwd(), '.tmp-uploads');

      if (fs.existsSync(tmpDir)) {
        const files = fs.readdirSync(tmpDir);
        for (const file of files) {
          const filePath = path.join(tmpDir, file);
          fileBuffers.push({
            buffer: fs.readFileSync(filePath),
            filename: file,
          });
        }
      }

      if (fileBuffers.length === 0) {
        await logRun('error', { error: 'No uploaded files found in .tmp-uploads/' });
        return NextResponse.json(
          { error: 'No uploaded files found' },
          { status: 400 }
        );
      }
    }

    // Parse ALL files, ALL sheets, map each via Groq
    const allEmployees: CanonicalEmployee[] = [];
    let totalSheets = 0;
    const sourceFiles: string[] = [];

    for (const { buffer, filename } of fileBuffers) {
      sourceFiles.push(filename);
      const sheets = await parseExcelBuffer(buffer);

      for (const sheet of sheets) {
        totalSheets++;

        if (sheet.rowCount === 0) {
          console.log(`[cron] Skipping empty sheet "${sheet.sheetName}" in "${filename}"`);
          continue;
        }

        try {
          const { employees } = await mapToCanonicalSchema(sheet);
          allEmployees.push(...employees);
          console.log(
            `[cron] Mapped ${employees.length} employees from "${filename}" → "${sheet.sheetName}"`
          );
        } catch (mapError) {
          console.warn(
            `[cron] Failed to map sheet "${sheet.sheetName}" in "${filename}":`,
            mapError
          );
        }
      }
    }

    if (allEmployees.length === 0) {
      await logRun('error', { error: 'No employee data extracted from any file/sheet' });
      return NextResponse.json({ error: 'No data found' }, { status: 400 });
    }

    // Deduplicate
    const deduped = deduplicateEmployees(allEmployees);

    console.log(
      `[cron] Total: ${fileBuffers.length} files, ${totalSheets} sheets, ${allEmployees.length} raw → ${deduped.length} deduplicated employees`
    );

    // We now just save the extracted JSON to app/extracted.json
    const fs = await import('fs');
    const path = await import('path');
    const outPath = path.join(process.cwd(), 'app', 'extracted.json');
    const extractedData = {
      timestamp: new Date().toISOString(),
      employeeCount: deduped.length,
      employees: deduped,
    };
    fs.writeFileSync(outPath, JSON.stringify(extractedData, null, 2), 'utf-8');

    await logRun('success', {
      completedAt: new Date().toISOString(),
      employeeCount: deduped.length,
      fileCount: fileBuffers.length,
      sheetCount: totalSheets,
      sourceFiles,
    });

    return NextResponse.json({
      success: true,
      runId,
      employeeCount: deduped.length,
      fileCount: fileBuffers.length,
      sheetCount: totalSheets,
    });
  } catch (error) {
    console.error('Cron error:', error);
    await logRun('error', { error: String(error) });
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

/**
 * Deduplicate employees that may appear across multiple sheets/files.
 */
function deduplicateEmployees(employees: CanonicalEmployee[]): CanonicalEmployee[] {
  const seen = new Map<string, CanonicalEmployee>();

  for (const emp of employees) {
    const key = `${emp.name.toLowerCase().trim()}|${emp.id}`;
    const existing = seen.get(key);

    if (!existing) {
      seen.set(key, emp);
    } else {
      const countNonNull = (e: CanonicalEmployee) =>
        Object.values(e).filter(
          (v) => v !== null && v !== undefined && v !== '' && v !== 'Unknown'
        ).length;

      if (countNonNull(emp) > countNonNull(existing)) {
        seen.set(key, emp);
      }
    }
  }

  return Array.from(seen.values());
}
