'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import FileUploader from '@/components/dashboard/FileUploader';
import ControlPanel from '@/components/dashboard/ControlPanel';
import RunHistory from '@/components/dashboard/RunHistory';
import DynamicTablePreview from '@/components/dashboard/DynamicTablePreview';

interface UploadedFile {
  name: string;
  size: number;
  url: string;
  pathname: string;
}

export default function Dashboard() {
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);

  const handleFilesUploaded = (files: UploadedFile[]) => {
    setUploadedFiles(files);
  };

  return (
    <>
      {/* Navbar */}
      <nav className="navbar" id="main-navbar">
        <div className="navbar-brand">
          <Image
            src="/wohlig-logo.png"
            alt="Wohlig"
            className="navbar-logo"
            width={120}
            height={40}
          />
          <div>
            <div className="navbar-title">Workforce Data Explorer</div>
            <div className="navbar-subtitle">Unallocated Staff Tracker</div>
          </div>
        </div>
        <div className="navbar-status">
          <span className="status-dot active" />
          System Online
        </div>
      </nav>

      {/* Main Content */}
      <main className="main-container">
        <div className="dashboard-grid">
          {/* Panel 1: File Upload */}
          <FileUploader onFilesUploaded={handleFilesUploaded} />

          {/* Panel 2: Automation Control */}
          <ControlPanel
            hasUploadedFile={uploadedFiles.length > 0}
            uploadedFileUrls={uploadedFiles.map((f) => f.url)}
          />

          {/* Panel 3: Run History */}
          <RunHistory />

          {/* Dynamic Table Preview */}
          <DynamicTablePreview />
        </div>
      </main>
    </>
  );
}
