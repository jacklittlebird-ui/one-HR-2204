import { describe, expect, it } from 'vitest';
import { linkedPermitLists } from '@/lib/permitLinkedLists';
import { permitPrintEmployeeIds } from '@/lib/permitPrintLists';

describe('three-month permit pairing', () => {
  it('mirrors sector additions and removals only to three-month ports issuance', () => {
    expect(linkedPermitLists.security_airports_issue_3months).toBe('ports_security_issue_3months');
  });
  it('mirrors ports additions and removals only to three-month sector issuance', () => {
    expect(linkedPermitLists.ports_security_issue_3months).toBe('security_airports_issue_3months');
  });
  it('retains the ordinary issuance pair unchanged', () => {
    expect(linkedPermitLists.security_airports_issue).toBe('ports_security_issue');
    expect(linkedPermitLists.ports_security_issue).toBe('security_airports_issue');
  });
  it('prints linked three-month employees once without selecting ordinary employees', () => {
    const lists = [
      { key: 'security_airports_issue_3months', label: 'sector', employeeIds: ['employee'] },
      { key: 'ports_security_issue_3months', label: 'ports', employeeIds: ['employee'] },
      { key: 'security_airports_issue', label: 'ordinary', employeeIds: ['ordinary'] },
    ];
    expect(permitPrintEmployeeIds(lists, 'all')).toEqual(['employee', 'ordinary']);
    expect(permitPrintEmployeeIds(lists, 'security_airports_issue_3months')).toEqual(['employee']);
  });
});
