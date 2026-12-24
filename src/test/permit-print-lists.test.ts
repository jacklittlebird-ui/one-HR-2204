import { describe, expect, it } from 'vitest';
import { permitPrintEmployeeIds } from '@/lib/permitPrintLists';

const lists = [
  { key: 'port_authority_monthly', label: 'monthly', employeeIds: ['monthly-employee'] },
  { key: 'port_authority_renew', label: 'renew', employeeIds: ['renew-employee'] },
  { key: 'security_cairo_renew', label: 'linked', employeeIds: ['renew-employee', 'other-employee'] },
];

describe('permit form print selection', () => {
  it('keeps three-month ports issuance independent from ordinary issuance', () => {
    const portsLists = [
      { key: 'ports_security_issue_3months', label: 'three months', employeeIds: ['three-month-employee'] },
      { key: 'ports_security_issue', label: 'ordinary', employeeIds: ['ordinary-employee'] },
    ];
    expect(permitPrintEmployeeIds(portsLists, 'ports_security_issue_3months')).toEqual(['three-month-employee']);
    expect(permitPrintEmployeeIds(portsLists, 'ports_security_issue')).toEqual(['ordinary-employee']);
  });

  it('keeps monthly permits independent from issuance and renewal lists', () => {
    expect(permitPrintEmployeeIds(lists, 'port_authority_monthly')).toEqual(['monthly-employee']);
    expect(permitPrintEmployeeIds(lists, 'port_authority_renew')).toEqual(['renew-employee']);
  });

  it('prints each employee once when selecting all linked lists', () => {
    expect(permitPrintEmployeeIds(lists, 'all')).toEqual(['monthly-employee', 'renew-employee', 'other-employee']);
  });

  it('does not fall back to other lists when the chosen list is empty', () => {
    expect(permitPrintEmployeeIds(lists, 'port_authority_issue')).toEqual([]);
  });
});