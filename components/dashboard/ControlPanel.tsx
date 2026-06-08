'use client';

import React, { useState, useEffect, useCallback } from 'react';

interface ControlPanelProps {
  hasUploadedFile: boolean;
  uploadedFileUrls: string[];
}

export default function ControlPanel({ hasUploadedFile, uploadedFileUrls }: ControlPanelProps) {
  const [automationEnabled, setAutomationEnabled] = useState(false);
  const [loading, setLoading] = useState(false);
  const [runningNow, setRunningNow] = useState(false);
  const [extractingOCR, setExtractingOCR] = useState(false);
  const [lastRunStatus, setLastRunStatus] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Get next Thursday date
  const getNextThursday = useCallback((): string => {
    const now = new Date();
    const day = now.getDay();
    const daysUntilThursday = (4 - day + 7) % 7 || 7;
    const nextThursday = new Date(now);
    nextThursday.setDate(now.getDate() + daysUntilThursday);
    return nextThursday.toLocaleDateString('en-IN', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  }, []);

  const toggleAutomation = async () => {
    setLoading(true);
    try {
      const endpoint = automationEnabled
        ? '/api/automation/stop'
        : '/api/automation/start';
      const res = await fetch(endpoint, { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        setAutomationEnabled(data.enabled);
        setStatusMessage(
          data.enabled
            ? '✅ Automation enabled — next run on Thursday at 08:00 IST'
            : '⏸ Automation paused'
        );
      }
    } catch {
      setStatusMessage('❌ Failed to toggle automation');
    } finally {
      setLoading(false);
      setTimeout(() => setStatusMessage(null), 4000);
    }
  };

  const runNow = async () => {
    if (!hasUploadedFile) {
      setStatusMessage('⚠️ Upload file(s) first before running');
      setTimeout(() => setStatusMessage(null), 3000);
      return;
    }

    setRunningNow(true);
    setStatusMessage('🔄 Running pipeline...');
    try {
      const res = await fetch('/api/cron', {
        headers: { Authorization: `Bearer ${process.env.NEXT_PUBLIC_CRON_SECRET || 'local_dev_secret_replace_in_production'}` },
      });
      const data = await res.json();
      if (data.success) {
        setLastRunStatus('success');
        const filesMsg = data.fileCount > 1 ? ` across ${data.fileCount} files` : '';
        const sheetsMsg = data.sheetCount > 1 ? ` (${data.sheetCount} sheets)` : '';
        setStatusMessage(`✅ Report generated — ${data.employeeCount} employees processed${filesMsg}${sheetsMsg}`);
      } else {
        setLastRunStatus('error');
        setStatusMessage(`❌ ${data.error || 'Run failed'}`);
      }
    } catch (error) {
      setLastRunStatus('error');
      setStatusMessage(`❌ ${String(error)}`);
    } finally {
      setRunningNow(false);
    }
  };


  const extractOCR = async () => {
    if (!hasUploadedFile || uploadedFileUrls.length === 0) {
      setStatusMessage('⚠️ Upload file(s) first');
      setTimeout(() => setStatusMessage(null), 3000);
      return;
    }

    setExtractingOCR(true);
    setStatusMessage(`🔍 Running OCR Extraction on ${uploadedFileUrls.length} file${uploadedFileUrls.length !== 1 ? 's' : ''}...`);
    try {
      const res = await fetch('/api/extract-ocr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ urls: uploadedFileUrls }),
      });

      const data = await res.json();
      if (data.success) {
        setStatusMessage(`✅ Extraction complete: saved to app/extracted.json (${data.employeeCount} employees found)`);
      } else {
        setStatusMessage(`❌ Extraction failed: ${data.error}`);
      }
    } catch (error) {
      setStatusMessage(`❌ ${String(error)}`);
    } finally {
      setExtractingOCR(false);
    }
  };

  useEffect(() => {
    // Check initial automation status
    fetch('/api/run-history')
      .then((r) => r.json())
      .then((data) => {
        if (data.runs?.length > 0) {
          setLastRunStatus(data.runs[0].status);
        }
      })
      .catch(() => {});
  }, []);

  return (
    <div className="card">
      <div className="card-header">
        <div className="card-icon">⚡</div>
        <h2>Automation Control</h2>
      </div>

      <div className="control-content">
        {/* Toggle Switch */}
        <div className="toggle-row">
          <span className="toggle-label">Weekly Automation</span>
          <button
            className={`toggle-switch ${automationEnabled ? 'toggle-on' : 'toggle-off'}`}
            onClick={toggleAutomation}
            disabled={loading}
            id="automation-toggle"
          >
            <span className="toggle-knob" />
            <span className="toggle-text">
              {automationEnabled ? 'ON' : 'OFF'}
            </span>
          </button>
        </div>

        {/* Status Info */}
        <div className="status-grid">
          <div className="status-item">
            <span className="status-label">Status</span>
            <span className={`status-badge ${automationEnabled ? 'badge-active' : 'badge-inactive'}`}>
              {automationEnabled ? '● Active' : '○ Inactive'}
            </span>
          </div>
          <div className="status-item">
            <span className="status-label">Next Run</span>
            <span className="status-value">
              {automationEnabled ? `${getNextThursday()} at 08:00 IST` : '—'}
            </span>
          </div>
          <div className="status-item">
            <span className="status-label">Last Run</span>
            <span className={`status-badge ${
              lastRunStatus === 'success' ? 'badge-success' : 
              lastRunStatus === 'error' ? 'badge-error' : 'badge-inactive'
            }`}>
              {lastRunStatus === 'success' ? '✓ Success' : 
               lastRunStatus === 'error' ? '✗ Error' : 'No runs yet'}
            </span>
          </div>
          <div className="status-item">
            <span className="status-label">Files Loaded</span>
            <span className="status-value">
              {uploadedFileUrls.length > 0 ? `${uploadedFileUrls.length} file${uploadedFileUrls.length !== 1 ? 's' : ''}` : '—'}
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="action-buttons">
          <button
            className="btn btn-primary"
            onClick={runNow}
            disabled={runningNow || !hasUploadedFile}
            id="run-now-btn"
          >
            {runningNow ? (
              <>
                <span className="btn-spinner" />
                Running...
              </>
            ) : (
              <>▶ Run Now</>
            )}
          </button>

          <button
            className="btn btn-secondary"
            onClick={extractOCR}
            disabled={extractingOCR || !hasUploadedFile}
            style={{ marginLeft: '8px', background: '#eab308', color: '#1f2937', borderColor: '#ca8a04' }}
          >
            {extractingOCR ? (
              <>
                <span className="btn-spinner" style={{ borderTopColor: '#1f2937' }} />
                Extracting...
              </>
            ) : (
              <>🔍 Extract (OCR)</>
            )}
          </button>
        </div>

        {/* Status Message */}
        {statusMessage && (
          <div className={`status-message ${
            statusMessage.startsWith('✅') ? 'status-success' :
            statusMessage.startsWith('❌') ? 'status-error' :
            statusMessage.startsWith('⚠️') ? 'status-warning' :
            'status-info'
          }`}>
            {statusMessage}
          </div>
        )}
      </div>
    </div>
  );
}
