import React, { useState, useMemo } from 'react';
import {
  Plus,
  Trash2,
  Printer,
  Save,
  FilePlus,
  Check,
  Search,
  Eye,
  Edit3,
  TrendingUp,
  Share2,
  Download,
  MessageCircle,
  X,
} from 'lucide-react';
import type {
  BillLineItem,
  BillStatus,
  BusinessProfile,
  CustomerBill,
  EquipmentItem,
  ExpenseEntry,
  LabourEntry,
  PaymentMode,
} from '../types';
import {
  calculateBillTotals,
  formatCurrency,
  uid,
} from '../utils/format';
import { InvoicePreview } from './InvoicePreview';
import { generateInvoicePdfFile } from '../utils/invoicePdf';

interface BillBuilderProps {
  bill: CustomerBill;
  onChangeBill: (bill: CustomerBill) => void;
  onSaveBill: (bill: CustomerBill) => void;
  onNewBlankBill: () => void;
  equipment: EquipmentItem[];
  profile: BusinessProfile;
  linkedLabour: LabourEntry[];
  linkedExpenses: ExpenseEntry[];
}

const EVENT_TYPES = [
  'Wedding / Sangeet',
  'DJ Night / Party',
  'Corporate Event',
  'Live Concert / Band',
  'Religious / Jagran',
  'Birthday / Anniversary',
  'School / College Fest',
  'Political / Public Rally',
  'Other',
];

