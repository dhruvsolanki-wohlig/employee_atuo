import { CanonicalEmployee, DistributionSlice } from '@/lib/types';

const TYPE_COLORS: Record<string, string> = {
  Internal: '#2563EB',
  Retainer: '#16A34A',
  Project: '#D97706',
  Unknown: '#9CA3AF',
};

/**
 * Compute workforce distribution by employee type.
 * Returns slices for donut/treemap charts.
 */
export function computeDistribution(
  employees: CanonicalEmployee[]
): DistributionSlice[] {
  const total = employees.length || 1;

  return Object.entries(TYPE_COLORS).map(([label, color]) => {
    const count = employees.filter((e) => e.employeeType === label).length;
    return {
      label,
      count,
      percent: Math.round((count / total) * 100),
      color,
    };
  });
}
