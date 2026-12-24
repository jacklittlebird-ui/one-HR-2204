import { stripEmpPrefix, transferBankOf } from '@/lib/salaryBank';

export const BONUS_TRANSFER_KEYS = ['nbe_card', 'nbe_account', 'credit_agricole', 'cash'] as const;
export type BonusTransferKey = typeof BONUS_TRANSFER_KEYS[number];
export type BonusTransferTab = BonusTransferKey | 'totals' | 'all';
export interface TransferEmployee {
  id: string;
  employee_code: string;
  salary_bank: string | null;
  nbe_account_active: boolean | null;
  credit_account_active: boolean | null;
  nbe_account_number: string | null;
  bank_account_number: string | null;
  bank_id_number: string | null;
}
export const bonusTransferLabels = (ar: boolean): Record<BonusTransferTab, string> => ({
  all: ar ? 'الجميع' : 'All',
  nbe_card: ar ? 'البنك الأهلي كارت مرتبات' : 'NBE Payroll Card',
  nbe_account: ar ? 'البنك الأهلي تحويل لرقم حساب' : 'NBE Account Transfer',
  credit_agricole: ar ? 'كريدي أجريكول' : 'Crédit Agricole',
  cash: ar ? 'نقدي' : 'Cash',
  totals: ar ? 'الإجماليات' : 'Totals',
});
export function bonusTransferOf(employee: TransferEmployee): BonusTransferKey {
  const bank = transferBankOf({ salaryBank: employee.salary_bank || 'credit_agricole',
    nbeAccountActive: employee.nbe_account_active === true,
    creditAccountActive: employee.credit_account_active ?? true });
  if (bank !== 'nbe') return bank;
  const account = employee.nbe_account_number?.trim();
  return account && account !== '-' ? 'nbe_account' : 'nbe_card';
}
export interface BonusTransferRow {
  code: string;
  name: string;
  amount: number;
  employee?: TransferEmployee;
}
/** Read to an empty page; shorter pages may reflect a lower server response cap. */
export async function fetchCompleteBonusRecords<T>(fetchPage: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>): Promise<T[]> {
  const rows: T[] = [];
  for (let offset = 0; ; ) {
    const { data, error } = await fetchPage(offset, offset + 499);
    if (error) throw error;
    if (!data?.length) return rows;
    rows.push(...data);
    offset += data.length;
  }
}
export function bonusTransferSheet(tab: BonusTransferTab, rows: BonusTransferRow[], ar: boolean): (string | number | null)[][] {
  const labels = bonusTransferLabels(ar);
  if (tab === 'all') return [
    [ar ? 'كود الموظف' : 'Employee ID', ar ? 'اسم الموظف' : 'Employee Name', ar ? 'طريقة التحويل' : 'Transfer Method', ar ? 'المبلغ' : 'Amount', ar ? 'رقم الحساب البنكي' : 'Account Number', ar ? 'رقم الـ ID البنكي' : 'Bank ID'],
    ...rows.map(r => {
      const key = r.employee ? bonusTransferOf(r.employee) : undefined;
      const account = key === 'nbe_account' ? r.employee?.nbe_account_number?.trim() || '' : key === 'credit_agricole' ? r.employee?.bank_account_number || '' : '';
      return [r.code, r.name, key ? labels[key] : '', Number(r.amount), account, key && key !== 'cash' ? r.employee?.bank_id_number || '' : ''];
    }),
  ];
  if (tab === 'totals') return [
    [ar ? 'البنك' : 'Bank', ar ? 'عدد الموظفين' : 'Employees', ar ? 'الإجمالي' : 'Total'],
    ...BONUS_TRANSFER_KEYS.map(key => {
      const group = rows.filter(r => r.employee && bonusTransferOf(r.employee) === key);
      return [labels[key], group.length, group.reduce((sum, r) => sum + Number(r.amount), 0)];
    }),
    [ar ? 'الإجمالي' : 'Total', rows.length, rows.reduce((sum, r) => sum + Number(r.amount), 0)],
  ];
  if (tab === 'nbe_card') return [[null, null, null, 'المبلغ', 'رقم الموظف'],
    ...rows.map(r => [null, null, null, Number(r.amount), stripEmpPrefix(r.code)])];
  if (tab === 'nbe_account') return [[null, 'رقم حساب البنك الأهلي', 'اسم الموظف', 'المبلغ'],
    ...rows.map(r => [null, r.employee?.nbe_account_number?.trim() || '', r.name, Number(r.amount)])];
  return [[ar ? 'كود الموظف' : 'Employee ID', ar ? 'اسم الموظف' : 'Employee Name', ar ? 'المبلغ' : 'Amount', ar ? 'رقم الحساب البنكي' : 'Account Number', ar ? 'رقم الـ ID البنكي' : 'Bank ID'],
    ...rows.map(r => [r.code, r.name, Number(r.amount), tab === 'cash' ? '' : r.employee?.bank_account_number || '', tab === 'cash' ? '' : r.employee?.bank_id_number || ''])];
}