// ============================================================
// Canonical data types for the Wohlig Workforce Automation
// ============================================================

export interface CanonicalEmployee {
  id: string;
  name: string;
  employeeType: 'Internal' | 'Retainer' | 'Project' | 'Unknown';
  allocationStatus: 'Allocated' | 'Unallocated' | 'Unknown';
  manager: string | null;
  project: string | null;
  location: string | null;
  department: string | null;
  role: string | null;
  reportingDate: string | null; // ISO date string
  _raw?: Record<string, unknown>; // Preserved original spreadsheet row
}

// ============================================================
// Analytics result types
// ============================================================

export interface WorkforceOverview {
  totalEmployees: number;
  internal: number;
  retainer: number;
  project: number;
  unallocated: number;
  unknown: number;
}

export interface UtilizationData {
  utilizedCount: number;
  totalCount: number;
  utilizationPercent: number; // 0–100
  targetPercent: number;      // default 85
}

export interface DistributionSlice {
  label: string;
  count: number;
  percent: number;
  color: string; // hex
}

export interface ManagerStat {
  manager: string;
  totalReports: number;
  allocated: number;
  unallocated: number;
  utilizationPercent: number;
}

export interface ProjectStat {
  project: string;
  headcount: number;
  internal: number;
  retainer: number;
  projectType: number;
}

export interface LocationStat {
  location: string;
  headcount: number;
  allocated: number;
  unallocated: number;
}

export interface UnallocatedEmployee {
  name: string;
  role: string | null;
  location: string | null;
  manager: string | null;
  employeeType: string;
  daysSinceUnallocated: number | null;
}

export interface UnknownProjectEmployee {
  name: string;
  employeeType: string;
  manager: string | null;
  location: string | null;
  role: string | null;
  projectRaw: string | null;
}

// ============================================================
// Aggregated report data
// ============================================================

export interface ReportData {
  overview: WorkforceOverview;
  utilization: UtilizationData;
  distribution: DistributionSlice[];
  managerAllocation: ManagerStat[];
  projectAllocation: ProjectStat[];
  locationAnalysis: LocationStat[];
  unallocatedAnalysis: UnallocatedEmployee[];
  unknownProjects: UnknownProjectEmployee[];
}

// ============================================================
// Ingestion types
// ============================================================

export interface RawSheet {
  sheetName: string;
  headers: string[];
  rows: Record<string, unknown>[];
  rowCount: number;
}

// ============================================================
// Run history types
// ============================================================

export interface RunRecord {
  runId: string;
  status: 'running' | 'success' | 'error';
  startedAt: string;
  completedAt?: string;
  employeeCount?: number;
  sourceFile?: string;
  error?: string;
  reportUrl?: string;
}

// ============================================================
// Schema mapping types
// ============================================================

export interface SchemaMapping {
  id: string | null;
  name: string | null;
  employeeType: string | null;
  allocationStatus: string | null;
  manager: string | null;
  project: string | null;
  location: string | null;
  department: string | null;
  role: string | null;
  reportingDate: string | null;
}
