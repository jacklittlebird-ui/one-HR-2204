import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { BONUS_TRANSFER_KEYS, bonusTransferOf, fetchCompleteBonusRecords, type BonusTransferTab, type TransferEmployee } from '@/lib/bonusTransfers';

interface TransferRecord {
  employee_id?: string | null;
  employeeId?: string | null;
  employee_code?: string;
  employeeCode?: string;
  employee_name?: string | null;
  employeeName?: string;
  amount: number;
}
export function useBonusTransfers<T extends TransferRecord>(records: T[], scope: string, includeAll = false) {
  const { user, isAuthenticated } = useAuth();
  const [params, setParams] = useSearchParams();
  const value = params.get(`${scope}_transfer`);
  const tab: BonusTransferTab = value === 'totals' || (includeAll && value === 'all') || BONUS_TRANSFER_KEYS.includes(value as any) ? value as BonusTransferTab : 'nbe_card';
  const setTab = (next: BonusTransferTab) => setParams(previous => {
    const updated = new URLSearchParams(previous);
    updated.set(`${scope}_transfer`, next);
    return updated;
  }, { replace: true });
  const bankData = useQuery({
    queryKey: ['bonus-transfer-employees', user?.id, user?.role],
    enabled: isAuthenticated,
    queryFn: () => fetchCompleteBonusRecords<TransferEmployee>((from, to) => supabase.from('employees')
          .select('id, employee_code, salary_bank, nbe_account_active, credit_account_active, nbe_account_number, bank_account_number, bank_id_number')
          .order('id').range(from, to)),
  });
  const entries = useMemo(() => {
    const ids = new Map((bankData.data ?? []).map(e => [e.id, e]));
    const codes = new Map((bankData.data ?? []).map(e => [e.employee_code.toLowerCase(), e]));
    return records.map(record => {
      const id = record.employee_id || record.employeeId;
      const code = record.employee_code || record.employeeCode || '';
      // UUID is authoritative; code fallback is only for unlinked upload rows.
      const employee = id ? ids.get(id) : codes.get(code.toLowerCase());
      return { record, employee, code, name: record.employee_name || record.employeeName || '', amount: Number(record.amount) };
    });
  }, [records, bankData.data]);
  const selected = tab === 'totals' || tab === 'all' ? entries : entries.filter(e => e.employee && bonusTransferOf(e.employee) === tab);
  // Presentation only: never replace the underlying rows used by save handlers.
  const displayedRecords = selected.map(e => {
    if (!e.employee) return e.record;
    const key = bonusTransferOf(e.employee);
    const account = key === 'nbe_account' ? e.employee.nbe_account_number?.trim() || '' : key === 'credit_agricole' ? e.employee.bank_account_number || '' : '';
    const bankId = key === 'cash' ? '' : e.employee.bank_id_number || '';
    return { ...e.record, bank_account_number: account, bankAccountNumber: account,
      bank_id_number: bankId, bankIdNumber: bankId,
      bank_name: key.startsWith('nbe') ? 'البنك الأهلي' : key === 'credit_agricole' ? 'كريدي أجريكول' : 'نقدي' };
  });
  return { tab, setTab, entries, selected, records: displayedRecords,
    ready: bankData.isSuccess && entries.every(e => !!e.employee),
    loading: bankData.isLoading, error: bankData.isError,
    missing: bankData.isSuccess ? entries.filter(e => !e.employee).length : 0 };
}