import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { JobInfoTab } from '@/components/employees/tabs/JobInfoTab';
import { Employee } from '@/types/employee';

vi.mock('@/contexts/LanguageContext', () => ({
  useLanguage: () => ({ t: (key: string) => key, isRTL: true }),
}));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from: () => ({ select: () => ({ eq: () => {
    const result = Promise.resolve({ data: [] });
    return Object.assign(result, { order: () => result });
  } }) }) },
}));

const employee = {
  id: 'employee-one', employeeId: 'emp1916', nameAr: 'محمد', nameEn: 'Mohamed',
  department: '', jobTitle: '', phone: '', status: 'suspended',
} as Employee;
afterEach(cleanup);

describe('Job information loading', () => {
  it('shows closure and original documents when full data arrives after mounting', async () => {
    const onUpdate = vi.fn();
    const { rerender } = render(<JobInfoTab employee={employee} onUpdate={onUpdate} readOnly />);
    await act(async () => {});
    expect(screen.getByLabelText('تم اغلاق التأمين الإجتماعي')).not.toBeChecked();
    rerender(<JobInfoTab employee={{ ...employee, socialInsuranceClosed: true,
      socialInsuranceClosedDate: '2026-08-31', documentsOriginalsReceived: true }} onUpdate={onUpdate} readOnly />);
    expect(screen.getByLabelText('تم اغلاق التأمين الإجتماعي')).toBeChecked();
    expect(screen.getByLabelText('تاريخ اغلاق التأمينات')).toHaveValue('2026-08-31');
    expect(screen.getByLabelText('تم استلام أصول مستنداته')).toBeChecked();
    expect(onUpdate).not.toHaveBeenCalled();
    await act(async () => {});
  });

  it('preserves a user edit while refreshing untouched fields', async () => {
    const onUpdate = vi.fn();
    const { rerender } = render(<JobInfoTab employee={employee} onUpdate={onUpdate} />);
    await act(async () => { fireEvent.click(screen.getByLabelText('تم استلام أصول مستنداته')); });
    rerender(<JobInfoTab employee={{ ...employee, documentsOriginalsReceived: false,
      socialInsuranceClosed: true, socialInsuranceClosedDate: '2026-08-31' }} onUpdate={onUpdate} />);
    expect(screen.getByLabelText('تم استلام أصول مستنداته')).toBeChecked();
    expect(screen.getByLabelText('تم اغلاق التأمين الإجتماعي')).toBeChecked();
    expect(screen.getByLabelText('تاريخ اغلاق التأمينات')).toHaveValue('2026-08-31');
    expect(onUpdate).toHaveBeenCalledExactlyOnceWith({ documentsOriginalsReceived: true });
    await act(async () => {});
  });

  it('does not carry edits to a different employee', async () => {
    const { rerender } = render(<JobInfoTab employee={employee} />);
    await act(async () => { fireEvent.click(screen.getByLabelText('تم اغلاق التأمين الإجتماعي')); });
    expect(screen.getByLabelText('تم اغلاق التأمين الإجتماعي')).toBeChecked();
    rerender(<JobInfoTab employee={{ ...employee, id: 'employee-two', socialInsuranceClosed: false }} />);
    expect(screen.getByLabelText('تم اغلاق التأمين الإجتماعي')).not.toBeChecked();
    await act(async () => {});
  });
});