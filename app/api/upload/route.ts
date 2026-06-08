import { NextRequest, NextResponse } from 'next/server';

/**
 * POST /api/upload
 * Receive one or more Excel files and store them.
 * Uses Vercel Blob in production, local filesystem in dev.
 *
 * The form data can contain multiple files under the 'file' key or
 * numbered keys like 'file0', 'file1', etc.
 */
export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();

    // Collect all files from the form data
    const files: File[] = [];

    // Check 'file' key (single or multiple entries)
    const fileEntries = formData.getAll('file');
    for (const entry of fileEntries) {
      if (entry instanceof File) {
        files.push(entry);
      }
    }

    // Also check numbered keys: file0, file1, ...
    for (let i = 0; i < 50; i++) {
      const entry = formData.get(`file${i}`);
      if (entry instanceof File) {
        files.push(entry);
      }
    }

    if (files.length === 0) {
      return NextResponse.json({ error: 'No files provided' }, { status: 400 });
    }

    // Validate all files
    const validExtensions = /\.(xlsx|xls|csv)$/i;
    const MAX_SIZE = 50 * 1024 * 1024; // 50MB per file

    for (const file of files) {
      if (!validExtensions.test(file.name)) {
        return NextResponse.json(
          { error: `Invalid file type: "${file.name}". Only Excel (.xlsx, .xls) and CSV files are accepted.` },
          { status: 400 }
        );
      }
      if (file.size > MAX_SIZE) {
        return NextResponse.json(
          { error: `File "${file.name}" exceeds 50MB limit` },
          { status: 400 }
        );
      }
    }

    // Process and store each file
    const uploadedFiles = [];

    for (const file of files) {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const pathname = `uploads/${Date.now()}-${safeName}`;
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      let url: string;

      if (process.env.BLOB_READ_WRITE_TOKEN) {
        const { put } = await import('@vercel/blob');
        const blob = await put(pathname, buffer, {
          access: 'public',
          contentType: file.type || 'application/octet-stream',
        });
        url = blob.url;
      } else {
        // Local development: store file temporarily
        const fs = await import('fs');
        const path = await import('path');
        const tmpDir = path.join(process.cwd(), '.tmp-uploads');

        if (!fs.existsSync(tmpDir)) {
          fs.mkdirSync(tmpDir, { recursive: true });
        }

        const filePath = path.join(tmpDir, `${Date.now()}-${safeName}`);
        fs.writeFileSync(filePath, buffer);
        url = filePath;
      }

      uploadedFiles.push({
        url,
        pathname,
        size: buffer.length,
        name: safeName,
      });
    }

    // Return array + backward-compatible single-file fields
    return NextResponse.json({
      // Backward compatible (first file)
      url: uploadedFiles[0].url,
      pathname: uploadedFiles[0].pathname,
      size: uploadedFiles[0].size,
      name: uploadedFiles[0].name,
      // Multi-file support
      files: uploadedFiles,
      fileCount: uploadedFiles.length,
    });
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { error: 'Upload failed', details: String(error) },
      { status: 500 }
    );
  }
}
