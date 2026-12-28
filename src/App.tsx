import { useState, useMemo } from 'react';
import { Menu, Volume2 } from 'lucide-react';
import type { ActiveTab, CustomerBill } from './types';
import { useAppStore } from './hooks/useAppStore';
import { uid } from './utils/format';
import { Sidebar } from './components/Sidebar';
import { BillBuilder } from './components/BillBuilder';
import { BillsList } from './components/BillsList';
import { TallyLedger } from './components/TallyLedger';
import { LabourTracker } from './components/LabourTracker';
import { EquipmentCatalog } from './components/EquipmentCatalog';
import { Dashboard } from './components/Dashboard';
import { SettingsView } from './components/SettingsView';

export function App() {
  const {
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
  } = useAppStore();

  const [activeTab, setActiveTab] = useState<ActiveTab>('builder');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [draftBill, setDraftBill] = useState<CustomerBill>(() => createBlankBill());

  const unpaidBillsCount = useMemo(
    () => data.bills.filter((b) => b.status === 'Unpaid' || b.status === 'Partial').length,
    [data.bills]
  );

  const pendingLabourCount = useMemo(
    () => data.labour.filter((l) => l.status === 'Pending').length,
    [data.labour]
  );

  const linkedLabour = useMemo(
    () => data.labour.filter((l) => l.billId === draftBill.id),
    [data.labour, draftBill.id]
  );

  const linkedExpenses = useMemo(
    () => data.expenses.filter((e) => e.billId === draftBill.id),
    [data.expenses, draftBill.id]
  );

  const handleNewBill = () => {
    setDraftBill(createBlankBill());
    setActiveTab('builder');
  };

  const handleEditBill = (bill: CustomerBill) => {
    setDraftBill(bill);
    setActiveTab('builder');
  };

  const handleDuplicateBill = (bill: CustomerBill) => {
    const today = new Date().toISOString().slice(0, 10);
    const copy: CustomerBill = {
      ...bill,
      id: uid('bill'),
      invoiceNumber: `${data.profile.invoicePrefix}${data.profile.nextInvoiceNumber}`,
      createdAt: today,
      updatedAt: today,
      status: 'Unpaid',
      advancePaid: 0,
      items: bill.items.map((it) => ({ ...it, id: uid('li') })),
    };
    setDraftBill(copy);
    setActiveTab('builder');
  };

  return (
    <div className="min-h-screen flex bg-slate-100 text-slate-900 print-layout-reset">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        businessName={data.profile.businessName}
        unpaidBillsCount={unpaidBillsCount}
        pendingLabourCount={pendingLabourCount}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0 print-layout-reset">
        {/* Mobile Header */}
        <header className="no-print lg:hidden bg-slate-900 text-white px-4 py-3 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <Volume2 className="w-5 h-5 text-amber-400" />
            <span className="font-bold text-sm truncate">{data.profile.businessName}</span>
          </div>
          <button
            onClick={() => setMobileOpen(true)}
            className="p-1.5 rounded-lg hover:bg-slate-800"
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>
        </header>

        {/* Main Content */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto print-layout-reset">
          {activeTab === 'builder' && (
            <BillBuilder
              bill={draftBill}
              onChangeBill={setDraftBill}
              onSaveBill={saveBill}
              onNewBlankBill={handleNewBill}
              equipment={data.equipment}
              profile={data.profile}
              linkedLabour={linkedLabour}
              linkedExpenses={linkedExpenses}
            />
          )}

          {activeTab === 'bills' && (
            <BillsList
              bills={data.bills}
              profile={data.profile}
              onEditBill={handleEditBill}
              onDuplicateBill={handleDuplicateBill}
              onDeleteBill={deleteBill}
              onSaveBill={saveBill}
              onNewBill={handleNewBill}
            />
          )}

          {activeTab === 'tally' && (
            <TallyLedger
              bills={data.bills}
              labour={data.labour}
              expenses={data.expenses}
              profile={data.profile}
              onSaveExpense={saveExpense}
              onDeleteExpense={deleteExpense}
            />
          )}

          {activeTab === 'labour' && (
            <LabourTracker
              labour={data.labour}
              bills={data.bills}
              profile={data.profile}
              onSaveLabour={saveLabour}
              onDeleteLabour={deleteLabour}
            />
          )}

          {activeTab === 'equipment' && (
            <EquipmentCatalog
              equipment={data.equipment}
              profile={data.profile}
              onSaveEquipment={saveEquipment}
              onDeleteEquipment={deleteEquipment}
            />
          )}

          {activeTab === 'dashboard' && (
            <Dashboard
              bills={data.bills}
              labour={data.labour}
              expenses={data.expenses}
              profile={data.profile}
              onNewBill={handleNewBill}
              onEditBill={handleEditBill}
              onNavigate={setActiveTab}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              data={data}
              onUpdateProfile={updateProfile}
              onImportData={importData}
              onResetDemo={resetToDemo}
              onClearTransactions={clearAllTransactions}
            />
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
