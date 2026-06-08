import { NextRequest, NextResponse } from 'next/server';
import { dispatchFile } from '@/lib/ingestion/dispatcher';
import { mapToCanonicalSchema } from '@/lib/groq/schema-mapper';
import { computeAllAnalytics } from '@/lib/analytics';
import { CanonicalEmployee, RawSheet } from '@/lib/types';
import fs from 'fs';
import path from 'path';

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get('content-type') || '';
    const buffers: { buffer: Buffer; filename: string }[] = [];

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();

      const fileEntries = formData.getAll('file');
      for (const entry of fileEntries) {
        if (entry instanceof File) {
          buffers.push({
            buffer: Buffer.from(await entry.arrayBuffer()),
            filename: entry.name,
          });
        }
      }

      for (let i = 0; i < 50; i++) {
        const entry = formData.get(`file${i}`);
        if (entry instanceof File) {
          buffers.push({
            buffer: Buffer.from(await entry.arrayBuffer()),
            filename: entry.name,
          });
        }
      }
    } else {
      const body = await req.json();
      const urls: string[] = body.urls || (body.url ? [body.url] : []);

      for (const url of urls) {
        if (url.startsWith('/') || url.startsWith('.')) {
          buffers.push({
            buffer: fs.readFileSync(url),
            filename: url.split('/').pop() || 'file.png',
          });
        } else {
          const res = await fetch(url);
          if (!res.ok) {
            return NextResponse.json(
              { error: `Failed to fetch file: ${url}` },
              { status: 400 }
            );
          }
          buffers.push({
            buffer: Buffer.from(await res.arrayBuffer()),
            filename: url.split('/').pop() || 'file.png',
          });
        }
      }
    }

    if (buffers.length === 0) {
      return NextResponse.json({ error: 'No files provided' }, { status: 400 });
    }

    const allSheets: RawSheet[] = [];
    const allEmployees: CanonicalEmployee[] = [];
    let lowestConfidence = 100;

    for (const { buffer, filename } of buffers) {
      // Use the dispatcher to route Excel/CSV natively, and images/PDFs to OCR
      let sheets: RawSheet[];
      try {
        sheets = await dispatchFile(buffer, filename);
      } catch (err: unknown) {
        console.error(`[extract-ocr] Dispatch/Extraction failed for ${filename}:`, err);
        return NextResponse.json({ error: `Extraction failed for ${filename}: ${(err as Error).message}` }, { status: 502 });
      }

      for (const sheet of sheets) {
        allSheets.push(sheet);

        if (sheet.rowCount === 0) continue;

        try {
          const { employees, confidence } = await mapToCanonicalSchema(sheet);
          lowestConfidence = Math.min(lowestConfidence, confidence);
          
          const taggedEmployees = employees.map((emp) => ({
            ...emp,
            _sourceFile: filename,
            _sourceSheet: sheet.sheetName,
          }));

          allEmployees.push(...taggedEmployees);
        } catch (mapError) {
          console.warn(`[extract-ocr] Failed to map sheet from ${filename}:`, mapError);
        }
      }
    }

    if (allEmployees.length === 0) {
      return NextResponse.json(
        { error: 'No employee data could be extracted via OCR.' },
        { status: 400 }
      );
    }

    // Deduplicate
    const deduped = deduplicateEmployees(allEmployees);
    
    // Compute analytics
    const analytics = computeAllAnalytics(deduped);

    // Save to app/extracted.json
    const extractedData = {
      timestamp: new Date().toISOString(),
      rawExtractionCount: allEmployees.length,
      deduplicatedCount: deduped.length,
      confidence: lowestConfidence,
      analytics,
      employees: deduped,
    };

    const outPath = path.join(process.cwd(), 'app', 'extracted.json');
    fs.writeFileSync(outPath, JSON.stringify(extractedData, null, 2), 'utf-8');
    console.log(`\n[OCR] Saved extracted JSON data to ${outPath}\n`);

    return NextResponse.json({
      success: true,
      message: 'OCR Extraction complete and saved to app/extracted.json',
      employeeCount: deduped.length,
      confidence: lowestConfidence,
      analytics,
    });
  } catch (error) {
    console.error('Extract OCR error:', error);
    return NextResponse.json(
      { error: 'OCR Extraction failed', details: String(error) },
      { status: 500 }
    );
  }
}

function deduplicateEmployees(employees: CanonicalEmployee[]): CanonicalEmployee[] {
  const seen = new Map<string, CanonicalEmployee>();

  for (const emp of employees) {
    const key = `${emp.name.toLowerCase().trim()}|${emp.id}`;
    const existing = seen.get(key);

    if (!existing) {
      seen.set(key, emp);
    } else {
      const countNonNull = (e: CanonicalEmployee) =>
        Object.values(e).filter((v) => v !== null && v !== undefined && v !== '' && v !== 'Unknown').length;

      if (countNonNull(emp) > countNonNull(existing)) {
        seen.set(key, emp);
      }
    }
  }

  return Array.from(seen.values());
}
