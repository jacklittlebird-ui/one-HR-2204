import { describe, expect, it } from 'vitest';
import { bonusTransferOf, bonusTransferSheet, fetchCompleteBonusRecords, type TransferEmployee } from '@/lib/bonusTransfers';
const employee: TransferEmployee = { id: 'one', employee_code: 'emp0015', salary_bank: 'nbe', nbe_account_active: true, credit_account_active: false, nbe_account_number: null, bank_account_number: 'old-credit', bank_id_number: 'card' };
describe('bonus transfer salary-compatible groups', () => {
  it('all export includes all four transfer methods and their matching accounts', () => {
    const rows = [employee, { ...employee, nbe_account_number: '123' }, { ...employee, salary_bank: 'credit_agricole', credit_account_active: true }, { ...employee, salary_bank: 'cash' }].map((e, i) => ({ employee: e, code: e.employee_code, name: 'موظف', amount: (i + 1) * 25 }));
    expect(bonusTransferSheet('all', rows, true).slice(1)).toEqual([
      ['emp0015', 'موظف', 'البنك الأهلي كارت مرتبات', 25, '', 'card'],
      ['emp0015', 'موظف', 'البنك الأهلي تحويل لرقم حساب', 50, '123', 'card'],
      ['emp0015', 'موظف', 'كريدي أجريكول', 75, 'old-credit', 'card'],
      ['emp0015', 'موظف', 'نقدي', 100, '', ''],
    ]);
  });
  it('reads all rows even when the server returns shorter pages', async () => {
    const rows = Array.from({ length: 1100 }, (_, i) => i);
    expect(await fetchCompleteBonusRecords(async from => ({ data: rows.slice(from, from + 200), error: null }))).toEqual(rows);
  });
  it('rejects a failed page rather than exporting partial totals', async () => {
    await expect(fetchCompleteBonusRecords(async from => from === 0 ? { data: [1], error: null } : { data: null, error: new Error('failed') })).rejects.toThrow('failed');
  });
  it('active NBE without an account goes to payroll cards', () => expect(bonusTransferOf(employee)).toBe('nbe_card'));
  it('active NBE with an account goes to account transfers', () => expect(bonusTransferOf({ ...employee, nbe_account_number: ' 123 ' })).toBe('nbe_account'));
  it('blank and placeholder accounts remain cards', () => {
    expect(bonusTransferOf({ ...employee, nbe_account_number: ' ' })).toBe('nbe_card');
    expect(bonusTransferOf({ ...employee, nbe_account_number: '-' })).toBe('nbe_card');
  });
  it('disabled accounts fall back to cash', () => {
    expect(bonusTransferOf({ ...employee, nbe_account_active: false })).toBe('cash');
    expect(bonusTransferOf({ ...employee, salary_bank: 'credit_agricole' })).toBe('cash');
  });
  it('enabled Credit Agricole follows salary bank choice', () => expect(bonusTransferOf({ ...employee, salary_bank: 'credit_agricole', credit_account_active: true })).toBe('credit_agricole'));
  it('card export preserves amount and code without emp prefix', () => expect(bonusTransferSheet('nbe_card', [{ employee, code: 'emp0015', name: 'موظف', amount: 123.25 }], true)[1]).toEqual([null, null, null, 123.25, '0015']));
  it('account export uses the NBE account rather than the old credit account', () => expect(bonusTransferSheet('nbe_account', [{ employee: { ...employee, nbe_account_number: '123' }, code: 'emp0015', name: 'موظف', amount: 50 }], true)[1]).toEqual([null, '123', 'موظف', 50]));
  it('totals partition every matched row exactly once', () => {
    const rows = [employee, { ...employee, nbe_account_number: '123' }, { ...employee, salary_bank: 'credit_agricole', credit_account_active: true }, { ...employee, salary_bank: 'cash' }].map((e, i) => ({ employee: e, code: e.employee_code, name: 'موظف', amount: (i + 1) * 25 }));
    const sheet = bonusTransferSheet('totals', rows, true);
    expect(sheet.slice(1, 5).map(r => r.slice(1))).toEqual([[1, 25], [1, 50], [1, 75], [1, 100]]);
    expect(sheet[5]).toEqual(['الإجمالي', 4, 250]);
  });
});