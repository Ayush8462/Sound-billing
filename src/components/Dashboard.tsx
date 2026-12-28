import React, { useMemo } from 'react';
import {
  FilePlus2,
  TrendingUp,
  Wallet,
  Users,
  Receipt,
  ArrowRight,
  Calendar,
} from 'lucide-react';
import type {
  ActiveTab,
  BusinessProfile,
  CustomerBill,
  ExpenseEntry,
  LabourEntry,
} from '../types';
import { calculateBillTotals, formatCurrency, formatDate } from '../utils/format';

interface DashboardProps {
  bills: CustomerBill[];
  labour: LabourEntry[];
  expenses: ExpenseEntry[];
  profile: BusinessProfile;
  onNewBill: () => void;
  onEditBill: (bill: CustomerBill) => void;
  onNavigate: (tab: ActiveTab) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  bills,
  labour,
  expenses,
  profile,
  onNewBill,
  onEditBill,
  onNavigate,
}) => {
  const sym = profile.currencySymbol || '₹';

  const metrics = useMemo(() => {
    const activeBills = bills.filter((b) => b.status !== 'Quotation');
    let totalBilled = 0;
    let totalCollected = 0;
    let pendingDues = 0;

    activeBills.forEach((b) => {
      const t = calculateBillTotals(b);
      totalBilled += t.grandTotal;
      totalCollected += t.advancePaid;
      pendingDues += t.balanceDue;
    });

    const totalLabour = labour.reduce((s, l) => s + (l.totalAmount || 0), 0);
    const pendingLabour = labour
      .filter((l) => l.status === 'Pending')
      .reduce((s, l) => s + (l.totalAmount - l.paidAmount), 0);
    const totalExpenses = expenses.reduce((s, e) => s + (e.amount || 0), 0);
    const netProfit = totalBilled - totalLabour - totalExpenses;

    return {
      billCount: activeBills.length,
      totalBilled,
      totalCollected,
      pendingDues,
      totalLabour,
      pendingLabour,
      totalExpenses,
      netProfit,
    };
  }, [bills, labour, expenses]);

  const maxBar = Math.max(
    metrics.totalBilled,
    metrics.totalLabour + metrics.totalExpenses,
    1
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Welcome back, {profile.ownerName || profile.businessName}
          </h2>
          <p className="text-xs text-slate-500">
            Sound System Business Overview — Billing, Dues, Labour &amp; Profit
          </p>
        </div>
        <button
          onClick={onNewBill}
          className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold flex items-center gap-1.5 shadow-sm"
        >
          <FilePlus2 className="w-4 h-4" /> Create Customer Bill
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Total Revenue Billed</span>
            <Receipt className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900">
            {formatCurrency(metrics.totalBilled, sym)}
          </div>
          <div className="text-xs text-emerald-700 mt-1">
            Collected: {formatCurrency(metrics.totalCollected, sym)} ({metrics.billCount} bills)
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Customer Dues</span>
            <Wallet className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-2xl font-extrabold text-rose-600">
            {formatCurrency(metrics.pendingDues, sym)}
          </div>
          <button
            onClick={() => onNavigate('bills')}
            className="text-xs text-slate-600 hover:text-slate-900 mt-1 inline-flex items-center gap-1 font-medium"
          >
            View unpaid bills <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Labour + Expenses</span>
            <Users className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900">
            {formatCurrency(metrics.totalLabour + metrics.totalExpenses, sym)}
          </div>
          <div className="text-xs text-amber-700 mt-1">
            Pending wages: {formatCurrency(metrics.pendingLabour, sym)}
          </div>
        </div>

        <div className="bg-slate-900 text-white rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>Net Business Profit</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <div
            className={`text-2xl font-extrabold ${
              metrics.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {formatCurrency(metrics.netProfit, sym)}
          </div>
          <button
            onClick={() => onNavigate('tally')}
            className="text-xs text-amber-400 hover:text-amber-300 mt-1 inline-flex items-center gap-1 font-medium"
          >
            Open Tally Ledger <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Revenue vs Cost Bar + Recent Bills */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-slate-900">Financial Breakdown</h3>
          <div className="space-y-3 text-xs">
            <div>
              <div className="flex justify-between mb-1 font-medium">
                <span>Billed Revenue</span>
                <span>{formatCurrency(metrics.totalBilled, sym)}</span>
              </div>
              <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-500 rounded-full"
                  style={{ width: `${(metrics.totalBilled / maxBar) * 100}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between mb-1 font-medium">
                <span>Labour &amp; Crew Fees</span>
                <span>{formatCurrency(metrics.totalLabour, sym)}</span>
              </div>
              <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-amber-500 rounded-full"
                  style={{ width: `${(metrics.totalLabour / maxBar) * 100}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between mb-1 font-medium">
                <span>Transport &amp; Expenses</span>
                <span>{formatCurrency(metrics.totalExpenses, sym)}</span>
              </div>
              <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-rose-500 rounded-full"
                  style={{ width: `${(metrics.totalExpenses / maxBar) * 100}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Recent Customer Bills</h3>
            <button
              onClick={() => onNavigate('bills')}
              className="text-xs font-semibold text-amber-700 hover:text-amber-800"
            >
              See all
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {bills.slice(0, 5).map((b) => {
              const t = calculateBillTotals(b);
              return (
                <div
                  key={b.id}
                  onClick={() => onEditBill(b)}
                  className="py-2.5 flex items-center justify-between cursor-pointer hover:bg-slate-50 px-2 rounded-lg"
                >
                  <div>
                    <div className="text-sm font-bold text-slate-900">
                      {b.invoiceNumber} — {b.customerName || 'Unnamed'}
                    </div>
                    <div className="text-xs text-slate-500 flex items-center gap-1.5">
                      <Calendar className="w-3 h-3" />
                      {formatDate(b.eventDate)} • {b.eventName || b.eventType}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold text-slate-900">
                      {formatCurrency(t.grandTotal, sym)}
                    </div>
                    <div
                      className={`text-[11px] font-semibold ${
                        t.balanceDue > 0 ? 'text-rose-600' : 'text-emerald-600'
                      }`}
                    >
                      {t.balanceDue > 0 ? `Due: ${formatCurrency(t.balanceDue, sym)}` : b.status}
                    </div>
                  </div>
                </div>
              );
            })}
            {bills.length === 0 && (
              <p className="text-xs text-slate-400 py-6 text-center">No bills created yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
