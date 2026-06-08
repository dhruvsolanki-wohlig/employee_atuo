import { NextResponse } from 'next/server';
export const dynamic = 'force-dynamic';
import fs from 'fs';
import path from 'path';
import { buildTableHtml } from '@/lib/report/table-html-builder';
import { generateTablePDF } from '@/lib/report/pdf-generator';

export async function GET() {
  try {
    const outPath = path.join(process.cwd(), 'app', 'extracted.json');
    if (!fs.existsSync(outPath)) {
      return NextResponse.json({ error: 'No extracted data found to generate PDF.' }, { status: 404 });
    }

    const data = JSON.parse(fs.readFileSync(outPath, 'utf-8'));
    
    // Build HTML
    const html = buildTableHtml(data);
    
    // Generate PDF
    const pdfBuffer = await generateTablePDF(html);

    // Return as downloadable file
    return new NextResponse(pdfBuffer as unknown as BodyInit, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'attachment; filename="Unallocated-Staff-Report.pdf"',
      },
    });
  } catch (error: unknown) {
    console.error('Failed to generate table PDF:', error);
    return NextResponse.json({ error: (error as Error).message || 'Failed to generate PDF' }, { status: 500 });
  }
}
