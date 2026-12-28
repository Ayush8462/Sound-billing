import React, { useState, useMemo } from 'react';
import { Plus, CheckCircle2, Trash2, Users, Clock } from 'lucide-react';
import type {
  BusinessProfile,
  CustomerBill,
  LabourEntry,
  LabourRole,
  PaymentMode,
} from '../types';
import { formatCurrency, formatDate, uid } from '../utils/format';

interface LabourTrackerProps {
  labour: LabourEntry[];
  bills: CustomerBill[];
  profile: BusinessProfile;
  onSaveLabour: (entry: LabourEntry) => void;
  onDeleteLabour: (id: string) => void;
}

const LABOUR_ROLES: LabourRole[] = [
  'Sound Operator',
  'DJ Artist',
  'Helper / Loader',
  'Light Technician',
  'Driver',
  'Rigger',
];

export const LabourTracker: React.FC<LabourTrackerProps> = ({
  labour,
  bills,
  profile,
  onSaveLabour,
  onDeleteLabour,
}) => {
  const [filterStatus, setFilterStatus] = useState<'All' | 'Pending' | 'Paid'>('All');
  const [showModal, setShowModal] = useState(false);

  const [form, setForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    workerName: '',
    role: 'Sound Operator' as LabourRole,
    billId: '',
    daysOrShifts: 1,
    ratePerShift: 1500,
    paidNow: true,
    paymentMode: 'Cash' as PaymentMode,
    notes: '',
  });

  const sym = profile.currencySymbol || '₹';

  const stats = useMemo(() => {
    const total = labour.reduce((s, l) => s + (l.totalAmount || 0), 0);
    const paid = labour.reduce((s, l) => s + (l.paidAmount || 0), 0);
    const pending = Math.max(0, total - paid);
    return { total, paid, pending };
  }, [labour]);

  const filtered = useMemo(() => {
    if (filterStatus === 'All') return labour;
    return labour.filter((l) => l.status === filterStatus);
  }, [labour, filterStatus]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.workerName.trim()) return;
    const totalAmount = (form.daysOrShifts || 1) * (form.ratePerShift || 0);
    onSaveLabour({
      id: uid('lab'),
      date: form.date,
      workerName: form.workerName.trim(),
      role: form.role,
      billId: form.billId || undefined,
      daysOrShifts: form.daysOrShifts,
      ratePerShift: form.ratePerShift,
      totalAmount,
      paidAmount: form.paidNow ? totalAmount : 0,
      status: form.paidNow ? 'Paid' : 'Pending',
      paymentMode: form.paymentMode,
      notes: form.notes,
    });
    setForm({
      date: new Date().toISOString().slice(0, 10),
      workerName: '',
      role: 'Sound Operator',
      billId: '',
      daysOrShifts: 1,
      ratePerShift: 1500,
      paidNow: true,
      paymentMode: 'Cash',
      notes: '',
    });
    setShowModal(false);
  };

  const markPaid = (entry: LabourEntry) => {
    onSaveLabour({
      ...entry,
      paidAmount: entry.totalAmount,
      status: 'Paid',
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Labour &amp; Crew Fees</h2>
          <p className="text-xs text-slate-500">
            Track sound operators, DJs, helpers, drivers, and pending wages
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold flex items-center gap-1.5 shadow-sm"
        >
          <Plus className="w-4 h-4" /> Add Labour Entry
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Total Labour Billed</span>
            <Users className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-lg font-extrabold text-slate-900">
            {formatCurrency(stats.total, sym)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Wages Paid</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-lg font-extrabold text-emerald-700">
            {formatCurrency(stats.paid, sym)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Pending Wages</span>
            <Clock className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-lg font-extrabold text-rose-600">
            {formatCurrency(stats.pending, sym)}
          </div>
        </div>
      </div>

      {/* Filter */}
      <div className="flex gap-2">
        {(['All', 'Pending', 'Paid'] as const).map((st) => (
          <button
            key={st}
            onClick={() => setFilterStatus(st)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
              filterStatus === st
                ? 'bg-slate-900 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Worker &amp; Role</th>
                <th className="py-3 px-4">Linked Event</th>
                <th className="py-3 px-4 text-center">Shifts × Rate</th>
                <th className="py-3 px-4 text-right">Total</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400 text-sm">
                    No labour entries found.
                  </td>
                </tr>
              ) : (
                filtered.map((entry) => {
                  const linkedBill = bills.find((b) => b.id === entry.billId);
                  return (
                    <tr key={entry.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 text-xs text-slate-600">{formatDate(entry.date)}</td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900">{entry.workerName}</div>
                        <div className="text-xs text-slate-500">{entry.role}</div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        {linkedBill
                          ? `${linkedBill.invoiceNumber} — ${linkedBill.customerName}`
                          : 'General Duty'}
                      </td>
                      <td className="py-3 px-4 text-center text-xs text-slate-600">
                        {entry.daysOrShifts} × {formatCurrency(entry.ratePerShift, sym)}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-slate-900">
                        {formatCurrency(entry.totalAmount, sym)}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            entry.status === 'Paid'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {entry.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {entry.status === 'Pending' && (
                            <button
                              onClick={() => markPaid(entry)}
                              className="px-2.5 py-1 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold"
                            >
                              Mark Paid
                            </button>
                          )}
                          <button
                            onClick={() => onDeleteLabour(entry.id)}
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

      {/* Add Labour Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-950/50 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-xl border border-slate-200 shadow-xl max-w-md w-full p-5 space-y-3"
          >
            <h3 className="text-base font-bold text-slate-900">Add Labour / Crew Fee</h3>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Date</label>
                <input
                  type="date"
                  required
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Role</label>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value as LabourRole })}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm bg-white"
                >
                  {LABOUR_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Worker / Crew Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Ramesh Verma"
                value={form.workerName}
                onChange={(e) => setForm({ ...form, workerName: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Days / Shifts
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={form.daysOrShifts}
                  onChange={(e) => setForm({ ...form, daysOrShifts: Number(e.target.value) })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Rate per Shift ({sym})
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  value={form.ratePerShift}
                  onChange={(e) => setForm({ ...form, ratePerShift: Number(e.target.value) })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-bold"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Link to Customer Bill / Event (Optional)
              </label>
              <select
                value={form.billId}
                onChange={(e) => setForm({ ...form, billId: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm bg-white"
              >
                <option value="">— General Duty —</option>
                {bills.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.invoiceNumber} — {b.customerName} ({b.eventName || b.eventType})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={form.paidNow}
                  onChange={(e) => setForm({ ...form, paidNow: e.target.checked })}
                  className="rounded border-slate-300 text-amber-500"
                />
                Paid immediately ({formatCurrency(form.daysOrShifts * form.ratePerShift, sym)})
              </label>
              <select
                value={form.paymentMode}
                onChange={(e) => setForm({ ...form, paymentMode: e.target.value as PaymentMode })}
                className="rounded-lg border border-slate-300 px-2 py-1 text-xs bg-white"
              >
                <option value="Cash">Cash</option>
                <option value="UPI">UPI</option>
                <option value="Bank Transfer">Bank</option>
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold"
              >
                Save Labour Entry
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
