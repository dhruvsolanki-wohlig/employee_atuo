import { RawSheet } from '@/lib/types';
import { parseExcelBuffer } from './sheetjs-parser';
import { extractViaOCR } from './ocr-client';

type FileType = 'excel' | 'csv' | 'image' | 'pdf' | 'unknown';

/**
 * Determine the file type from filename extension and MIME type.
 */
function detectFileType(filename: string, mimeType?: string): FileType {
  const ext = filename.toLowerCase().split('.').pop() ?? '';

  if (['xlsx', 'xls'].includes(ext)) return 'excel';
  if (ext === 'csv') return 'csv';
  if (['png', 'jpg', 'jpeg', 'webp'].includes(ext)) return 'image';
  if (ext === 'pdf') return 'pdf';

  // Fallback to MIME type
  if (mimeType) {
    if (mimeType.includes('spreadsheet') || mimeType.includes('excel')) return 'excel';
    if (mimeType.includes('csv')) return 'csv';
    if (mimeType.startsWith('image/')) return 'image';
    if (mimeType === 'application/pdf') return 'pdf';
  }

  return 'unknown';
}

/**
 * Route files to the correct parser based on file type.
 * - .xlsx / .xls / .csv → SheetJS parser
 * - .png / .jpg / .webp → OCR pipeline
 * - .pdf → OCR pipeline (fallback)
 */
export async function dispatchFile(
  buffer: Buffer,
  filename: string,
  mimeType?: string
): Promise<RawSheet[]> {
  const fileType = detectFileType(filename, mimeType);

  switch (fileType) {
    case 'excel':
    case 'csv':
      return parseExcelBuffer(buffer);

    case 'image':
      return extractViaOCR(buffer, filename);

    case 'pdf':
      // For PDFs, try OCR extraction
      // In a production system, we'd first try pdftotext and only fall back to OCR if empty
      return extractViaOCR(buffer, filename);

    case 'unknown':
      // Try SheetJS first as a best-effort attempt
      try {
        return await parseExcelBuffer(buffer);
      } catch {
        throw new Error(
          `Unsupported file type: "${filename}". ` +
          'Accepted formats: .xlsx, .xls, .csv, .png, .jpg, .webp, .pdf'
        );
      }
  }
}
