import { CanonicalEmployee, UnallocatedEmployee } from '@/lib/types';

/**
 * List all unallocated employees with details and days since unallocated.
 */
export function computeUnallocatedAnalysis(
  employees: CanonicalEmployee[]
): UnallocatedEmployee[] {
  const today = new Date();

  return employees
    .filter((e) => e.allocationStatus === 'Unallocated')
    .map((e) => ({
      name: e.name,
      role: e.role,
      location: e.location,
      manager: e.manager,
      employeeType: e.employeeType,
      daysSinceUnallocated: e.reportingDate
        ? Math.floor(
            (today.getTime() - new Date(e.reportingDate).getTime()) / 86400000
          )
        : null,
    }))
    .sort(
      (a, b) =>
        (b.daysSinceUnallocated ?? 0) - (a.daysSinceUnallocated ?? 0)
    );
}
