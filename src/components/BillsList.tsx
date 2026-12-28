import React, { useState, useMemo } from 'react';
import {
  Search,
  Edit,
  Trash2,
  Copy,
  Printer,
  IndianRupee,
  Plus,
  CheckCircle2,
} from 'lucide-react';
import type { BillStatus, BusinessProfile, CustomerBill } from '../types';
import { calculateBillTotals, formatCurrency, formatDate } from '../utils/format';

interface BillsListProps {
  bills: CustomerBill[];
  profile: BusinessProfile;
  onEditBill: (bill: CustomerBill) => void;
  onDuplicateBill: (bill: CustomerBill) => void;
  onDeleteBill: (id: string) => void;
  onSaveBill: (bill: CustomerBill) => void;
  onNewBill: () => void;
}

export const BillsList: React.FC<BillsListProps> = ({
  bills,
  profile,
  onEditBill,
  onDuplicateBill,
  onDeleteBill,
  onSaveBill,
  onNewBill,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<BillStatus | 'All'>('All');
  const [paymentModalBill, setPaymentModalBill] = useState<CustomerBill | null>(null);
  const [paymentAmount, setPaymentAmount] = useState<number>(0);

  const sym = profile.currencySymbol || '₹';

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bills.filter((b) => {
      if (statusFilter !== 'All' && b.status !== statusFilter) return false;
      if (!q) return true;
      return (
        b.invoiceNumber.toLowerCase().includes(q) ||
        b.customerName.toLowerCase().includes(q) ||
        b.eventName.toLowerCase().includes(q) ||
        b.customerPhone.toLowerCase().includes(q)
      );
    });
  }, [bills, search, statusFilter]);

  const openPaymentModal = (bill: CustomerBill) => {
    const totals = calculateBillTotals(bill);
    setPaymentModalBill(bill);
    setPaymentAmount(totals.balanceDue);
  };

  const handleRecordPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentModalBill) return;
    const totals = calculateBillTotals(paymentModalBill);
    const newAdvance = Math.min(
      totals.grandTotal,
      (paymentModalBill.advancePaid || 0) + Math.max(0, paymentAmount)
    );
    const newBalance = Math.max(0, totals.grandTotal - newAdvance);
    const newStatus: BillStatus =
      newBalance <= 0 ? 'Paid' : newAdvance > 0 ? 'Partial' : 'Unpaid';

    onSaveBill({
      ...paymentModalBill,
      advancePaid: newAdvance,
      status: newStatus,
    });
    setPaymentModalBill(null);
  };

  const handlePrintBill = (bill: CustomerBill) => {
    onEditBill(bill);
    setTimeout(() => window.print(), 150);
  };

  const statusBadge = (status: BillStatus) => {
    switch (status) {
      case 'Paid':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'Partial':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'Quotation':
        return 'bg-indigo-100 text-indigo-800 border-indigo-200';
      default:
        return 'bg-rose-100 text-rose-800 border-rose-200';
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Saved Bills &amp; Invoices</h2>
          <p className="text-xs text-slate-500">
            View, edit, print, duplicate, or record customer payments
          </p>
        </div>
        <button
          onClick={onNewBill}
          className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold flex items-center gap-1.5 shadow-sm"
        >
          <Plus className="w-4 h-4" /> Create New Bill
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by bill no, customer, phone, or event..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(['All', 'Unpaid', 'Partial', 'Paid', 'Quotation'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                statusFilter === st
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Bills Table */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Bill No &amp; Date</th>
                <th className="py-3 px-4">Customer &amp; Event</th>
                <th className="py-3 px-4 text-right">Total</th>
                <th className="py-3 px-4 text-right">Paid</th>
                <th className="py-3 px-4 text-right">Balance Due</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400 text-sm">
                    No matching bills found. Click &ldquo;Create New Bill&rdquo; to generate one.
                  </td>
                </tr>
              ) : (
                filtered.map((bill) => {
                  const totals = calculateBillTotals(bill);
                  return (
                    <tr key={bill.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900">{bill.invoiceNumber}</div>
                        <div className="text-xs text-slate-500">{formatDate(bill.createdAt)}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">
                          {bill.customerName || 'Unnamed Customer'}
                        </div>
                        <div className="text-xs text-slate-500">
                          {bill.eventName || bill.eventType} • {formatDate(bill.eventDate)}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-semibold text-slate-900">
                        {formatCurrency(totals.grandTotal, sym)}
                      </td>
                      <td className="py-3 px-4 text-right text-emerald-700 font-medium">
                        {formatCurrency(totals.advancePaid, sym)}
                      </td>
                      <td className="py-3 px-4 text-right font-bold">
                        <span className={totals.balanceDue > 0 ? 'text-rose-600' : 'text-slate-400'}>
                          {formatCurrency(totals.balanceDue, sym)}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${statusBadge(
                            bill.status
                          )}`}
                        >
                          {bill.status}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1">
                          {bill.status !== 'Paid' && bill.status !== 'Quotation' && (
                            <button
                              onClick={() => openPaymentModal(bill)}
                              title="Record Payment"
                              className="px-2 py-1 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold flex items-center gap-1"
                            >
                              <IndianRupee className="w-3 h-3" /> Pay
                            </button>
                          )}
                          <button
                            onClick={() => onEditBill(bill)}
                            title="Edit Bill"
                            className="p-1.5 rounded hover:bg-slate-100 text-slate-600"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handlePrintBill(bill)}
                            title="Print / PDF"
                            className="p-1.5 rounded hover:bg-slate-100 text-slate-600"
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => onDuplicateBill(bill)}
                            title="Duplicate Bill"
                            className="p-1.5 rounded hover:bg-slate-100 text-slate-600"
                          >
                            <Copy className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              if (confirm(`Delete bill ${bill.invoiceNumber}?`)) {
                                onDeleteBill(bill.id);
                              }
                            }}
                            title="Delete Bill"
                            className="p-1.5 rounded hover:bg-rose-50 text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Record Payment Modal */}
      {paymentModalBill && (
        <div className="fixed inset-0 bg-slate-950/50 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleRecordPayment}
            className="bg-white rounded-xl border border-slate-200 shadow-xl max-w-sm w-full p-5 space-y-4"
          >
            <div className="flex items-center gap-2 text-emerald-700 font-bold">
              <CheckCircle2 className="w-5 h-5" />
              <span>Record Payment — {paymentModalBill.invoiceNumber}</span>
            </div>
            <div className="text-xs text-slate-600">
              Customer: <strong>{paymentModalBill.customerName}</strong>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Amount Received Now ({sym})
              </label>
              <input
                type="number"
                min={0}
                step="any"
                required
                value={paymentAmount}
                onChange={(e) => setPaymentAmount(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPaymentModalBill(null)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
              >
                Save Payment
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
