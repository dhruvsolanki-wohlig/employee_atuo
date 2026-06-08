import { CanonicalEmployee, ManagerStat } from '@/lib/types';

/**
 * Compute per-manager allocation statistics.
 * Groups employees by manager and calculates allocation rates.
 */
export function computeManagerAllocation(
  employees: CanonicalEmployee[]
): ManagerStat[] {
  const map = new Map<string, ManagerStat>();

  for (const emp of employees) {
    const mgr = emp.manager ?? 'Unassigned';
    if (!map.has(mgr)) {
      map.set(mgr, {
        manager: mgr,
        totalReports: 0,
        allocated: 0,
        unallocated: 0,
        utilizationPercent: 0,
      });
    }
    const s = map.get(mgr)!;
    s.totalReports++;
    if (emp.allocationStatus === 'Allocated') {
      s.allocated++;
    } else {
      s.unallocated++;
    }
  }

  return Array.from(map.values())
    .map((s) => ({
      ...s,
      utilizationPercent: Math.round((s.allocated / s.totalReports) * 100),
    }))
    .sort((a, b) => b.totalReports - a.totalReports);
}
