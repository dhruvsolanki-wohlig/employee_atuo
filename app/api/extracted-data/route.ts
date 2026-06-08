import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function GET() {
  try {
    const outPath = path.join(process.cwd(), 'app', 'extracted.json');
    if (!fs.existsSync(outPath)) {
      return NextResponse.json({ error: 'No data extracted yet.' }, { status: 404 });
    }
    const data = fs.readFileSync(outPath, 'utf-8');
    return NextResponse.json(JSON.parse(data));
  } catch (error) {
    console.error('Error fetching extracted data:', error);
    return NextResponse.json({ error: 'Failed to read data' }, { status: 500 });
  }
}
