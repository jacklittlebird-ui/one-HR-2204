import * as XLSX from 'xlsx';
import { useLanguage } from '@/contexts/LanguageContext';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { writeXlsxRtl } from '@/lib/xlsxRtl';
import { BONUS_TRANSFER_KEYS, bonusTransferLabels, bonusTransferOf, bonusTransferSheet, type BonusTransferRow, type BonusTransferTab } from '@/lib/bonusTransfers';
import { useReportExport } from '@/hooks/useReportExport';

interface Props {
  transfer: { tab: BonusTransferTab; setTab: (tab: BonusTransferTab) => void; entries: BonusTransferRow[]; selected: BonusTransferRow[]; ready: boolean; loading: boolean; error: boolean; missing: number };
  fileName: string;
  includeAll?: boolean;
}
export const exportBonusTransfer = async (tab: BonusTransferTab, rows: BonusTransferRow[], ar: boolean, filename: string) => {
  if (!rows.length) return;
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(bonusTransferSheet(tab, rows, ar)), tab === 'totals' ? 'Totals' : 'Sheet1');
  await writeXlsxRtl(wb, `${filename}_${tab}.xlsx`);
};
export function BonusTransferPanel({ transfer: t, fileName, includeAll = false }: Props) {
  const { language, isRTL } = useLanguage();
  const ar = language === 'ar';
  const labels = bonusTransferLabels(ar);
  const { reportRef, handlePrint, exportBilingualPDF } = useReportExport();
  const totals = BONUS_TRANSFER_KEYS.map(key => {
    const rows = t.entries.filter(e => e.employee && bonusTransferOf(e.employee) === key);
    return { bank: labels[key], count: rows.length, amount: rows.reduce((sum, r) => sum + r.amount, 0) };
  });
  totals.push({ bank: ar ? 'الإجمالي' : 'Total', count: t.entries.length, amount: t.entries.reduce((sum, r) => sum + r.amount, 0) });
  return <div className="space-y-3" dir={isRTL ? 'rtl' : 'ltr'}>
    <Tabs value={t.tab} onValueChange={v => t.setTab(v as BonusTransferTab)}>
      <TabsList className="h-auto flex flex-wrap justify-start gap-1">
        {includeAll && <TabsTrigger value="all" className="whitespace-pre-wrap text-start">{labels.all}</TabsTrigger>}
        {[...BONUS_TRANSFER_KEYS, 'totals' as const].map(key => <TabsTrigger key={key} value={key} className="whitespace-pre-wrap text-start">{labels[key]}</TabsTrigger>)}
      </TabsList>
    </Tabs>
    {t.loading && <p role="status">{ar ? 'جارٍ تحميل بيانات التحويل...' : 'Loading transfer details...'}</p>}
    {(t.error || t.missing > 0) && <p role="alert" className="text-destructive">{t.error ? (ar ? 'تعذر تحميل بيانات التحويل. أعد فتح الصفحة.' : 'Transfer details could not be loaded. Reopen this page.') : (ar ? `تعذر مطابقة بيانات التحويل لـ${t.missing} سجل؛ التصدير متوقف لتجنب كشف ناقص.` : `${t.missing} records have no matching transfer details; export is blocked to avoid an incomplete file.`)}</p>}
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" size="sm" disabled={!t.ready || !t.selected.length} onClick={() => void exportBonusTransfer(t.tab, t.selected, ar, fileName)}>{ar ? 'تصدير تحويل Excel' : 'Export Transfer Excel'}</Button>
      {t.tab === 'totals' && <>
        <Button variant="outline" size="sm" disabled={!t.ready || !t.entries.length} onClick={() => handlePrint(labels.totals)}>{ar ? 'طباعة الإجماليات' : 'Print Totals'}</Button>
        <Button variant="outline" size="sm" disabled={!t.ready || !t.entries.length} onClick={() => exportBilingualPDF({ titleAr: 'إجماليات التحويل', titleEn: 'Transfer Totals', fileName: `${fileName}_totals`, data: totals, columns: [
          { headerAr: 'البنك', headerEn: 'Bank', key: 'bank' }, { headerAr: 'عدد الموظفين', headerEn: 'Employees', key: 'count' }, { headerAr: 'الإجمالي', headerEn: 'Total', key: 'amount' },
        ] })}>{ar ? 'معاينة PDF للإجماليات' : 'Preview Totals PDF'}</Button>
      </>}
    </div>
    {t.tab === 'totals' && t.ready && <div ref={reportRef} className="overflow-x-auto border rounded-lg"><Table>
      <TableHeader><TableRow><TableHead>{ar ? 'البنك' : 'Bank'}</TableHead><TableHead>{ar ? 'عدد الموظفين' : 'Employees'}</TableHead><TableHead>{ar ? 'الإجمالي' : 'Total'}</TableHead></TableRow></TableHeader>
      <TableBody>{totals.map(r => <TableRow key={r.bank}><TableCell>{r.bank}</TableCell><TableCell>{r.count}</TableCell><TableCell>{r.amount.toLocaleString()}</TableCell></TableRow>)}</TableBody>
    </Table></div>}
  </div>;
}