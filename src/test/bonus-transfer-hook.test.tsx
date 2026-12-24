import { describe, expect, it, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { useBonusTransfers } from '@/hooks/useBonusTransfers';
const mocks = vi.hoisted(() => ({ data: [] as any[] }));
vi.mock('@tanstack/react-query', () => ({ useQuery: () => ({ data: mocks.data, isSuccess: true, isLoading: false, isError: false }) }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: { id: 'user', role: 'admin' }, isAuthenticated: true }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));
const wrapper = ({ children }: { children: React.ReactNode }) => <MemoryRouter>{children}</MemoryRouter>;
beforeEach(() => { mocks.data = [{ id: 'uuid', employee_code: 'emp0015', salary_bank: 'nbe', nbe_account_active: true, credit_account_active: false, nbe_account_number: null, bank_account_number: 'old-credit', bank_id_number: 'card' }]; });
describe('bonus transfer read-only mapping', () => {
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