import { CanonicalEmployee, WorkforceOverview } from '@/lib/types';

/**
 * Compute high-level workforce overview counts.
 */
export function computeWorkforceOverview(
  employees: CanonicalEmployee[]
): WorkforceOverview {
  return {
    totalEmployees: employees.length,
    internal: employees.filter((e) => e.employeeType === 'Internal').length,
    retainer: employees.filter((e) => e.employeeType === 'Retainer').length,
    project: employees.filter((e) => e.employeeType === 'Project').length,
    unallocated: employees.filter(
      (e) => e.allocationStatus === 'Unallocated'
    ).length,
    unknown: employees.filter((e) => e.employeeType === 'Unknown').length,
  };
}
