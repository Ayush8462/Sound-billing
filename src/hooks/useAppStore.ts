import { useState, useEffect, useCallback } from 'react';
import type {
  AppData,
  BusinessProfile,
  CustomerBill,
  EquipmentItem,
  ExpenseEntry,
  LabourEntry,
} from '../types';
import { DEFAULT_APP_DATA } from '../data/defaultData';
import { uid } from '../utils/format';

const STORAGE_KEY = 'soundledger_pro_v1';

function loadInitialData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_APP_DATA;
    const parsed = JSON.parse(raw) as Partial<AppData>;
    return {
      profile: { ...DEFAULT_APP_DATA.profile, ...(parsed.profile || {}) },
      equipment: Array.isArray(parsed.equipment) ? parsed.equipment : DEFAULT_APP_DATA.equipment,
      bills: Array.isArray(parsed.bills) ? parsed.bills : DEFAULT_APP_DATA.bills,
      labour: Array.isArray(parsed.labour) ? parsed.labour : DEFAULT_APP_DATA.labour,
      expenses: Array.isArray(parsed.expenses) ? parsed.expenses : DEFAULT_APP_DATA.expenses,
    };
  } catch {
    return DEFAULT_APP_DATA;
  }
}

export function useAppStore() {
  const [data, setData] = useState<AppData>(loadInitialData);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // ignore storage quota errors
    }
  }, [data]);

  const updateProfile = useCallback((patch: Partial<BusinessProfile>) => {
    setData((prev) => ({
      ...prev,
      profile: { ...prev.profile, ...patch },
    }));
  }, []);

  const saveBill = useCallback((bill: CustomerBill) => {
    setData((prev) => {
      const exists = prev.bills.some((b) => b.id === bill.id);
      const now = new Date().toISOString().slice(0, 10);
      const updatedBill = { ...bill, updatedAt: now };

      const bills = exists
        ? prev.bills.map((b) => (b.id === bill.id ? updatedBill : b))
        : [updatedBill, ...prev.bills];

      // Auto-increment invoice number if this is a newly saved bill matching current nextInvoiceNumber
      const expectedNum = `${prev.profile.invoicePrefix}${prev.profile.nextInvoiceNumber}`;
      const nextInvoiceNumber =
        !exists && bill.invoiceNumber === expectedNum
          ? prev.profile.nextInvoiceNumber + 1
          : prev.profile.nextInvoiceNumber;

      return {
        ...prev,
        bills,
        profile: { ...prev.profile, nextInvoiceNumber },
      };
    });
  }, []);

  const deleteBill = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      bills: prev.bills.filter((b) => b.id !== id),
    }));
  }, []);

  const saveEquipment = useCallback((item: EquipmentItem) => {
    setData((prev) => {
      const exists = prev.equipment.some((e) => e.id === item.id);
      return {
        ...prev,
        equipment: exists
          ? prev.equipment.map((e) => (e.id === item.id ? item : e))
          : [...prev.equipment, item],
      };
    });
  }, []);

  const deleteEquipment = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      equipment: prev.equipment.filter((e) => e.id !== id),
    }));
  }, []);

  const saveLabour = useCallback((entry: LabourEntry) => {
    setData((prev) => {
      const exists = prev.labour.some((l) => l.id === entry.id);
      return {
        ...prev,
        labour: exists
          ? prev.labour.map((l) => (l.id === entry.id ? entry : l))
          : [entry, ...prev.labour],
      };
    });
  }, []);

  const deleteLabour = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      labour: prev.labour.filter((l) => l.id !== id),
    }));
  }, []);

  const saveExpense = useCallback((entry: ExpenseEntry) => {
    setData((prev) => {
      const exists = prev.expenses.some((e) => e.id === entry.id);
      return {
        ...prev,
        expenses: exists
          ? prev.expenses.map((e) => (e.id === entry.id ? entry : e))
          : [entry, ...prev.expenses],
      };
    });
  }, []);

  const deleteExpense = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((e) => e.id !== id),
    }));
  }, []);

  const resetToDemo = useCallback(() => {
    setData(DEFAULT_APP_DATA);
  }, []);

  const clearAllTransactions = useCallback(() => {
    setData((prev) => ({
      ...prev,
      bills: [],
      labour: [],
      expenses: [],
      profile: { ...prev.profile, nextInvoiceNumber: 101 },
    }));
  }, []);

  const importData = useCallback((imported: AppData) => {
    setData({
      profile: { ...DEFAULT_APP_DATA.profile, ...(imported.profile || {}) },
      equipment: Array.isArray(imported.equipment) ? imported.equipment : [],
      bills: Array.isArray(imported.bills) ? imported.bills : [],
      labour: Array.isArray(imported.labour) ? imported.labour : [],
      expenses: Array.isArray(imported.expenses) ? imported.expenses : [],
    });
  }, []);

  const createBlankBill = useCallback((): CustomerBill => {
    const today = new Date().toISOString().slice(0, 10);
    return {
      id: uid('bill'),
      invoiceNumber: `${data.profile.invoicePrefix}${data.profile.nextInvoiceNumber}`,
      createdAt: today,
      updatedAt: today,
      status: 'Unpaid',
      customerName: '',
      customerPhone: '',
      customerEmail: '',
      eventName: '',
      eventType: 'Wedding / Sangeet',
      eventVenue: '',
      eventDate: today,
      returnDate: today,
      items: [
        {
          id: uid('li'),
          name: 'JBL Dual 15" Top Speaker Pair',
          category: 'Speakers & Bass',
          qty: 1,
          days: 1,
          rate: 4500,
          unit: 'Pair',
        },
      ],
      discountType: 'flat',
      discountValue: 0,
      taxPercent: 0,
      transportCharge: 0,
      advancePaid: 0,
      paymentMode: 'Cash',
      notes: 'Thank you for your business!',
      internalNotes: '',
    };
  }, [data.profile.invoicePrefix, data.profile.nextInvoiceNumber]);

  return {
    data,
    updateProfile,
    saveBill,
    deleteBill,
    saveEquipment,
    deleteEquipment,
    saveLabour,
    deleteLabour,
    saveExpense,
    deleteExpense,
    resetToDemo,
    clearAllTransactions,
    importData,
    createBlankBill,
  };
}
