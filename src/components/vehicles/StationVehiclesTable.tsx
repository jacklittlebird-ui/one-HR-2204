import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { FileSpreadsheet, FileDown, Printer } from 'lucide-react';
import { toast } from 'sonner';
import { useSearchParams } from 'react-router-dom';
import { useLanguage } from '@/contexts/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { StationCombobox, type StationOption } from './StationCombobox';
import { formatDate } from '@/lib/utils';

// Keep reading even when the Data API returns fewer rows than requested.
async function readPages<T>(read: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>) {
  const rows: T[] = [];
  for (;;) {
    const { data, error } = await read(rows.length, rows.length + 499);
    if (error) throw error;
    if (!data?.length) return rows;
    rows.push(...data);
  }
}

export const StationVehiclesTable = () => {
  const { language, isRTL } = useLanguage();
  const isAr = language === 'ar';
  const [exporting, setExporting] = useState(false);
  const [params, setParams] = useSearchParams();
  const search = params.get('vehicleSearch') || '';
  const stationId = params.get('vehicleStation') || null;
  const setFilter = (key: string, value: string | null) => setParams(previous => {
    const next = new URLSearchParams(previous);
    value ? next.set(key, value) : next.delete(key);
    return next;
  }, { replace: true });
  const stations = useQuery({
    queryKey: ['station-vehicles-table', 'stations'],
    queryFn: () => readPages<StationOption>((from, to) => supabase.from('stations')
      .select('id, name_ar, name_en, code').order('name_ar').order('id').range(from, to)),
  });
  const vehicles = useQuery({
    queryKey: ['station-vehicles-table', 'vehicles', stationId, search],
    queryFn: () => readPages((from, to) => {
      let query = supabase.from('vehicles').select('*').order('vehicle_code').order('id');
      if (stationId === 'unassigned') query = query.is('station_id', null);
      else if (stationId) query = query.eq('station_id', stationId);
      const text = search.replace(/[,().%_*\\"]/g, ' ').trim();
      if (text) query = query.or(['vehicle_code', 'brand', 'model', 'plate_number', 'insured_driver_name', 'vehicle_insurance_number', 'insurance_number']
        .map(field => `${field}.ilike.%${text}%`).join(','));
      return query.range(from, to);
    }),
  });
  const stationOptions = [...(stations.data || []), { id: 'unassigned', name_ar: 'غير مخصص', name_en: 'Unassigned' }];
  const stationName = (id: string | null) => {
    const station = stationOptions.find(s => s.id === (id || 'unassigned'));
    return station ? (isAr ? station.name_ar : station.name_en) : (isAr ? 'محطة غير متاحة' : 'Unavailable station');
  };
  const rows = [...(vehicles.data || [])].sort((a, b) => stationName(a.station_id).localeCompare(stationName(b.station_id), isAr ? 'ar' : 'en') || a.vehicle_code.localeCompare(b.vehicle_code));
  const columns = [
    ['station', 'المحطة', 'Station'], ['vehicle_code', 'كود السيارة', 'Vehicle code'],
    ['plate_number', 'رقم اللوحة', 'Plate number'], ['brand', 'الماركة', 'Brand'], ['model', 'الموديل', 'Model'],
    ['year', 'سنة الصنع', 'Year'], ['color', 'اللون', 'Color'], ['status', 'الحالة', 'Status'],
    ['insured_driver_name', 'السائق', 'Driver'], ['vehicle_insurance_number', 'الرقم التأميني للسيارة', 'Vehicle insurance number'],
    ['insurance_number', 'الرقم التأميني للسائق', 'Driver insurance number'],
    ['license_start_date', 'بداية رخصة السيارة', 'Vehicle license start'], ['license_end_date', 'نهاية رخصة السيارة', 'Vehicle license end'],
    ['curtains_license_start', 'بداية رخصة الإعلان', 'Advertising license start'], ['curtains_license_end', 'نهاية رخصة الإعلان', 'Advertising license end'],
    ['transport_license_start', 'بداية رخصة النقل البري', 'Transport license start'], ['transport_license_end', 'نهاية رخصة النقل البري', 'Transport license end'],
    ['engine_number', 'رقم المحرك', 'Engine number'], ['chassis_number', 'رقم الشاسيه', 'Chassis number'],
    ['engine_capacity_liters', 'سعة المحرك', 'Engine capacity'], ['cylinders_count', 'عدد الأسطوانات', 'Cylinders'],
    ['passengers_count', 'عدد الركاب', 'Passengers'], ['current_odometer', 'قراءة العداد', 'Odometer'],
    ['inspection_year', 'سنة الفحص', 'Inspection year'], ['notes', 'ملاحظات', 'Notes'],
  ];
  const value = (row: (typeof rows)[number], key: string) => {
    if (key === 'station') return stationName(row.station_id);
    if (key === 'status') return ({ active: isAr ? 'نشط' : 'Active', inactive: isAr ? 'غير نشط' : 'Inactive', maintenance: isAr ? 'صيانة' : 'Maintenance' })[row.status] || row.status;
    if (key.endsWith('_date') || key.endsWith('_start') || key.endsWith('_end')) return formatDate(row[key]);
    return String(row[key] ?? '—');
  };
  const failed = stations.isError || vehicles.isError;
  const loading = stations.isPending || vehicles.isPending;
  const title = isAr ? 'جدول سيارات المحطات' : 'Station vehicles table';
  const exportDisabled = failed || loading || !rows.length || exporting;
  const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const reportPages = () => rows.map((row, index) => `
    <section dir="${isRTL ? 'rtl' : 'ltr'}" style="background:white;color:#111827;font-family:'Baloo Bhaijaan 2',Tahoma,sans-serif;padding:24px;box-sizing:border-box;">
      <h1 style="font-size:22px;margin:0 0 8px">${escape(title)}</h1>
      <p style="font-size:13px;margin:0 0 12px">${escape(formatDate(new Date().toISOString()))} · ${index + 1} / ${rows.length}${search ? ` · ${escape(search)}` : ''}</p>
      <h2 style="font-size:18px;margin:0 0 14px">${escape(stationName(row.station_id))} — ${escape(row.vehicle_code)}</h2>
      <table style="width:100%;border-collapse:collapse;table-layout:fixed;font-size:14px;text-align:${isRTL ? 'right' : 'left'}"><tbody>
      ${columns.map(([key, ar, en]) => `<tr style="break-inside:avoid"><th style="width:36%;background:#f1f5f9;border:1px solid #cbd5e1;padding:5px 10px;vertical-align:top">${escape(isAr ? ar : en)}</th><td style="border:1px solid #cbd5e1;padding:5px 10px;white-space:pre-wrap;overflow-wrap:anywhere">${escape(value(row, key))}</td></tr>`).join('')}
      </tbody></table>
    </section>`);
  const exportExcel = async () => {
    setExporting(true);
    try {
      // Keep identifiers (including leading zeroes) as text in Excel.
      const XLSX = await import('xlsx');
      const sheet = XLSX.utils.aoa_to_sheet([
        [title],
        [isAr ? `عدد السيارات: ${rows.length}` : `Vehicles: ${rows.length}`],
        columns.map(([, ar, en]) => isAr ? ar : en),
        ...rows.map(row => columns.map(([key]) => value(row, key))),
      ]);
      sheet['!cols'] = columns.map(() => ({ wch: 25 }));
      const book = XLSX.utils.book_new();
      book.Workbook = { Views: [{ RTL: isRTL }] };
      XLSX.utils.book_append_sheet(book, sheet, isAr ? 'سيارات المحطات' : 'Station vehicles');
      XLSX.writeFile(book, `${title}.xlsx`);
    } catch { toast.error(isAr ? 'تعذر تصدير Excel. حاول مرة أخرى.' : 'Excel export failed. Please retry.'); }
    finally { setExporting(false); }
  };
  const exportPdf = async () => {
    setExporting(true);
    const stage = document.createElement('div');
    Object.assign(stage.style, { position: 'absolute', left: '-10000px', top: '0', width: '794px', background: '#fff' });
    document.body.appendChild(stage);
    try {
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import('html2canvas'), import('jspdf')]);
      await document.fonts.ready;
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
      const pages = reportPages();
      for (let i = 0; i < pages.length; i++) {
        stage.innerHTML = pages[i];
        const canvas = await html2canvas(stage.firstElementChild as HTMLElement, { scale: 2, backgroundColor: '#ffffff', logging: false, windowWidth: 1280 });
        if (i) pdf.addPage();
        const width = Math.min(190, 277 * canvas.width / canvas.height);
        pdf.addImage(canvas.toDataURL('image/jpeg', 0.95), 'JPEG', (210 - width) / 2, 10, width, width * canvas.height / canvas.width);
      }
      pdf.save(`${title}.pdf`);
    } catch { toast.error(isAr ? 'تعذر تصدير PDF. حاول مرة أخرى.' : 'PDF export failed. Please retry.'); }
    finally { stage.remove(); setExporting(false); }
  };
  const printReport = () => {
    const popup = window.open('', '_blank');
    if (!popup) { toast.error(isAr ? 'اسمح بفتح النوافذ للطباعة ثم حاول مرة أخرى.' : 'Allow popups to print, then retry.'); return; }
    popup.opener = null;
    popup.document.write(`<!doctype html><html dir="${isRTL ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><title>${escape(title)}</title><style>@page{size:A4 portrait;margin:10mm}body{margin:0}section{break-after:page}section:last-child{break-after:auto}tr{break-inside:avoid}*{print-color-adjust:exact;-webkit-print-color-adjust:exact}</style></head><body>${reportPages().join('')}</body></html>`);
    popup.document.close();
    void popup.document.fonts.ready.then(() => { popup.focus(); popup.print(); });
  };
  return (
    <Card dir={isRTL ? 'rtl' : 'ltr'}>
      <CardHeader>
        <CardTitle>{isAr ? 'جدول سيارات المحطات' : 'Station vehicles table'}</CardTitle>
        <div className="flex flex-wrap gap-3 pt-3">
          <Input className="w-full sm:w-80" aria-label={isAr ? 'بحث في تفاصيل السيارات' : 'Search vehicle details'} placeholder={isAr ? 'بحث بالكود أو اللوحة أو السيارة أو السائق...' : 'Search code, plate, vehicle or driver...'} value={search} onChange={e => setFilter('vehicleSearch', e.target.value)} />
          <StationCombobox stations={stationOptions} value={stationId} onChange={id => setFilter('vehicleStation', id)} isAr={isAr} allowAll className="w-full sm:w-64" />
          <Button variant="outline" disabled={exportDisabled} onClick={exportExcel}><FileSpreadsheet className="h-4 w-4" />{isAr ? 'تصدير Excel' : 'Export Excel'}</Button>
          <Button variant="outline" disabled={exportDisabled} onClick={exportPdf}><FileDown className="h-4 w-4" />{isAr ? 'تصدير PDF' : 'Export PDF'}</Button>
          <Button variant="outline" disabled={exportDisabled} onClick={printReport}><Printer className="h-4 w-4" />{isAr ? 'طباعة' : 'Print'}</Button>
        </div>
        {exporting && <p role="status">{isAr ? 'جاري تجهيز الملف...' : 'Preparing file...'}</p>}
      </CardHeader>
      <CardContent>
        {failed ? <div role="alert" className="space-y-2 text-destructive"><p>{isAr ? 'تعذر تحميل جدول السيارات. حاول مرة أخرى.' : 'Could not load vehicles. Please retry.'}</p><Button variant="outline" onClick={() => { stations.refetch(); vehicles.refetch(); }}>{isAr ? 'إعادة المحاولة' : 'Retry'}</Button></div>
          : loading ? <p role="status">{isAr ? 'جاري تحميل السيارات...' : 'Loading vehicles...'}</p>
          : <>
            <p className="mb-3 text-sm text-muted-foreground" role="status">{isAr ? `عدد السيارات المعروضة: ${rows.length}` : `Vehicles shown: ${rows.length}`}</p>
            {!rows.length ? <p className="py-8 text-center text-muted-foreground">{isAr ? 'لا توجد سيارات مطابقة للبحث والفلاتر' : 'No vehicles match these filters'}</p> : <>
              <div className="hidden md:block overflow-x-auto rounded-md border">
                <Table aria-label={isAr ? 'تفاصيل سيارات المحطات' : 'Station vehicle details'}>
                  <TableHeader><TableRow>{columns.map(([key, ar, en]) => <TableHead key={key} className="min-w-36 whitespace-nowrap text-start">{isAr ? ar : en}</TableHead>)}</TableRow></TableHeader>
                  <TableBody>{rows.map(row => <TableRow key={row.id}>{columns.map(([key]) => <TableCell key={key} className="whitespace-pre-wrap break-words align-top max-w-64">{value(row, key)}</TableCell>)}</TableRow>)}</TableBody>
                </Table>
              </div>
              <div className="md:hidden space-y-3">{rows.map(row => <Card key={row.id}><CardContent className="p-4"><h3 className="font-semibold mb-3">{row.vehicle_code} — {row.plate_number}</h3><dl className="grid grid-cols-2 gap-2 text-sm">{columns.map(([key, ar, en]) => <div key={key} className="min-w-0"><dt className="text-muted-foreground">{isAr ? ar : en}</dt><dd className="whitespace-pre-wrap break-words">{value(row, key)}</dd></div>)}</dl></CardContent></Card>)}</div>
            </>}
          </>}
      </CardContent>
    </Card>
  );
};