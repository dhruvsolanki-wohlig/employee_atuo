import { CanonicalEmployee, ProjectStat } from '@/lib/types';

/**
 * Compute per-project allocation headcount.
 * Only counts employees who are Allocated and have a project assigned.
 */
export function computeProjectAllocation(
  employees: CanonicalEmployee[]
): ProjectStat[] {
  const map = new Map<string, ProjectStat>();

  for (const emp of employees) {
    if (!emp.project || emp.allocationStatus !== 'Allocated') continue;

    const key = emp.project;
    if (!map.has(key)) {
      map.set(key, {
        project: key,
        headcount: 0,
        internal: 0,
        retainer: 0,
        projectType: 0,
      });
    }
    const s = map.get(key)!;
    s.headcount++;
    if (emp.employeeType === 'Internal') s.internal++;
    else if (emp.employeeType === 'Retainer') s.retainer++;
    else if (emp.employeeType === 'Project') s.projectType++;
  }

  return Array.from(map.values()).sort((a, b) => b.headcount - a.headcount);
}
