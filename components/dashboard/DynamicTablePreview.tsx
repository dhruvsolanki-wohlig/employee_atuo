'use client';

import React, { useEffect, useState } from 'react';

interface RawRow {
  [key: string]: unknown;
}

interface CanonicalEmployee {
  id: string;
  allocationStatus: string;
  project: string | null;
  _raw?: RawRow;
  [key: string]: unknown;
}

interface ExtractedData {
  timestamp: string;
  employees: CanonicalEmployee[];
}

export default function DynamicTablePreview() {
  const [data, setData] = useState<ExtractedData | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/extracted-data');
      if (!res.ok) {
        throw new Error('No extracted data found. Please run the extraction process first.');
      }
      const json = await res.json();
      setData(json);
    } catch (err: unknown) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // Allow an external trigger to refresh data (e.g., from ControlPanel)
    const interval = setInterval(() => {
      // Optional: auto-poll or rely on a global event to refresh
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  const downloadPDF = async () => {
    setDownloading(true);
    setError(null);
    try {
      const res = await fetch('/api/generate-table-pdf');
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to generate PDF');
      }
      
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Unallocated-Staff-Report.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err: unknown) {
      setError((err as Error).message);
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return (
      <div className="card report-preview-card">
        <div className="card-header">
          <div className="card-icon">⏳</div>
          <h2>Unallocated Employees Table</h2>
        </div>
        <div className="report-content-empty">
          <p>Loading extracted data...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="card report-preview-card">
        <div className="card-header">
          <div className="card-icon">📊</div>
          <h2>Unallocated Employees Table</h2>
          <button className="btn btn-secondary btn-sm" onClick={fetchData}>
            Refresh
          </button>
        </div>
        <div className="report-content-empty">
          <p>{error || 'No data available'}</p>
        </div>
      </div>
    );
  }

  // Filter the data based on user requirements: "Current Project" as null or "No Task"
  const filteredEmployees = data.employees.filter((emp) => {
    const proj = emp.project?.trim().toLowerCase();
    return proj === 'no task' || proj === 'null' || proj === '' || emp.project === null;
  });

  // Derive columns from the first available _raw object
  let columns: string[] = [];
  if (filteredEmployees.length > 0 && filteredEmployees[0]._raw) {
    columns = Object.keys(filteredEmployees[0]._raw).filter(k => k !== '__EMPTY' && !k.startsWith('__EMPTY_'));
  } else if (data.employees.length > 0 && data.employees[0]._raw) {
    // Fallback: grab columns from the general pool if the filtered set is missing columns
    columns = Object.keys(data.employees[0]._raw).filter(k => k !== '__EMPTY' && !k.startsWith('__EMPTY_'));
  }

  return (
    <div className="card report-preview-card" style={{ gridColumn: '1 / -1', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)', borderRadius: '16px', overflow: 'hidden', border: '1px solid #e5e7eb' }}>
      <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#ffffff', padding: '24px 32px', borderBottom: '1px solid #f3f4f6' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div className="card-icon" style={{ background: '#fef3c7', color: '#d97706', padding: '10px', borderRadius: '12px', fontSize: '20px' }}>📋</div>
          <div>
            <h2 style={{ margin: '0 0 4px 0', fontSize: '20px', color: '#111827', fontWeight: '600' }}>Unallocated Employees</h2>
            <span style={{ fontSize: '13px', color: '#6b7280' }}>Staff without an active project assignment</span>
          </div>
          <span style={{ fontSize: '12px', background: '#eab308', color: '#1f2937', padding: '4px 12px', borderRadius: '20px', fontWeight: '700', marginLeft: '8px', boxShadow: '0 2px 4px rgba(234, 179, 8, 0.2)' }}>
            {filteredEmployees.length} Found
          </span>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-secondary btn-sm" onClick={fetchData} disabled={loading || downloading} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 16px', borderRadius: '8px', fontWeight: '500', transition: 'all 0.2s' }}>
            🔄 Refresh
          </button>
          <button className="btn btn-primary btn-sm" onClick={downloadPDF} disabled={loading || downloading || filteredEmployees.length === 0} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 16px', borderRadius: '8px', fontWeight: '500', background: '#4f46e5', color: '#fff', border: 'none', boxShadow: '0 4px 6px rgba(79, 70, 229, 0.2)', transition: 'all 0.2s' }}>
            {downloading ? '⏳ Generating...' : '📥 Download PDF'}
          </button>
        </div>
      </div>

      <div style={{ padding: '0', overflowX: 'auto', background: '#fcfcfd' }}>
        {filteredEmployees.length === 0 ? (
          <div className="report-content-empty" style={{ minHeight: '300px', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', background: '#ffffff' }}>
            <div style={{ fontSize: '40px', marginBottom: '16px' }}>✨</div>
            <p style={{ color: '#4b5563', fontSize: '16px', fontWeight: '500' }}>No employees found with Project as &quot;null&quot; or &quot;No Task&quot;.</p>
            <p style={{ color: '#9ca3af', fontSize: '14px', marginTop: '4px' }}>Upload a new sheet to update the tracker.</p>
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', background: '#ffffff' }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0' }}>
                {columns.map((col) => (
                  <th key={col} style={{ padding: '16px 24px', color: '#475569', fontSize: '12px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.05em', whiteSpace: 'nowrap' }}>
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredEmployees.map((emp, idx) => (
                <tr key={emp.id || idx} style={{ borderBottom: '1px solid #f1f5f9', transition: 'background-color 0.15s ease' }} onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f8fafc'} onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}>
                  {columns.map((col) => {
                    const val = emp._raw ? emp._raw[col] : '';
                    return (
                      <td key={col} style={{ padding: '16px 24px', color: '#334155', fontSize: '14px', fontWeight: '400' }}>
                        {String(val ?? '-')}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
