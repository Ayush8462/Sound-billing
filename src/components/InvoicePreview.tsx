import React from 'react';
import type { BusinessProfile, CustomerBill, ExpenseEntry, LabourEntry } from '../types';
import { calculateBillTotals, formatCurrency, formatDate } from '../utils/format';

interface InvoicePreviewProps {
  bill: CustomerBill;
  profile: BusinessProfile;
  copyMode: 'customer' | 'self';
  linkedLabour?: LabourEntry[];
  linkedExpenses?: ExpenseEntry[];
}

export const InvoicePreview: React.FC<InvoicePreviewProps> = ({
  bill,
  profile,
  copyMode,
  linkedLabour = [],
  linkedExpenses = [],
}) => {
  const sym = profile.currencySymbol || '₹';
  const totals = calculateBillTotals(bill);

  const labourTotal = linkedLabour.reduce((s, l) => s + (l.totalAmount || 0), 0);
  const expenseTotal = linkedExpenses.reduce((s, e) => s + (e.amount || 0), 0);
  const totalInternalCost = labourTotal + expenseTotal;
  const netProfit = totals.grandTotal - totalInternalCost;

  const isQuotation = bill.status === 'Quotation';
  const docTitle = isQuotation ? 'QUOTATION / ESTIMATE' : 'INVOICE / BILL';

  const statusBadgeClass =
    bill.status === 'Paid'
      ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
      : bill.status === 'Partial'
      ? 'bg-amber-100 text-amber-800 border-amber-300'
      : bill.status === 'Quotation'
      ? 'bg-indigo-100 text-indigo-800 border-indigo-300'
      : 'bg-rose-100 text-rose-800 border-rose-300';

  return (
    <div className="print-only-container bg-white text-slate-900 rounded-xl border border-slate-200 shadow-sm p-6 sm:p-8 text-[13px] leading-relaxed">
      {/* Copy Banner */}
      <div className="flex items-center justify-between border-b-2 border-slate-900 pb-4 mb-5">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900">
            {profile.businessName || 'Your Sound System Business'}
          </h1>
          {profile.tagline && (
            <p className="text-xs font-medium text-slate-500 mt-0.5">{profile.tagline}</p>
          )}
          <div className="text-xs text-slate-600 mt-2 space-y-0.5">
            {profile.address && <p>{profile.address}</p>}
            <p>
              {profile.phone && <span>Ph: {profile.phone}</span>}
              {profile.email && <span> • {profile.email}</span>}
            </p>
            {profile.gstNumber && <p className="font-semibold">GSTIN: {profile.gstNumber}</p>}
          </div>
        </div>

        <div className="text-right shrink-0">
          <div className="inline-block px-3 py-1 rounded bg-slate-900 text-white text-xs font-bold tracking-wider uppercase">
            {docTitle}
          </div>
          <div className="mt-2 text-xs text-slate-600">
            <p>
              <span className="font-semibold text-slate-800">Bill No:</span> {bill.invoiceNumber}
            </p>
            <p>
              <span className="font-semibold text-slate-800">Date:</span> {formatDate(bill.createdAt)}
            </p>
          </div>
          <div className="mt-2 flex items-center justify-end gap-1.5">
            <span
              className={`inline-block px-2 py-0.5 rounded border text-[11px] font-bold uppercase ${statusBadgeClass}`}
            >
              {bill.status}
            </span>
            <span className="inline-block px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 text-[11px] font-semibold uppercase">
              {copyMode === 'self' ? 'Self / Internal Copy' : 'Customer Copy'}
            </span>
          </div>
        </div>
      </div>

      {/* Customer & Event Info */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 border border-slate-200 rounded-lg p-3.5 mb-5">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
            Bill To (Customer)
          </div>
          <div className="font-bold text-slate-900 text-sm">
            {bill.customerName || 'Walk-in / Customer Name'}
          </div>
          {bill.customerPhone && <div className="text-xs text-slate-600">Ph: {bill.customerPhone}</div>}
          {bill.customerEmail && <div className="text-xs text-slate-600">{bill.customerEmail}</div>}
        </div>

        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
            Event Details
          </div>
          <div className="font-semibold text-slate-800">
            {bill.eventName || bill.eventType || 'Sound System Booking'}
          </div>
          <div className="text-xs text-slate-600">
            <span>Type: {bill.eventType}</span>
            {bill.eventDate && <span> • Event: {formatDate(bill.eventDate)}</span>}
          </div>
          {bill.eventVenue && <div className="text-xs text-slate-600">Venue: {bill.eventVenue}</div>}
        </div>
      </div>

      {/* Line Items Table */}
      <div className="overflow-x-auto mb-5">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-slate-900 text-white text-[11px] uppercase tracking-wider">
              <th className="py-2 px-2.5 text-left rounded-tl">#</th>
              <th className="py-2 px-2.5 text-left">Sound Equipment / Service</th>
              <th className="py-2 px-2.5 text-center">Qty</th>
              <th className="py-2 px-2.5 text-center">Days</th>
              <th className="py-2 px-2.5 text-right">Rate</th>
              <th className="py-2 px-2.5 text-right rounded-tr">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 border-b border-slate-200">
            {bill.items.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-6 text-center text-slate-400 text-xs">
                  No equipment items added yet.
                </td>
              </tr>
            ) : (
              bill.items.map((item, index) => {
                const lineTotal = (item.qty || 0) * (item.days || 1) * (item.rate || 0);
                return (
                  <tr key={item.id} className="hover:bg-slate-50/60">
                    <td className="py-2 px-2.5 text-slate-500">{index + 1}</td>
                    <td className="py-2 px-2.5">
                      <div className="font-semibold text-slate-900">{item.name || 'Unnamed Item'}</div>
                      <div className="text-[11px] text-slate-500">
                        {item.category} • {item.unit}
                      </div>
                    </td>
                    <td className="py-2 px-2.5 text-center font-medium">{item.qty}</td>
                    <td className="py-2 px-2.5 text-center">{item.days}</td>
                    <td className="py-2 px-2.5 text-right">{formatCurrency(item.rate, sym)}</td>
                    <td className="py-2 px-2.5 text-right font-semibold text-slate-900">
                      {formatCurrency(lineTotal, sym)}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Totals + Payment Info */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-start">
        <div className="space-y-3 text-xs">
          {(profile.upiId || profile.bankDetails) && (
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
              <div className="font-bold text-slate-700 uppercase text-[11px] tracking-wider">
                Payment Details
              </div>
              {profile.upiId && (
                <p>
                  <span className="font-semibold">UPI ID:</span> {profile.upiId}
                </p>
              )}
              {profile.bankDetails && <p className="text-slate-600">{profile.bankDetails}</p>}
              <p className="text-slate-500">Preferred / Mode: {bill.paymentMode}</p>
            </div>
          )}

          {bill.notes && (
            <div>
              <div className="font-bold text-slate-700 text-[11px] uppercase tracking-wider mb-0.5">
                Notes
              </div>
              <p className="text-slate-600 whitespace-pre-line">{bill.notes}</p>
            </div>
          )}
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-1.5 text-xs">
          <div className="flex justify-between text-slate-600">
            <span>Equipment Subtotal</span>
            <span className="font-medium text-slate-900">
              {formatCurrency(totals.itemsSubtotal, sym)}
            </span>
          </div>

          {totals.discountAmount > 0 && (
            <div className="flex justify-between text-emerald-700">
              <span>
                Discount {bill.discountType === 'percent' ? `(${bill.discountValue}%)` : ''}
              </span>
              <span>-{formatCurrency(totals.discountAmount, sym)}</span>
            </div>
          )}

          {totals.transportCharge > 0 && (
            <div className="flex justify-between text-slate-600">
              <span>Transport &amp; Setup</span>
              <span className="font-medium text-slate-900">
                {formatCurrency(totals.transportCharge, sym)}
              </span>
            </div>
          )}

          {bill.taxPercent > 0 && (
            <div className="flex justify-between text-slate-600">
              <span>GST / Tax ({bill.taxPercent}%)</span>
              <span className="font-medium text-slate-900">
                {formatCurrency(totals.taxAmount, sym)}
              </span>
            </div>
          )}

          <div className="border-t border-slate-300 pt-2 mt-2 flex justify-between text-sm font-extrabold text-slate-900">
            <span>Grand Total</span>
            <span>{formatCurrency(totals.grandTotal, sym)}</span>
          </div>

          <div className="flex justify-between text-slate-600">
            <span>Advance / Paid</span>
            <span className="font-semibold text-emerald-700">
              {formatCurrency(totals.advancePaid, sym)}
            </span>
          </div>

          <div className="border-t border-dashed border-slate-300 pt-1.5 flex justify-between text-sm font-bold">
            <span className={totals.balanceDue > 0 ? 'text-rose-600' : 'text-emerald-700'}>
              Balance Due
            </span>
            <span className={totals.balanceDue > 0 ? 'text-rose-600' : 'text-emerald-700'}>
              {formatCurrency(totals.balanceDue, sym)}
            </span>
          </div>
        </div>
      </div>

      {/* Internal / Self Copy Section */}
      {copyMode === 'self' && (
        <div className="mt-6 p-4 rounded-lg border-2 border-amber-400 bg-amber-50/70 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-amber-900">
              Internal / Self Copy — Tally &amp; Profit Summary
            </span>
            <span
              className={`text-xs font-extrabold px-2 py-0.5 rounded ${
                netProfit >= 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
              }`}
            >
              Net Profit: {formatCurrency(netProfit, sym)}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="bg-white p-2 rounded border border-amber-200">
              <div className="text-slate-500">Bill Total</div>
              <div className="font-bold text-slate-900">{formatCurrency(totals.grandTotal, sym)}</div>
            </div>
            <div className="bg-white p-2 rounded border border-amber-200">
              <div className="text-slate-500">Labour ({linkedLabour.length})</div>
              <div className="font-bold text-rose-700">-{formatCurrency(labourTotal, sym)}</div>
            </div>
            <div className="bg-white p-2 rounded border border-amber-200">
              <div className="text-slate-500">Expenses ({linkedExpenses.length})</div>
              <div className="font-bold text-rose-700">-{formatCurrency(expenseTotal, sym)}</div>
            </div>
          </div>

          {bill.internalNotes && (
            <div className="text-xs text-amber-950">
              <span className="font-bold">Internal Notes:</span> {bill.internalNotes}
            </div>
          )}
        </div>
      )}

      {/* Terms & Signature */}
      <div className="mt-6 pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-4 items-end text-[11px] text-slate-500">
        <div className="sm:col-span-2">
          {profile.termsAndConditions && (
            <>
              <div className="font-bold text-slate-700 uppercase tracking-wider mb-1">
                Terms &amp; Conditions
              </div>
              <p className="whitespace-pre-line leading-snug">{profile.termsAndConditions}</p>
            </>
          )}
        </div>
        <div className="text-right pt-6">
          <div className="border-t border-slate-400 inline-block w-40 pt-1 font-semibold text-slate-700">
            For {profile.businessName}
          </div>
          <div className="text-[10px] text-slate-400">Authorized Signatory</div>
        </div>
      </div>
    </div>
  );
};
