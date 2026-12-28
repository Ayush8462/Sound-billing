import React, { useState, useMemo } from 'react';
import {
  Plus,
  Download,
  Trash2,
  TrendingUp,
  TrendingDown,
  Wallet,
  Receipt,
  Users,
} from 'lucide-react';
import type {
  BusinessProfile,
  CustomerBill,
  ExpenseCategory,
  ExpenseEntry,
  LabourEntry,
  PaymentMode,
} from '../types';
import { calculateBillTotals, exportToCSV, formatCurrency, formatDate, uid } from '../utils/format';

interface TallyLedgerProps {
  bills: CustomerBill[];
  labour: LabourEntry[];
  expenses: ExpenseEntry[];
  profile: BusinessProfile;
  onSaveExpense: (entry: ExpenseEntry) => void;
  onDeleteExpense: (id: string) => void;
}

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Transport & Fuel',
  'Generator Diesel',
  'Equipment Repair',
  'Sub-Rental',
  'Crew Food & Tea',
  'Cables & Accessories',
  'Warehouse / Rent',
  'Other',
];

export const TallyLedger: React.FC<TallyLedgerProps> = ({
  bills,
  labour,
  expenses,
  profile,
  onSaveExpense,
  onDeleteExpense,
}) => {
  const [subTab, setSubTab] = useState<'daybook' | 'event-pnl' | 'expenses'>('daybook');
  const [monthFilter, setMonthFilter] = useState<string>('');
  const [showAddExpense, setShowAddExpense] = useState(false);

  const [expForm, setExpForm] = useState<Omit<ExpenseEntry, 'id'>>({
    date: new Date().toISOString().slice(0, 10),
    title: '',
    category: 'Transport & Fuel',
    billId: '',
    amount: 0,
    paymentMode: 'Cash',
    vendorName: '',
    notes: '',
  });

  const sym = profile.currencySymbol || '₹';

  const activeBills = useMemo(
    () => bills.filter((b) => b.status !== 'Quotation'),
    [bills]
  );

  const filteredBills = useMemo(() => {
    if (!monthFilter) return activeBills;
    return activeBills.filter((b) => b.createdAt.startsWith(monthFilter));
  }, [activeBills, monthFilter]);

  const filteredLabour = useMemo(() => {
    if (!monthFilter) return labour;
    return labour.filter((l) => l.date.startsWith(monthFilter));
  }, [labour, monthFilter]);

  const filteredExpenses = useMemo(() => {
    if (!monthFilter) return expenses;
    return expenses.filter((e) => e.date.startsWith(monthFilter));
  }, [expenses, monthFilter]);

  const summary = useMemo(() => {
    let totalBilled = 0;
    let totalCollected = 0;
    let totalDues = 0;

    filteredBills.forEach((b) => {
      const t = calculateBillTotals(b);
      totalBilled += t.grandTotal;
      totalCollected += t.advancePaid;
      totalDues += t.balanceDue;
    });

    const totalLabour = filteredLabour.reduce((s, l) => s + (l.totalAmount || 0), 0);
    const labourPaid = filteredLabour.reduce((s, l) => s + (l.paidAmount || 0), 0);
    const totalExpenses = filteredExpenses.reduce((s, e) => s + (e.amount || 0), 0);
    const netProfit = totalBilled - totalLabour - totalExpenses;
    const cashFlowNet = totalCollected - labourPaid - totalExpenses;

    return {
      totalBilled,
      totalCollected,
      totalDues,
      totalLabour,
      labourPaid,
      totalExpenses,
      netProfit,
      cashFlowNet,
    };
  }, [filteredBills, filteredLabour, filteredExpenses]);

  // Unified Daybook entries
  const daybookRows = useMemo(() => {
    type Row = {
      id: string;
      date: string;
      type: 'Income (Bill)' | 'Labour' | 'Expense';
      description: string;
      party: string;
      mode: string;
      credit: number;
      debit: number;
    };

    const rows: Row[] = [];

    filteredBills.forEach((b) => {
      const t = calculateBillTotals(b);
      rows.push({
        id: b.id,
        date: b.createdAt,
        type: 'Income (Bill)',
        description: `${b.invoiceNumber} — ${b.eventName || b.eventType}`,
        party: b.customerName || 'Customer',
        mode: b.paymentMode,
        credit: t.advancePaid,
        debit: 0,
      });
    });

    filteredLabour.forEach((l) => {
      rows.push({
        id: l.id,
        date: l.date,
        type: 'Labour',
        description: `${l.role} (${l.daysOrShifts} shift)`,
        party: l.workerName,
        mode: l.paymentMode,
        credit: 0,
        debit: l.paidAmount,
      });
    });

    filteredExpenses.forEach((e) => {
      rows.push({
        id: e.id,
        date: e.date,
        type: 'Expense',
        description: `${e.title} (${e.category})`,
        party: e.vendorName || '—',
        mode: e.paymentMode,
        credit: 0,
        debit: e.amount,
      });
    });

    return rows.sort((a, b) => b.date.localeCompare(a.date));
  }, [filteredBills, filteredLabour, filteredExpenses]);

  // Event-wise Profit & Loss
  const eventPnL = useMemo(() => {
    return filteredBills.map((bill) => {
      const totals = calculateBillTotals(bill);
      const billLabour = labour
        .filter((l) => l.billId === bill.id)
        .reduce((s, l) => s + (l.totalAmount || 0), 0);
      const billExpenses = expenses
        .filter((e) => e.billId === bill.id)
        .reduce((s, e) => s + (e.amount || 0), 0);
      const profit = totals.grandTotal - billLabour - billExpenses;
      return {
        bill,
        totals,
        billLabour,
        billExpenses,
        profit,
      };
    });
  }, [filteredBills, labour, expenses]);

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!expForm.title.trim()) return;
    onSaveExpense({
      ...expForm,
      id: uid('exp'),
      billId: expForm.billId || undefined,
    });
    setExpForm({
      date: new Date().toISOString().slice(0, 10),
      title: '',
      category: 'Transport & Fuel',
      billId: '',
      amount: 0,
      paymentMode: 'Cash',
      vendorName: '',
      notes: '',
    });
    setShowAddExpense(false);
  };

  const handleExportCSV = () => {
    exportToCSV(
      `soundledger_tally_${monthFilter || 'all'}.csv`,
      ['Date', 'Type', 'Description', 'Party/Vendor', 'Mode', 'Credit (In)', 'Debit (Out)'],
      daybookRows.map((r) => [r.date, r.type, r.description, r.party, r.mode, r.credit, r.debit])
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Tally &amp; Profit Ledger</h2>
          <p className="text-xs text-slate-500">
            Track all customer income, labour fees, expenses, and event-wise net profit
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="month"
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium"
            title="Filter by Month"
          />
          {monthFilter && (
            <button
              onClick={() => setMonthFilter('')}
              className="text-xs text-slate-600 hover:text-slate-900 underline"
            >
              Clear
            </button>
          )}
          <button
            onClick={handleExportCSV}
            className="px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" /> Export CSV
          </button>
          <button
            onClick={() => setShowAddExpense(true)}
            className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="w-4 h-4" /> Add Expense
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Total Billed</span>
            <Receipt className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-lg font-extrabold text-slate-900">
            {formatCurrency(summary.totalBilled, sym)}
          </div>
          <div className="text-[11px] text-emerald-700 mt-0.5">
            Collected: {formatCurrency(summary.totalCollected, sym)}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Customer Dues</span>
            <Wallet className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-lg font-extrabold text-rose-600">
            {formatCurrency(summary.totalDues, sym)}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Pending receivables</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Labour Fees</span>
            <Users className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-lg font-extrabold text-slate-900">
            {formatCurrency(summary.totalLabour, sym)}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            Paid: {formatCurrency(summary.labourPaid, sym)}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Expenses</span>
            <TrendingDown className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-lg font-extrabold text-slate-900">
            {formatCurrency(summary.totalExpenses, sym)}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {filteredExpenses.length} entries
          </div>
        </div>

        <div className="col-span-2 lg:col-span-1 bg-slate-900 text-white rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>Net Profit</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <div
            className={`text-lg font-extrabold ${
              summary.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {formatCurrency(summary.netProfit, sym)}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            Cash-in-hand net: {formatCurrency(summary.cashFlowNet, sym)}
          </div>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex gap-2 border-b border-slate-200">
        {[
          { id: 'daybook', label: 'Tally Daybook (All Entries)' },
          { id: 'event-pnl', label: 'Event-Wise Profit & Loss' },
          { id: 'expenses', label: `Expenses (${filteredExpenses.length})` },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setSubTab(t.id as typeof subTab)}
            className={`px-4 py-2 text-xs font-bold border-b-2 transition-colors ${
              subTab === t.id
                ? 'border-amber-500 text-slate-900'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: Daybook */}
      {subTab === 'daybook' && (
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4">Party / Vendor</th>
                  <th className="py-3 px-4">Mode</th>
                  <th className="py-3 px-4 text-right">Credit (In)</th>
                  <th className="py-3 px-4 text-right">Debit (Out)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {daybookRows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-400 text-sm">
                      No transactions recorded for this period.
                    </td>
                  </tr>
                ) : (
                  daybookRows.map((row) => (
                    <tr key={`${row.type}_${row.id}`} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-4 text-xs text-slate-600">{formatDate(row.date)}</td>
                      <td className="py-2.5 px-4">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[11px] font-bold ${
                            row.type === 'Income (Bill)'
                              ? 'bg-emerald-100 text-emerald-800'
                              : row.type === 'Labour'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {row.type}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 font-medium text-slate-900">{row.description}</td>
                      <td className="py-2.5 px-4 text-xs text-slate-600">{row.party}</td>
                      <td className="py-2.5 px-4 text-xs text-slate-500">{row.mode}</td>
                      <td className="py-2.5 px-4 text-right font-semibold text-emerald-700">
                        {row.credit > 0 ? formatCurrency(row.credit, sym) : '—'}
                      </td>
                      <td className="py-2.5 px-4 text-right font-semibold text-rose-600">
                        {row.debit > 0 ? formatCurrency(row.debit, sym) : '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: Event-Wise P&L */}
      {subTab === 'event-pnl' && (
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Bill &amp; Event</th>
                  <th className="py-3 px-4 text-right">Bill Total</th>
                  <th className="py-3 px-4 text-right">Labour Cost</th>
                  <th className="py-3 px-4 text-right">Expenses</th>
                  <th className="py-3 px-4 text-right">Net Profit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {eventPnL.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400 text-sm">
                      No bills available to calculate event profit.
                    </td>
                  </tr>
                ) : (
                  eventPnL.map(({ bill, totals, billLabour, billExpenses, profit }) => (
                    <tr key={bill.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900">
                          {bill.invoiceNumber} — {bill.customerName}
                        </div>
                        <div className="text-xs text-slate-500">
                          {bill.eventName || bill.eventType} • {formatDate(bill.eventDate)}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-semibold text-slate-900">
                        {formatCurrency(totals.grandTotal, sym)}
                      </td>
                      <td className="py-3 px-4 text-right text-amber-700 font-medium">
                        {formatCurrency(billLabour, sym)}
                      </td>
                      <td className="py-3 px-4 text-right text-rose-600 font-medium">
                        {formatCurrency(billExpenses, sym)}
                      </td>
                      <td className="py-3 px-4 text-right font-extrabold">
                        <span className={profit >= 0 ? 'text-emerald-700' : 'text-rose-600'}>
                          {formatCurrency(profit, sym)}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: Expenses List */}
      {subTab === 'expenses' && (
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Expense Title</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Linked Event</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredExpenses.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400 text-sm">
                      No expenses recorded yet.
                    </td>
                  </tr>
                ) : (
                  filteredExpenses.map((exp) => {
                    const linkedBill = bills.find((b) => b.id === exp.billId);
                    return (
                      <tr key={exp.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 text-xs text-slate-600">{formatDate(exp.date)}</td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900">{exp.title}</div>
                          {exp.vendorName && (
                            <div className="text-xs text-slate-500">Vendor: {exp.vendorName}</div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-xs">
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                            {exp.category}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600">
                          {linkedBill
                            ? `${linkedBill.invoiceNumber} (${linkedBill.customerName})`
                            : 'General'}
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-rose-600">
                          {formatCurrency(exp.amount, sym)}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => onDeleteExpense(exp.id)}
                            className="p-1.5 rounded hover:bg-rose-50 text-slate-400 hover:text-rose-600"
                            title="Delete Expense"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Expense Modal */}
      {showAddExpense && (
        <div className="fixed inset-0 bg-slate-950/50 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleAddExpense}
            className="bg-white rounded-xl border border-slate-200 shadow-xl max-w-md w-full p-5 space-y-3"
          >
            <h3 className="text-base font-bold text-slate-900">Add Business / Event Expense</h3>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Date</label>
                <input
                  type="date"
                  required
                  value={expForm.date}
                  onChange={(e) => setExpForm({ ...expForm, date: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Category</label>
                <select
                  value={expForm.category}
                  onChange={(e) =>
                    setExpForm({ ...expForm, category: e.target.value as ExpenseCategory })
                  }
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm bg-white"
                >
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Expense Description *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Tempo Diesel / Generator Fuel / Mic Repair"
                value={expForm.title}
                onChange={(e) => setExpForm({ ...expForm, title: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Amount ({sym}) *
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={expForm.amount || ''}
                  onChange={(e) => setExpForm({ ...expForm, amount: Number(e.target.value) })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Payment Mode
                </label>
                <select
                  value={expForm.paymentMode}
                  onChange={(e) =>
                    setExpForm({ ...expForm, paymentMode: e.target.value as PaymentMode })
                  }
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm bg-white"
                >
                  <option value="Cash">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Card">Card</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Link to Customer Bill / Event (Optional)
              </label>
              <select
                value={expForm.billId}
                onChange={(e) => setExpForm({ ...expForm, billId: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm bg-white"
              >
                <option value="">— General Business Expense —</option>
                {bills.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.invoiceNumber} — {b.customerName} ({b.eventName || b.eventType})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Vendor / Shop Name (Optional)
              </label>
              <input
                type="text"
                value={expForm.vendorName}
                onChange={(e) => setExpForm({ ...expForm, vendorName: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddExpense(false)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold"
              >
                Save Expense
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
