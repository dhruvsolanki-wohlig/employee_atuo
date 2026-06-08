import * as XLSX from 'xlsx';
import { RawSheet } from '@/lib/types';

/**
 * Parse an Excel or CSV buffer into an array of RawSheet objects.
 * Each sheet contains headers (row 0) and data rows as header-keyed objects.
 */
export async function parseExcelBuffer(buffer: Buffer): Promise<RawSheet[]> {
  const workbook = XLSX.read(buffer, { type: 'buffer', cellDates: true });

  return workbook.SheetNames.map((name) => {
    const ws = workbook.Sheets[name];
    const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, {
      defval: null,
      raw: false,
      dateNF: 'yyyy-mm-dd',
    });

    const headers = json.length > 0 ? Object.keys(json[0]) : [];

    return {
      sheetName: name,
      headers,
      rows: json,
      rowCount: json.length,
    };
  });
}

/**
 * Get sheet names from a buffer without parsing all data.
 */
export function getSheetNames(buffer: Buffer): string[] {
  const workbook = XLSX.read(buffer, { type: 'buffer', bookSheets: true });
  return workbook.SheetNames;
}
