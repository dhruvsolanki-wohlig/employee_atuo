import { CanonicalEmployee, UtilizationData } from '@/lib/types';

/**
 * Compute workforce utilization percentage.
 * Utilization = Allocated / Total × 100
 */
export function computeUtilization(
  employees: CanonicalEmployee[]
): UtilizationData {
  const allocated = employees.filter(
    (e) => e.allocationStatus === 'Allocated'
  ).length;
  const total = employees.length;

  return {
    utilizedCount: allocated,
    totalCount: total,
    utilizationPercent:
      total > 0 ? Math.round((allocated / total) * 100) : 0,
    targetPercent: 85,
  };
}
