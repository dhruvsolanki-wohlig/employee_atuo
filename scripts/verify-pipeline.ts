import assert from 'assert';
import fs from 'fs';

import { CanonicalEmployee } from '../lib/types';
import { computeAllAnalytics } from '../lib/analytics';


// Mock Data: 15 Employees
const mockEmployees: CanonicalEmployee[] = [
  { id: 'E01', name: 'Alice', employeeType: 'Internal', allocationStatus: 'Allocated', manager: 'John', project: 'Alpha', location: 'New York', department: 'Eng', role: 'Dev', reportingDate: '2026-06-01' },
  { id: 'E02', name: 'Bob', employeeType: 'Internal', allocationStatus: 'Allocated', manager: 'John', project: 'Alpha', location: 'New York', department: 'Eng', role: 'Dev', reportingDate: '2026-06-01' },
  { id: 'E03', name: 'Charlie', employeeType: 'Retainer', allocationStatus: 'Allocated', manager: 'John', project: 'Beta', location: 'London', department: 'Eng', role: 'QA', reportingDate: '2026-06-01' },
  { id: 'E04', name: 'Dave', employeeType: 'Project', allocationStatus: 'Allocated', manager: 'Sarah', project: 'Gamma', location: 'Berlin', department: 'Design', role: 'UX', reportingDate: '2026-06-01' },
  { id: 'E05', name: 'Eve', employeeType: 'Internal', allocationStatus: 'Unallocated', manager: 'Sarah', project: null, location: 'London', department: 'Design', role: 'UI', reportingDate: '2026-06-01' },
  { id: 'E06', name: 'Frank', employeeType: 'Retainer', allocationStatus: 'Unallocated', manager: 'Sarah', project: null, location: 'New York', department: 'Eng', role: 'Dev', reportingDate: '2026-06-01' },
  { id: 'E07', name: 'Grace', employeeType: 'Internal', allocationStatus: 'Allocated', manager: 'John', project: 'Alpha', location: 'London', department: 'Eng', role: 'Lead', reportingDate: '2026-06-01' },
  { id: 'E08', name: 'Heidi', employeeType: 'Unknown', allocationStatus: 'Allocated', manager: 'Unknown', project: 'Unknown Project 1', location: 'Remote', department: null, role: null, reportingDate: '2026-06-01' },
  { id: 'E09', name: 'Ivan', employeeType: 'Internal', allocationStatus: 'Allocated', manager: 'John', project: 'Beta', location: 'Berlin', department: 'Eng', role: 'Dev', reportingDate: '2026-06-01' },
  { id: 'E10', name: 'Judy', employeeType: 'Project', allocationStatus: 'Allocated', manager: 'Sarah', project: 'Gamma', location: 'New York', department: 'Design', role: 'UX', reportingDate: '2026-06-01' },
  { id: 'E11', name: 'Kevin', employeeType: 'Internal', allocationStatus: 'Unallocated', manager: 'John', project: null, location: 'New York', department: 'Eng', role: 'Dev', reportingDate: '2026-06-01' },
  { id: 'E12', name: 'Laura', employeeType: 'Retainer', allocationStatus: 'Allocated', manager: 'Sarah', project: 'Alpha', location: 'London', department: 'Design', role: 'UI', reportingDate: '2026-06-01' },
  { id: 'E13', name: 'Mike', employeeType: 'Internal', allocationStatus: 'Allocated', manager: 'John', project: 'Beta', location: 'New York', department: 'Eng', role: 'Dev', reportingDate: '2026-06-01' },
  { id: 'E14', name: 'Nina', employeeType: 'Project', allocationStatus: 'Unallocated', manager: 'Sarah', project: null, location: 'Berlin', department: 'Design', role: 'UX', reportingDate: '2026-06-01' },
  { id: 'E15', name: 'Oscar', employeeType: 'Internal', allocationStatus: 'Allocated', manager: 'John', project: 'Alpha', location: 'London', department: 'Eng', role: 'Dev', reportingDate: '2026-06-01' },
];


async function verifyPipeline() {
  console.log('Starting Verification Pipeline...\n');

  // 1. Compute Analytics
  console.log('1. Computing Analytics...');
  const analytics = computeAllAnalytics(mockEmployees);
  console.log('✅ Analytics computed successfully.\n');

  // 2. Assert Data Integrity
  console.log('2. Asserting Data Integrity...');
  try {
    // Overview Assertions
    assert.strictEqual(analytics.overview.totalEmployees, 15, 'Total employees should be 15');
    assert.strictEqual(analytics.overview.internal, 8, 'Internal employees should be 8');
    assert.strictEqual(analytics.overview.retainer, 3, 'Retainer employees should be 3');
    assert.strictEqual(analytics.overview.project, 3, 'Project employees should be 3');
    assert.strictEqual(analytics.overview.unknown, 1, 'Unknown employees should be 1');
    assert.strictEqual(analytics.overview.unallocated, 4, 'Unallocated employees should be 4');

    // Utilization Assertions (11 allocated / 15 total = 73.33%)
    assert.strictEqual(analytics.utilization.totalCount, 15, 'Total count for utilization should be 15');
    assert.strictEqual(analytics.utilization.utilizedCount, 11, 'Utilized count should be 11');
    assert.strictEqual(Math.round(analytics.utilization.utilizationPercent), 73, 'Utilization percent should be ~73');

    // Manager Assertions
    const john = analytics.managerAllocation.find(m => m.manager === 'John');
    assert.ok(john, 'Manager John should exist');
    assert.strictEqual(john.totalReports, 8, 'John should have 8 reports');
    assert.strictEqual(john.allocated, 7, 'John should have 7 allocated reports');
    assert.strictEqual(john.unallocated, 1, 'John should have 1 unallocated report');
    
    const sarah = analytics.managerAllocation.find(m => m.manager === 'Sarah');
    assert.ok(sarah, 'Manager Sarah should exist');
    assert.strictEqual(sarah.totalReports, 6, 'Sarah should have 6 reports');
    assert.strictEqual(sarah.allocated, 3, 'Sarah should have 3 allocated reports');
    assert.strictEqual(sarah.unallocated, 3, 'Sarah should have 3 unallocated reports');

    // Location Assertions
    const ny = analytics.locationAnalysis.find(l => l.location === 'New York');
    assert.ok(ny, 'Location New York should exist');
    assert.strictEqual(ny.headcount, 6, 'New York should have 6 employees');
    assert.strictEqual(ny.allocated, 4, 'New York should have 4 allocated employees');
    
    console.log('✅ All data assertions passed!\n');
  } catch (err: any) {
    console.error('❌ Data assertion failed:', err.message);
    process.exit(1);
  }

  console.log('\n🎉 Pipeline Verification Complete: All data logic accurate and fully functional.');
}

verifyPipeline().catch(console.error);
