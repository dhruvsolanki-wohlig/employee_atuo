import { CanonicalEmployee, UnknownProjectEmployee } from '@/lib/types';

/**
 * List employees with unknown type or no project assigned.
 * These are data quality issues that need attention.
 */
export function computeUnknownProjects(
  employees: CanonicalEmployee[]
): UnknownProjectEmployee[] {
  return employees
    .filter((e) => e.employeeType === 'Unknown' || !e.project)
    .map((e) => ({
      name: e.name,
      employeeType: e.employeeType,
      manager: e.manager,
      location: e.location,
      role: e.role,
      projectRaw: e.project,
    }));
}
