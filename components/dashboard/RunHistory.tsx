'use client';

import React, { useState, useEffect } from 'react';
import { RunRecord } from '@/lib/types';

export default function RunHistory() {
  const [runs, setRuns] = useState<RunRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const perPage = 10;

  const fetchHistory = async () => {
    try {
      const res = await fetch('/api/run-history');
      const data = await res.json();
      setRuns(data.runs || []);
    } catch {
      console.error('Failed to fetch run history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();

    // Auto-refresh every 30 seconds
    const interval = setInterval(fetchHistory, 30000);
    return () => clearInterval(interval);
  }, []);

  const paginatedRuns = runs.slice(page * perPage, (page + 1) * perPage);
  const totalPages = Math.ceil(runs.length / perPage);

  const formatDate = (dateStr: string): string => {
    try {
      return new Date(dateStr).toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="card card-full-width">
      <div className="card-header">
        <div className="card-icon">📋</div>
        <h2>Run History</h2>
        <button className="refresh-btn" onClick={fetchHistory} title="Refresh">
          🔄
        </button>
      </div>

      {loading ? (
        <div className="table-loading">
          <div className="progress-spinner" />
          <p>Loading run history...</p>
        </div>
      ) : runs.length === 0 ? (
        <div className="table-empty">
          <p>No runs recorded yet. Upload a file and click &quot;Run Now&quot; to start.</p>
        </div>
      ) : (
        <>
          <div className="table-wrapper">
            <table className="run-table" id="run-history-table">
              <thead>
                <tr>
                  <th>Run #</th>
                  <th>Date &amp; Time</th>
                  <th>Status</th>
                  <th>Employees</th>
                  <th>Source File</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedRuns.map((run, index) => (
                  <tr key={run.runId || index}>
                    <td className="run-number">
                      {runs.length - (page * perPage + index)}
                    </td>
                    <td className="run-date mono">
                      {run.startedAt ? formatDate(run.startedAt) : '—'}
                    </td>
                    <td>
                      <span
                        className={`status-pill ${
                          run.status === 'success'
                            ? 'pill-success'
                            : run.status === 'error'
                            ? 'pill-error'
                            : 'pill-running'
                        }`}
                      >
                        {run.status === 'success'
                          ? '✓ Success'
                          : run.status === 'error'
                          ? '✗ Error'
                          : '● Running'}
                      </span>
                    </td>
                    <td className="num">{run.employeeCount ?? '—'}</td>
                    <td className="source-file mono">
                      {run.sourceFile
                        ? run.sourceFile.split('/').pop()
                        : '—'}
                    </td>
                    <td className="actions">
                      {run.reportUrl && (
                        <a
                          href={run.reportUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="action-link"
                        >
                          📥 Download
                        </a>
                      )}
                      {run.error && (
                        <span
                          className="action-link error-link"
                          title={run.error}
                        >
                          ⚠ Details
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="pagination">
              <button
                className="page-btn"
                onClick={() => setPage(Math.max(0, page - 1))}
                disabled={page === 0}
              >
                ← Prev
              </button>
              <span className="page-info">
                Page {page + 1} of {totalPages}
              </span>
              <button
                className="page-btn"
                onClick={() => setPage(Math.min(totalPages - 1, page + 1))}
                disabled={page >= totalPages - 1}
              >
                Next →
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
