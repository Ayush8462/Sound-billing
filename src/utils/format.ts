import type { BusinessProfile, CustomerBill } from '../types';

export function formatCurrency(amount: number, symbol = '₹'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const formatted = Math.abs(safe).toLocaleString('en-IN', {
    minimumFractionDigits: safe % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return safe < 0 ? `-${symbol}${formatted}` : `${symbol}${formatted}`;
}

export function formatDate(dateStr: string): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export interface BillTotals {
  itemsSubtotal: number;
  discountAmount: number;
  taxableAmount: number;
  taxAmount: number;
  transportCharge: number;
  grandTotal: number;
  advancePaid: number;
  balanceDue: number;
}

export function calculateBillTotals(bill: CustomerBill): BillTotals {
  const itemsSubtotal = bill.items.reduce(
    (sum, item) => sum + (Number(item.qty) || 0) * (Number(item.days) || 1) * (Number(item.rate) || 0),
    0
  );

  const rawDiscount =
    bill.discountType === 'percent'
      ? (itemsSubtotal * (Number(bill.discountValue) || 0)) / 100
      : Number(bill.discountValue) || 0;

  const discountAmount = Math.min(Math.max(0, rawDiscount), itemsSubtotal);
  const transportCharge = Math.max(0, Number(bill.transportCharge) || 0);
  const taxableAmount = Math.max(0, itemsSubtotal - discountAmount + transportCharge);
  const taxAmount = (taxableAmount * Math.max(0, Number(bill.taxPercent) || 0)) / 100;
  const grandTotal = Math.round((taxableAmount + taxAmount) * 100) / 100;
  const advancePaid = Math.max(0, Number(bill.advancePaid) || 0);
  const balanceDue = Math.max(0, Math.round((grandTotal - advancePaid) * 100) / 100);

  return {
    itemsSubtotal,
    discountAmount,
    taxableAmount,
    taxAmount,
    transportCharge,
    grandTotal,
    advancePaid,
    balanceDue,
  };
}

export function generateWhatsAppSummary(bill: CustomerBill, profile: BusinessProfile): string {
  const sym = profile.currencySymbol || '₹';
  const totals = calculateBillTotals(bill);
  const docLabel = bill.status === 'Quotation' ? 'QUOTATION' : 'BILL / INVOICE';

  const lines = [
    `*${profile.businessName}* (${docLabel})`,
    `Bill No: *${bill.invoiceNumber}*`,
    `Customer: *${bill.customerName || 'Customer'}*`,
    bill.eventName ? `Event: ${bill.eventName} (${bill.eventType})` : '',
    bill.eventDate ? `Event Date: ${formatDate(bill.eventDate)}` : '',
    bill.eventVenue ? `Venue: ${bill.eventVenue}` : '',
    '',
    '*Equipment & Services:*',
    ...bill.items.map(
      (it, idx) =>
        `${idx + 1}. ${it.name} — ${it.qty} ${it.unit} × ${it.days}d @ ${formatCurrency(it.rate, sym)} = *${formatCurrency(it.qty * it.days * it.rate, sym)}*`
    ),
    '',
    `Subtotal: ${formatCurrency(totals.itemsSubtotal, sym)}`,
    totals.discountAmount > 0 ? `Discount: -${formatCurrency(totals.discountAmount, sym)}` : '',
    totals.transportCharge > 0 ? `Transport/Setup: ${formatCurrency(totals.transportCharge, sym)}` : '',
    totals.taxAmount > 0 ? `GST/Tax (${bill.taxPercent}%): ${formatCurrency(totals.taxAmount, sym)}` : '',
    `*Grand Total: ${formatCurrency(totals.grandTotal, sym)}*`,
    totals.advancePaid > 0 ? `Paid/Advance: ${formatCurrency(totals.advancePaid, sym)}` : '',
    `*Balance Due: ${formatCurrency(totals.balanceDue, sym)}*`,
    '',
    profile.upiId ? `UPI ID: ${profile.upiId}` : '',
    `Contact: ${profile.phone}`,
  ];

  return lines.filter((l) => l !== '').join('\n');
}

export function exportToCSV(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escapeCell = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const csvContent = [
    headers.map(escapeCell).join(','),
    ...rows.map((r) => r.map(escapeCell).join(',')),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function uid(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}
