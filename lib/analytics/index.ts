import { CanonicalEmployee, ReportData } from '@/lib/types';
import { computeWorkforceOverview } from './workforce-overview';
import { computeUtilization } from './utilization';
import { computeDistribution } from './distribution';
import { computeManagerAllocation } from './manager-allocation';
import { computeProjectAllocation } from './project-allocation';
import { computeLocationAnalysis } from './location-analysis';
import { computeUnallocatedAnalysis } from './unallocated-analysis';
import { computeUnknownProjects } from './unknown-projects';

/**
 * Compute all analytics in one call.
 * This is the single entry point used by the report pipeline.
 */
export function computeAllAnalytics(
  employees: CanonicalEmployee[]
): ReportData {
  return {
    overview: computeWorkforceOverview(employees),
    utilization: computeUtilization(employees),
    distribution: computeDistribution(employees),
    managerAllocation: computeManagerAllocation(employees),
    projectAllocation: computeProjectAllocation(employees),
    locationAnalysis: computeLocationAnalysis(employees),
    unallocatedAnalysis: computeUnallocatedAnalysis(employees),
    unknownProjects: computeUnknownProjects(employees),
  };
}

// Re-export individual functions for direct use
export { computeWorkforceOverview } from './workforce-overview';
export { computeUtilization } from './utilization';
export { computeDistribution } from './distribution';
export { computeManagerAllocation } from './manager-allocation';
export { computeProjectAllocation } from './project-allocation';
export { computeLocationAnalysis } from './location-analysis';
export { computeUnallocatedAnalysis } from './unallocated-analysis';
export { computeUnknownProjects } from './unknown-projects';
