import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';

const isLocal = process.env.NODE_ENV === 'development';

export async function generateTablePDF(htmlContent: string): Promise<Buffer> {
  let browser;
  try {
    const executablePath = isLocal
      ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
      : await chromium.executablePath();

    browser = await puppeteer.launch({
      executablePath,
      args: isLocal ? ['--no-sandbox'] : chromium.args,
      headless: true, // sparticuz requires this to be a boolean, true is standard for newer puppeteer
    });

    const page = await browser.newPage();
    
    // Set viewport wide enough for a large table
    await page.setViewport({ width: 1200, height: 800 });

    await page.setContent(htmlContent, {
      waitUntil: 'load',
      timeout: 30000,
    });

    const pdfBuffer = await page.pdf({
      format: 'A4',
      landscape: true, // Tables look better in landscape
      printBackground: true,
      margin: { top: '20px', bottom: '20px', left: '20px', right: '20px' },
    });

    return Buffer.from(pdfBuffer);
  } catch (error) {
    console.error('PDF Generation Error:', error);
    throw new Error('Failed to generate PDF');
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}
