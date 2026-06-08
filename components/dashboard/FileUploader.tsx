'use client';

import React, { useState, useRef, useCallback } from 'react';

interface UploadedFile {
  name: string;
  size: number;
  url: string;
  pathname: string;
}

interface UploadResult {
  files: UploadedFile[];
  fileCount: number;
}

interface FileUploaderProps {
  onFilesUploaded: (files: UploadedFile[]) => void;
}

export default function FileUploader({ onFilesUploaded }: FileUploaderProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const uploadFiles = async (files: File[]) => {
    setError(null);
    setUploading(true);
    setProgress(0);

    const validExtensions = /\.(xlsx|xls|csv)$/i;

    // Validate all files first
    for (const file of files) {
      if (!validExtensions.test(file.name)) {
        setError(`Invalid file: "${file.name}". Only .xlsx, .xls, and .csv files are accepted.`);
        setUploading(false);
        return;
      }

      if (file.size > 50 * 1024 * 1024) {
        setError(`File "${file.name}" exceeds 50MB limit`);
        setUploading(false);
        return;
      }
    }

    const formData = new FormData();
    for (const file of files) {
      formData.append('file', file);
    }

    try {
      const xhr = new XMLHttpRequest();

      const result = await new Promise<UploadResult>((resolve, reject) => {
        xhr.upload.addEventListener('progress', (e) => {
          if (e.lengthComputable) {
            setProgress(Math.round((e.loaded / e.total) * 100));
          }
        });

        xhr.addEventListener('load', () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            resolve(JSON.parse(xhr.responseText));
          } else {
            reject(new Error(JSON.parse(xhr.responseText).error || 'Upload failed'));
          }
        });

        xhr.addEventListener('error', () => reject(new Error('Network error')));
        xhr.open('POST', '/api/upload');
        xhr.send(formData);
      });

      const uploaded = result.files || [{
        name: (result as unknown as UploadedFile).name,
        size: (result as unknown as UploadedFile).size,
        url: (result as unknown as UploadedFile).url,
        pathname: (result as unknown as UploadedFile).pathname,
      }];

      setUploadedFiles(uploaded);
      onFilesUploaded(uploaded);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);

      const files = Array.from(e.dataTransfer.files);
      if (files.length > 0) {
        uploadFiles(files);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      uploadFiles(Array.from(files));
    }
  };

  const removeFile = (index: number) => {
    const updated = uploadedFiles.filter((_, i) => i !== index);
    setUploadedFiles(updated);
    onFilesUploaded(updated);
  };

  const clearAll = () => {
    setUploadedFiles([]);
    onFilesUploaded([]);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const formatSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="card">
      <div className="card-header">
        <div className="card-icon">📄</div>
        <h2>File Upload</h2>
        {uploadedFiles.length > 0 && (
          <span className="file-count-badge">{uploadedFiles.length} file{uploadedFiles.length !== 1 ? 's' : ''}</span>
        )}
      </div>

      <div
        className={`drop-zone ${isDragging ? 'drop-zone-active' : ''} ${uploading ? 'drop-zone-uploading' : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx,.xls,.csv"
          onChange={handleFileSelect}
          className="hidden"
          id="file-upload-input"
          multiple
        />

        {uploading ? (
          <div className="upload-progress">
            <div className="progress-spinner" />
            <p className="progress-text">Uploading... {progress}%</p>
            <div className="progress-bar-container">
              <div className="progress-bar" style={{ width: `${progress}%` }} />
            </div>
          </div>
        ) : (
          <>
            <div className="drop-icon">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="17 8 12 3 7 8" />
                <line x1="12" y1="3" x2="12" y2="15" />
              </svg>
            </div>
            <p className="drop-text">Drop your Excel workforce files here</p>
            <p className="drop-subtext">or click to browse • .xlsx, .xls, .csv • Multiple files supported</p>
          </>
        )}
      </div>

      {error && (
        <div className="error-message">
          <span className="error-icon">⚠️</span>
          {error}
        </div>
      )}

      {uploadedFiles.length > 0 && (
        <div className="uploaded-files-list">
          <div className="uploaded-files-header">
            <span className="uploaded-files-title">
              Uploaded Files ({uploadedFiles.length})
            </span>
            <button className="clear-all-btn" onClick={clearAll}>
              Clear All
            </button>
          </div>
          {uploadedFiles.map((file, idx) => (
            <div key={`${file.name}-${idx}`} className="upload-success">
              <span className="success-icon">✓</span>
              <div className="success-details">
                <p className="success-name">{file.name}</p>
                <p className="success-meta">
                  {formatSize(file.size)} • Ready for processing
                </p>
              </div>
              <button
                className="remove-file-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  removeFile(idx);
                }}
                title="Remove file"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
