import { describe, expect, it, vi, beforeEach } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { useBonusTransfers } from '@/hooks/useBonusTransfers';
const mocks = vi.hoisted(() => ({ data: [] as any[] }));
vi.mock('@tanstack/react-query', () => ({ useQuery: () => ({ data: mocks.data, isSuccess: true, isLoading: false, isError: false }) }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: { id: 'user', role: 'admin' }, isAuthenticated: true }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));
const wrapper = ({ children }: { children: React.ReactNode }) => <MemoryRouter>{children}</MemoryRouter>;
beforeEach(() => { mocks.data = [{ id: 'uuid', employee_code: 'emp0015', salary_bank: 'nbe', nbe_account_active: true, credit_account_active: false, nbe_account_number: null, bank_account_number: 'old-credit', bank_id_number: 'card' }]; });
describe('bonus transfer read-only mapping', () => {
  it('all shows every transfer method without changing amounts and preserves bank filtering', () => {
    const base = mocks.data[0];
    mocks.data = [base, { ...base, id: 'account', nbe_account_number: '123' }, { ...base, id: 'credit', salary_bank: 'credit_agricole', credit_account_active: true }, { ...base, id: 'cash', salary_bank: 'cash' }];
    const rows: { employee_id: string; amount: number; bank_account_number?: string }[] = mocks.data.map((employee, i) => ({ employee_id: employee.id, amount: (i + 1) * 25 }));
    const { result } = renderHook(() => useBonusTransfers(rows, 'performance', true), { wrapper });
    act(() => result.current.setTab('all'));
    expect(result.current.tab).toBe('all');
    expect(result.current.records.map(r => r.amount)).toEqual([25, 50, 75, 100]);
    expect(result.current.records.map(r => r.bank_account_number)).toEqual(['', '123', 'old-credit', '']);
    expect(result.current.selected).toHaveLength(4);
    act(() => result.current.setTab('nbe_card'));
    expect(result.current.records.map(r => r.amount)).toEqual([25]);
    expect(rows).toEqual(mocks.data.map((employee, i) => ({ employee_id: employee.id, amount: (i + 1) * 25 })));
  });
  it('keeps original amounts and bank snapshots unchanged', () => {
    const original = { employee_id: 'uuid', employee_code: 'emp0015', amount: 123.25, bank_account_number: 'saved-credit' };
    const { result } = renderHook(() => useBonusTransfers([original], 'test'), { wrapper });
    expect(result.current.records[0].amount).toBe(123.25);
    expect(result.current.records[0].bank_account_number).toBe('');
    expect(original.bank_account_number).toBe('saved-credit');
  });
  it('never matches a different UUID just because its code is the same', () => {
    const { result } = renderHook(() => useBonusTransfers([{ employee_id: 'wrong-uuid', employee_code: 'emp0015', amount: 100 }], 'test'), { wrapper });
    expect(result.current.missing).toBe(1);
    expect(result.current.ready).toBe(false);
    expect(result.current.records).toEqual([]);
  });
  it('matches unlinked upload rows by code without editing their payload', () => {
    const original = { employeeCode: 'EMP0015', employeeName: 'موظف', amount: 100 };
    const { result } = renderHook(() => useBonusTransfers([original], 'test'), { wrapper });
    expect(result.current.ready).toBe(true);
    expect(result.current.selected[0].employee?.id).toBe('uuid');
    expect(original).toEqual({ employeeCode: 'EMP0015', employeeName: 'موظف', amount: 100 });
  });
});