interface CanonicalEmployee {
  id: string;
  allocationStatus: string;
  project: string | null;
  _raw?: Record<string, unknown>;
  [key: string]: unknown;
}

interface ExtractedData {
  timestamp: string;
  employees: CanonicalEmployee[];
}

export function buildTableHtml(data: ExtractedData): string {
  // Filter for project as null or "No Task"
  const filteredEmployees = data.employees.filter((emp) => {
    const proj = emp.project?.trim().toLowerCase();
    return proj === 'no task' || proj === 'null' || proj === '' || emp.project === null;
  });

  let columns: string[] = [];
  if (filteredEmployees.length > 0 && filteredEmployees[0]._raw) {
    columns = Object.keys(filteredEmployees[0]._raw).filter(
      (k) => k !== '__EMPTY' && !k.startsWith('__EMPTY_')
    );
  } else if (data.employees.length > 0 && data.employees[0]._raw) {
    columns = Object.keys(data.employees[0]._raw).filter(
      (k) => k !== '__EMPTY' && !k.startsWith('__EMPTY_')
    );
  }

  const dateStr = new Date(data.timestamp).toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>Unallocated Staff Tracker</title>
  <style>
    :root {
      --primary: #4f46e5;
      --surface: #ffffff;
      --bg: #f3f4f6;
      --text-main: #1f2937;
      --text-muted: #6b7280;
      --border: #e5e7eb;
    }
    
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');

    body {
      font-family: 'Inter', sans-serif;
      background-color: var(--bg);
      color: var(--text-main);
      margin: 0;
      padding: 40px;
    }
    
    .report-container {
      background: var(--surface);
      border-radius: 12px;
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
      padding: 30px;
      max-width: 1200px;
      margin: 0 auto;
    }

    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      border-bottom: 2px solid var(--border);
      padding-bottom: 20px;
      margin-bottom: 30px;
    }

    .header h1 {
      margin: 0 0 8px 0;
      font-size: 24px;
      color: var(--text-main);
    }

    .header p {
      margin: 0;
      color: var(--text-muted);
      font-size: 14px;
    }

    .badge {
      background: #eab308;
      color: #1f2937;
      padding: 6px 16px;
      border-radius: 20px;
      font-weight: 600;
      font-size: 14px;
    }

    .table-wrapper {
      width: 100%;
      overflow-x: auto;
    }

    table {
      width: 100%;
      border-collapse: separate;
      border-spacing: 0;
    }

    th {
      background: #f8fafc;
      padding: 14px 16px;
      text-align: left;
      font-weight: 600;
      font-size: 13px;
      color: var(--text-muted);
      border-bottom: 2px solid var(--border);
      text-transform: uppercase;
      letter-spacing: 0.05em;
      white-space: nowrap;
    }

    td {
      padding: 14px 16px;
      font-size: 14px;
      color: var(--text-main);
      border-bottom: 1px solid var(--border);
    }

    tr:last-child td {
      border-bottom: none;
    }

    tr:nth-child(even) {
      background-color: #fafafa;
    }
    
    .empty-state {
      text-align: center;
      padding: 40px;
      color: var(--text-muted);
    }
  </style>
</head>
<body>
  <div class="report-container">
    <div class="header">
      <div>
        <h1>Unallocated Employees (No Task)</h1>
        <p>Generated on ${dateStr}</p>
      </div>
      <div class="badge">${filteredEmployees.length} Found</div>
    </div>
    
    <div class="table-wrapper">
      ${filteredEmployees.length === 0 
        ? '<div class="empty-state">No employees found with Project as "null" or "No Task".</div>' 
        : `
      <table>
        <thead>
          <tr>
            ${columns.map((col) => `<th>${col}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${filteredEmployees.map((emp) => `
            <tr>
              ${columns.map((col) => {
                const val = emp._raw ? emp._raw[col] : '';
                return `<td>${String(val ?? '-')}</td>`;
              }).join('')}
            </tr>
          `).join('')}
        </tbody>
      </table>
      `}
    </div>
  </div>
  <!-- Hidden element to signal Puppeteer that the page is fully rendered -->
  <div id="render-complete" style="display:none;"></div>
</body>
</html>
  `;
}