export const BillBuilder: React.FC<BillBuilderProps> = ({
  bill,
  onChangeBill,
  onSaveBill,
  onNewBlankBill,
  equipment,
  profile,
  linkedLabour,
  linkedExpenses,
}) => {
  const [copyMode, setCopyMode] = useState<'customer' | 'self'>('customer');
  const [mobileView, setMobileView] = useState<'edit' | 'preview'>('edit');
  const [gearSearch, setGearSearch] = useState('');
  const [savedToast, setSavedToast] = useState(false);
  const [showWhatsAppModal, setShowWhatsAppModal] = useState(false);
  const [sharingBusy, setSharingBusy] = useState(false);
  const [pdfNotice, setPdfNotice] = useState<string | null>(null);

  const sym = profile.currencySymbol || '₹';
  const totals = useMemo(() => calculateBillTotals(bill), [bill]);

  const labourTotal = linkedLabour.reduce((s, l) => s + (l.totalAmount || 0), 0);
  const expenseTotal = linkedExpenses.reduce((s, e) => s + (e.amount || 0), 0);
  const netProfit = totals.grandTotal - labourTotal - expenseTotal;

  const filteredGear = useMemo(() => {
    const q = gearSearch.trim().toLowerCase();
    if (!q) return equipment;
    return equipment.filter(
      (e) =>
        e.name.toLowerCase().includes(q) || e.category.toLowerCase().includes(q)
    );
  }, [equipment, gearSearch]);

  const updateField = <K extends keyof CustomerBill>(key: K, value: CustomerBill[K]) => {
    onChangeBill({ ...bill, [key]: value });
  };

  const addEquipmentItem = (eq: EquipmentItem) => {
    const existingIdx = bill.items.findIndex((i) => i.equipmentId === eq.id);
    if (existingIdx >= 0) {
      const updated = bill.items.map((item, idx) =>
        idx === existingIdx ? { ...item, qty: item.qty + 1 } : item
      );
      updateField('items', updated);
      return;
    }
    const newItem: BillLineItem = {
      id: uid('li'),
      equipmentId: eq.id,
      name: eq.name,
      category: eq.category,
      qty: 1,
      days: 1,
      rate: eq.defaultRate,
      unit: eq.unit,
    };
    updateField('items', [...bill.items, newItem]);
  };

  const addCustomItem = () => {
    const newItem: BillLineItem = {
      id: uid('li'),
      name: '',
      category: 'Speakers & Bass',
      qty: 1,
      days: 1,
      rate: 0,
      unit: 'Set',
    };
    updateField('items', [...bill.items, newItem]);
  };

  const updateLineItem = (id: string, patch: Partial<BillLineItem>) => {
    updateField(
      'items',
      bill.items.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  };

  const removeLineItem = (id: string) => {
    updateField(
      'items',
      bill.items.filter((item) => item.id !== id)
    );
  };

  const handleSave = () => {
    // Auto-sync status if not Quotation
    let finalStatus: BillStatus = bill.status;
    if (bill.status !== 'Quotation') {
      if (totals.grandTotal > 0 && totals.balanceDue <= 0) {
        finalStatus = 'Paid';
      } else if (totals.advancePaid > 0 && totals.balanceDue > 0) {
        finalStatus = 'Partial';
      } else {
        finalStatus = 'Unpaid';
      }
    }
    const toSave = { ...bill, status: finalStatus };
    onChangeBill(toSave);
    onSaveBill(toSave);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2200);
  };

  const handlePrint = () => {
    window.print();
  };

  const getCleanPhone = () => {
    const digits = (bill.customerPhone || '').replace(/\D/g, '');
    if (!digits) return '';
    // If 10-digit Indian number without country code, prefix 91
    return digits.length === 10 ? `91${digits}` : digits;
  };

  const handleOpenWhatsAppChat = (alsoDownloadPdf: boolean) => {
    if (alsoDownloadPdf) {
      handleDownloadPdf();
    }
    const phone = getCleanPhone();
    const url = phone ? `https://wa.me/${phone}` : `https://wa.me/`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleDownloadPdf = () => {
    setSharingBusy(true);
    try {
      const file = generateInvoicePdfFile(bill, profile, copyMode, linkedLabour, linkedExpenses);
      const url = URL.createObjectURL(file);
      const a = document.createElement('a');
      a.href = url;
      a.download = file.name;
      a.click();
      URL.revokeObjectURL(url);
      return file.name;
    } finally {
      setSharingBusy(false);
    }
  };

  const handleDirectSharePdf = async () => {
    setSharingBusy(true);
    setPdfNotice(null);
    try {
      const file = generateInvoicePdfFile(bill, profile, copyMode, linkedLabour, linkedExpenses);

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `${profile.businessName} - ${bill.invoiceNumber}`,
          files: [file],
        });
      } else {
        const fileName = handleDownloadPdf();
        setPdfNotice(
          `Saved "${fileName}" to your Downloads folder. Your desktop browser cannot auto-attach PDFs into WhatsApp Web — drag or attach the downloaded PDF into the WhatsApp chat.`
        );
        const phone = getCleanPhone();
        const url = phone ? `https://wa.me/${phone}` : `https://wa.me/`;
        window.open(url, '_blank', 'noopener,noreferrer');
      }
    } catch {
      // User cancelled share sheet
    } finally {
      setSharingBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Action Bar */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-3.5 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h2 className="text-lg font-bold text-slate-900">Customer Bill Generator</h2>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
            {bill.invoiceNumber}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Mobile Edit/Preview toggle */}
          <div className="flex xl:hidden rounded-lg border border-slate-200 overflow-hidden">
            <button
              onClick={() => setMobileView('edit')}
              className={`px-3 py-1.5 text-xs font-semibold flex items-center gap-1.5 ${
                mobileView === 'edit' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600'
              }`}
            >
              <Edit3 className="w-3.5 h-3.5" /> Edit
            </button>
            <button
              onClick={() => setMobileView('preview')}
              className={`px-3 py-1.5 text-xs font-semibold flex items-center gap-1.5 ${
                mobileView === 'preview' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600'
              }`}
            >
              <Eye className="w-3.5 h-3.5" /> Preview
            </button>
          </div>

          <button
            onClick={onNewBlankBill}
            className="px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5"
          >
            <FilePlus className="w-4 h-4" />
            New Bill
          </button>

          <button
            onClick={() => {
              setPdfNotice(null);
              setShowWhatsAppModal(true);
            }}
            className="px-3 py-2 rounded-lg border border-emerald-300 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm"
          >
            <Share2 className="w-4 h-4" />
            Share WhatsApp
          </button>

          <button
            onClick={handlePrint}
            className="px-3 py-2 rounded-lg border border-slate-200 bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold flex items-center gap-1.5"
          >
            <Printer className="w-4 h-4" />
            Print / PDF
          </button>

          <button
            onClick={handleSave}
            className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold flex items-center gap-1.5 shadow-sm"
          >
            {savedToast ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
            {savedToast ? 'Bill Saved!' : 'Save Bill'}
          </button>
        </div>
      </div>

      {/* Main Split Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start print-layout-reset">
        {/* LEFT: Bill Editor Form */}
        <div
          className={`no-print xl:col-span-6 space-y-4 ${
            mobileView === 'preview' ? 'hidden xl:block' : 'block'
          }`}
        >
          {/* Bill Meta & Status */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Bill &amp; Event Details
              </span>
              <div className="flex items-center gap-2">
                <label className="text-xs font-medium text-slate-600">Type:</label>
                <select
                  value={bill.status}
                  onChange={(e) => updateField('status', e.target.value as BillStatus)}
                  className="text-xs font-semibold border border-slate-300 rounded-lg px-2.5 py-1 bg-white"
                >
                  <option value="Unpaid">Bill — Unpaid</option>
                  <option value="Partial">Bill — Partial Paid</option>
                  <option value="Paid">Bill — Paid</option>
                  <option value="Quotation">Quotation / Estimate</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Bill Number</label>
                <input
                  type="text"
                  value={bill.invoiceNumber}
                  onChange={(e) => updateField('invoiceNumber', e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Bill Date</label>
                <input
                  type="date"
                  value={bill.createdAt}
                  onChange={(e) => updateField('createdAt', e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Event Date</label>
                <input
                  type="date"
                  value={bill.eventDate}
                  onChange={(e) => updateField('eventDate', e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Customer Name *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Rahul Verma / Sharma Events"
                  value={bill.customerName}
                  onChange={(e) => updateField('customerName', e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Customer Phone
                </label>
                <input
                  type="tel"
                  placeholder="+91 98765 43210"
                  value={bill.customerPhone}
                  onChange={(e) => updateField('customerPhone', e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Event Name</label>
                <input
                  type="text"
                  placeholder="e.g. Sangeet Night / Reception"
                  value={bill.eventName}
                  onChange={(e) => updateField('eventName', e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Event Type</label>
                <select
                  value={bill.eventType}
                  onChange={(e) => updateField('eventType', e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  {EVENT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Event Venue / Address
                </label>
                <input
                  type="text"
                  placeholder="e.g. Garden Lawn, Sector 14"
                  value={bill.eventVenue}
                  onChange={(e) => updateField('eventVenue', e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
            </div>
          </div>

          {/* Quick-Add Sound Equipment */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Quick-Add Sound Gear
              </span>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search gear..."
                  value={gearSearch}
                  onChange={(e) => setGearSearch(e.target.value)}
                  className="pl-8 pr-3 py-1 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pr-1">
              {filteredGear.map((eq) => (
                <button
                  key={eq.id}
                  type="button"
                  onClick={() => addEquipmentItem(eq)}
                  className="text-left px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-amber-50 hover:border-amber-300 transition-colors text-xs"
                >
                  <span className="font-semibold text-slate-800">+ {eq.name}</span>
                  <span className="ml-1.5 text-slate-500">
                    ({formatCurrency(eq.defaultRate, sym)})
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Line Items Editor */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Bill Items ({bill.items.length})
              </span>
              <button
                type="button"
                onClick={addCustomItem}
                className="text-xs font-semibold text-amber-700 hover:text-amber-800 flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add Custom Item
              </button>
            </div>

            <div className="space-y-2.5">
              {bill.items.map((item) => {
                const lineAmount = (item.qty || 0) * (item.days || 1) * (item.rate || 0);
                return (
                  <div
                    key={item.id}
                    className="p-2.5 rounded-lg border border-slate-200 bg-slate-50/70 space-y-2"
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="Equipment or service name"
                        value={item.name}
                        onChange={(e) => updateLineItem(item.id, { name: e.target.value })}
                        className="flex-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                      <button
                        type="button"
                        onClick={() => removeLineItem(item.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded"
                        title="Remove item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 items-center">
                      <div>
                        <label className="block text-[10px] text-slate-500">Qty</label>
                        <input
                          type="number"
                          min={1}
                          value={item.qty}
                          onChange={(e) =>
                            updateLineItem(item.id, { qty: Math.max(0, Number(e.target.value)) })
                          }
                          className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-slate-500">Days/Shifts</label>
                        <input
                          type="number"
                          min={1}
                          value={item.days}
                          onChange={(e) =>
                            updateLineItem(item.id, { days: Math.max(1, Number(e.target.value)) })
                          }
                          className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-slate-500">Rate ({sym})</label>
                        <input
                          type="number"
                          min={0}
                          value={item.rate}
                          onChange={(e) =>
                            updateLineItem(item.id, { rate: Math.max(0, Number(e.target.value)) })
                          }
                          className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-slate-500">Unit</label>
                        <input
                          type="text"
                          value={item.unit}
                          onChange={(e) => updateLineItem(item.id, { unit: e.target.value })}
                          className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                        />
                      </div>
                      <div className="col-span-4 sm:col-span-1 text-right">
                        <div className="text-[10px] text-slate-500">Amount</div>
                        <div className="text-xs font-bold text-slate-900">
                          {formatCurrency(lineAmount, sym)}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Charges, Discount, Tax & Payments */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-3">
            <span className="block text-xs font-bold uppercase tracking-wider text-slate-500">
              Totals, Discount &amp; Payment
            </span>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Discount Type
                </label>
                <select
                  value={bill.discountType}
                  onChange={(e) =>
                    updateField('discountType', e.target.value as 'flat' | 'percent')
                  }
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm bg-white"
                >
                  <option value="flat">Flat ({sym})</option>
                  <option value="percent">Percent (%)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Discount Value
                </label>
                <input
                  type="number"
                  min={0}
                  value={bill.discountValue}
                  onChange={(e) => updateField('discountValue', Math.max(0, Number(e.target.value)))}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Transport / Setup ({sym})
                </label>
                <input
                  type="number"
                  min={0}
                  value={bill.transportCharge}
                  onChange={(e) =>
                    updateField('transportCharge', Math.max(0, Number(e.target.value)))
                  }
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">GST / Tax (%)</label>
                <select
                  value={bill.taxPercent}
                  onChange={(e) => updateField('taxPercent', Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm bg-white"
                >
                  <option value={0}>0% (No Tax)</option>
                  <option value={5}>5% GST</option>
                  <option value={12}>12% GST</option>
                  <option value={18}>18% GST</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Advance / Paid ({sym})
                </label>
                <input
                  type="number"
                  min={0}
                  value={bill.advancePaid}
                  onChange={(e) => updateField('advancePaid', Math.max(0, Number(e.target.value)))}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-semibold text-emerald-700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Payment Mode
                </label>
                <select
                  value={bill.paymentMode}
                  onChange={(e) => updateField('paymentMode', e.target.value as PaymentMode)}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm bg-white"
                >
                  <option value="Cash">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Card">Card</option>
                  <option value="Mixed">Mixed</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Customer Notes (Printed on Bill)
                </label>
                <textarea
                  rows={2}
                  value={bill.notes}
                  onChange={(e) => updateField('notes', e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-amber-700 mb-1">
                  Internal Notes (Self Copy Only)
                </label>
                <textarea
                  rows={2}
                  placeholder="Private notes: crew instructions, cable count, etc."
                  value={bill.internalNotes}
                  onChange={(e) => updateField('internalNotes', e.target.value)}
                  className="w-full rounded-lg border border-amber-300 bg-amber-50/40 px-2.5 py-1.5 text-xs"
                />
              </div>
            </div>

            {/* Live Profit Summary Strip */}
            <div className="p-3 rounded-lg bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-amber-400" />
                <span>
                  Grand Total: <strong>{formatCurrency(totals.grandTotal, sym)}</strong>
                </span>
                <span className="text-slate-400">|</span>
                <span>
                  Balance Due:{' '}
                  <strong className={totals.balanceDue > 0 ? 'text-rose-400' : 'text-emerald-400'}>
                    {formatCurrency(totals.balanceDue, sym)}
                  </strong>
                </span>
              </div>
              <div>
                Est. Net Profit:{' '}
                <strong className={netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                  {formatCurrency(netProfit, sym)}
                </strong>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT: Live Printable Invoice Preview */}
        <div
          className={`xl:col-span-6 space-y-3 print:block print-layout-reset ${
            mobileView === 'edit' ? 'hidden xl:block' : 'block'
          }`}
        >
          <div className="no-print flex items-center justify-between bg-white border border-slate-200 rounded-xl px-4 py-2.5 shadow-sm">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Live Print Preview (A4)
            </span>
            <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-100">
              <button
                type="button"
                onClick={() => setCopyMode('customer')}
                className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                  copyMode === 'customer'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Customer Copy
              </button>
              <button
                type="button"
                onClick={() => setCopyMode('self')}
                className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                  copyMode === 'self'
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Self / Internal Copy
              </button>
            </div>
          </div>

          <InvoicePreview
            bill={bill}
            profile={profile}
            copyMode={copyMode}
            linkedLabour={linkedLabour}
            linkedExpenses={linkedExpenses}
          />
        </div>
      </div>

      {/* Share on WhatsApp Modal */}
      {showWhatsAppModal && (
        <div className="no-print fixed inset-0 bg-slate-950/55 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl max-w-md w-full p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-emerald-700 font-bold text-base">
                <MessageCircle className="w-5 h-5" />
                <span>Share Bill on WhatsApp</span>
              </div>
              <button
                type="button"
                onClick={() => setShowWhatsAppModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1">
              <div>
                <span className="font-semibold text-slate-800">Bill:</span> {bill.invoiceNumber} (
                {copyMode === 'self' ? 'Self Copy' : 'Customer Copy'})
              </div>
              <div>
                <span className="font-semibold text-slate-800">Customer:</span>{' '}
                {bill.customerName || 'Not specified'}
                {bill.customerPhone ? ` • ${bill.customerPhone}` : ' (No phone — will let you pick contact)'}
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                disabled={sharingBusy}
                onClick={handleDirectSharePdf}
                className="w-full px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm disabled:opacity-60"
              >
                <Share2 className="w-4 h-4" />
                Share PDF Directly in WhatsApp
              </button>

              <button
                type="button"
                disabled={sharingBusy}
                onClick={() => handleOpenWhatsAppChat(true)}
                className="w-full px-4 py-2.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <MessageCircle className="w-4 h-4" />
                Download PDF &amp; Open WhatsApp Chat
              </button>

              <button
                type="button"
                disabled={sharingBusy}
                onClick={handleDownloadPdf}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                Save PDF Copy Only
              </button>
            </div>

            {pdfNotice && (
              <div className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-3 leading-snug">
                {pdfNotice}
              </div>
            )}

            <p className="text-[11px] text-slate-400 leading-snug">
              On mobile &amp; supported browsers, &ldquo;Share PDF Directly in WhatsApp&rdquo;
              attaches the PDF file straight into WhatsApp. On desktop browsers where direct file
              sharing isn&apos;t supported by WhatsApp Web, it downloads the PDF and opens the
              customer&apos;s chat (with no text) so you can drop the PDF in.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
