import { CanonicalEmployee, LocationStat } from '@/lib/types';

/**
 * Compute headcount and allocation status by location.
 */
export function computeLocationAnalysis(
  employees: CanonicalEmployee[]
): LocationStat[] {
  const map = new Map<string, LocationStat>();

  for (const emp of employees) {
    const loc = emp.location ?? 'Unknown';
    if (!map.has(loc)) {
      map.set(loc, {
        location: loc,
        headcount: 0,
        allocated: 0,
        unallocated: 0,
      });
    }
    const s = map.get(loc)!;
    s.headcount++;
    if (emp.allocationStatus === 'Allocated') {
      s.allocated++;
    } else {
      s.unallocated++;
    }
  }

  return Array.from(map.values()).sort((a, b) => b.headcount - a.headcount);
}
