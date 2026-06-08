import { NextRequest, NextResponse } from 'next/server';
import { sendWeeklyReport } from '@/lib/email/sender';

/**
 * POST /api/send-email
 * Manually trigger sending the latest report via email.
 * Body: { reportUrl: string } — URL of the report PDF to attach
 */
export async function POST(req: NextRequest) {
  try {
    const { reportUrl } = await req.json();

    if (!reportUrl) {
      return NextResponse.json({ error: 'No report URL provided' }, { status: 400 });
    }

    // Fetch the PDF
    const res = await fetch(reportUrl);
    if (!res.ok) {
      return NextResponse.json({ error: 'Failed to fetch report PDF' }, { status: 400 });
    }
    const pdfBuffer = Buffer.from(await res.arrayBuffer());

    const reportDate = new Date().toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    await sendWeeklyReport(pdfBuffer, reportDate, reportUrl);

    return NextResponse.json({ success: true, message: 'Email sent' });
  } catch (error) {
    console.error('Send email error:', error);
    return NextResponse.json(
      { error: 'Email send failed', details: String(error) },
      { status: 500 }
    );
  }
}
