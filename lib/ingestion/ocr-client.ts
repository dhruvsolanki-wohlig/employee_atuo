import { RawSheet } from '@/lib/types';

/**
 * Call the external OCR micro-service to extract tabular data from images.
 * The OCR service is a Python FastAPI app deployed on Railway/Render.
 */
export async function extractViaOCR(buffer: Buffer, filename: string): Promise<RawSheet[]> {
  const ocrUrl = process.env.OCR_SERVICE_URL;

  if (!ocrUrl) {
    throw new Error(
      'OCR_SERVICE_URL is not configured. ' +
      'The OCR micro-service is required for image/scanned PDF processing. ' +
      'Deploy the services/ocr/ FastAPI app to Railway or Render.'
    );
  }

  const formData = new FormData();
  const blob = new Blob([new Uint8Array(buffer)], { type: 'application/octet-stream' });
  formData.append('file', blob, filename);

  const response = await fetch(`${ocrUrl}/extract`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`OCR service error (${response.status}): ${errorText}`);
  }

  const data = await response.json() as {
    headers: string[];
    rows: Record<string, unknown>[];
  };

  return [
    {
      sheetName: 'OCR_Extracted',
      headers: data.headers,
      rows: data.rows,
      rowCount: data.rows.length,
    },
  ];
}
