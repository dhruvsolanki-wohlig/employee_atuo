import { NextRequest, NextResponse } from 'next/server';
import { parseExcelBuffer } from '@/lib/ingestion/sheetjs-parser';
import { mapToCanonicalSchema } from '@/lib/groq/schema-mapper';
import { CanonicalEmployee, RawSheet } from '@/lib/types';

/**
 * POST /api/extract
 * Parse one or more uploaded Excel files and map ALL sheets from ALL files
 * to canonical schema via Groq.
 *
 * Accepts:
 *  - formData with one or more 'file' entries (direct upload)
 *  - JSON body: { urls: string[] } or { url: string } for backward compatibility
 */
export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get('content-type') || '';
    const buffers: { buffer: Buffer; filename: string }[] = [];

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();

      // Gather all file entries
      const fileEntries = formData.getAll('file');
      for (const entry of fileEntries) {
        if (entry instanceof File) {
          buffers.push({
            buffer: Buffer.from(await entry.arrayBuffer()),
            filename: entry.name,
          });
        }
      }

      // Also check numbered keys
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
      // JSON body
      const body = await req.json();
      const urls: string[] = body.urls || (body.url ? [body.url] : []);

      for (const url of urls) {
        const res = await fetch(url);
        if (!res.ok) {
          return NextResponse.json(
            { error: `Failed to fetch file from: ${url}` },
            { status: 400 }
          );
        }
        const urlFilename = url.split('/').pop() || 'unknown.xlsx';
        buffers.push({
          buffer: Buffer.from(await res.arrayBuffer()),
          filename: urlFilename,
        });
      }
    }

    if (buffers.length === 0) {
      return NextResponse.json(
        { error: 'No files provided' },
        { status: 400 }
      );
    }

    // Parse ALL sheets from ALL files
    const allSheets: (RawSheet & { sourceFile: string })[] = [];
    const allEmployees: CanonicalEmployee[] = [];
    const fileResults: {
      filename: string;
      sheets: { name: string; rows: number; headers: string[] }[];
    }[] = [];

    for (const { buffer, filename } of buffers) {
      const sheets = await parseExcelBuffer(buffer);
      const fileSheetInfo: { name: string; rows: number; headers: string[] }[] = [];

      for (const sheet of sheets) {
        allSheets.push({ ...sheet, sourceFile: filename });
        fileSheetInfo.push({
          name: sheet.sheetName,
          rows: sheet.rowCount,
          headers: sheet.headers,
        });

        // Map each non-empty sheet via Groq
        if (sheet.rowCount > 0) {
          try {
            const { employees, mapping, confidence } =
              await mapToCanonicalSchema(sheet);
            
            // Tag employees with source file and sheet for traceability
            const taggedEmployees = employees.map((emp) => ({
              ...emp,
              _sourceFile: filename,
              _sourceSheet: sheet.sheetName,
            }));

            allEmployees.push(...taggedEmployees);

            console.log(
              `[extract] Mapped ${employees.length} employees from "${filename}" → "${sheet.sheetName}" (confidence: ${confidence}, mapping: ${JSON.stringify(mapping)})`
            );
          } catch (mapError) {
            console.warn(
              `[extract] Failed to map sheet "${sheet.sheetName}" in "${filename}":`,
              mapError
            );
            // Continue with other sheets — don't fail the whole batch
          }
        }
      }

      fileResults.push({ filename, sheets: fileSheetInfo });
    }

    if (allEmployees.length === 0) {
      return NextResponse.json(
        {
          error: 'No employee data could be extracted from any sheet in any file',
          files: fileResults,
        },
        { status: 400 }
      );
    }

    // Deduplicate employees by name+id (in case same person appears in multiple sheets)
    const deduped = deduplicateEmployees(allEmployees);

    return NextResponse.json({
      success: true,
      totalFiles: buffers.length,
      totalSheets: allSheets.length,
      totalEmployees: deduped.length,
      rawEmployeeCount: allEmployees.length,
      deduplicatedCount: allEmployees.length - deduped.length,
      employees: deduped.slice(0, 30), // Preview first 30
      files: fileResults,
    });
  } catch (error) {
    console.error('Extract error:', error);
    return NextResponse.json(
      { error: 'Extraction failed', details: String(error) },
      { status: 500 }
    );
  }
}

/**
 * Deduplicate employees that appear in multiple sheets/files.
 * Uses name + id as a composite key. Keeps the first occurrence with
 * more complete data (fewer null fields).
 */
function deduplicateEmployees(employees: CanonicalEmployee[]): CanonicalEmployee[] {
  const seen = new Map<string, CanonicalEmployee>();

  for (const emp of employees) {
    const key = `${emp.name.toLowerCase().trim()}|${emp.id}`;
    const existing = seen.get(key);

    if (!existing) {
      seen.set(key, emp);
    } else {
      // Keep the record with more non-null fields
      const countNonNull = (e: CanonicalEmployee) =>
        Object.values(e).filter((v) => v !== null && v !== undefined && v !== '' && v !== 'Unknown').length;

      if (countNonNull(emp) > countNonNull(existing)) {
        seen.set(key, emp);
      }
    }
  }

  return Array.from(seen.values());
}
