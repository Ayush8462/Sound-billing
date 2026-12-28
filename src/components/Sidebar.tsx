import React from 'react';
import {
  FilePlus2,
  FileText,
  BookOpenCheck,
  Users,
  Speaker,
  LayoutDashboard,
  Settings,
  Volume2,
  X,
} from 'lucide-react';
import type { ActiveTab } from '../types';

interface SidebarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  businessName: string;
  unpaidBillsCount: number;
  pendingLabourCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  businessName,
  unpaidBillsCount,
  pendingLabourCount,
  mobileOpen,
  onCloseMobile,
}) => {
  const navItems: {
    id: ActiveTab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
    highlight?: boolean;
  }[] = [
    {
      id: 'builder',
      label: 'Create Customer Bill',
      icon: <FilePlus2 className="w-4 h-4" />,
      highlight: true,
    },
    {
      id: 'bills',
      label: 'Saved Bills & Invoices',
      icon: <FileText className="w-4 h-4" />,
      badge: unpaidBillsCount > 0 ? unpaidBillsCount : undefined,
    },
    {
      id: 'tally',
      label: 'Tally & Profit Ledger',
      icon: <BookOpenCheck className="w-4 h-4" />,
    },
    {
      id: 'labour',
      label: 'Labour & Crew Fees',
      icon: <Users className="w-4 h-4" />,
      badge: pendingLabourCount > 0 ? pendingLabourCount : undefined,
    },
    {
      id: 'equipment',
      label: 'Sound Gear & Rates',
      icon: <Speaker className="w-4 h-4" />,
    },
    {
      id: 'dashboard',
      label: 'Business Overview',
      icon: <LayoutDashboard className="w-4 h-4" />,
    },
    {
      id: 'settings',
      label: 'Business & Backup',
      icon: <Settings className="w-4 h-4" />,
    },
  ];

  const handleSelect = (id: ActiveTab) => {
    onSelectTab(id);
    onCloseMobile();
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-slate-950/60 z-40 lg:hidden no-print"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`no-print fixed lg:static inset-y-0 left-0 z-50 w-64 bg-slate-900 text-slate-100 flex flex-col border-r border-slate-800 transition-transform duration-200 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center shrink-0 shadow-lg shadow-orange-950/40">
              <Volume2 className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold tracking-tight text-white truncate">
                {businessName || 'SoundLedger Pro'}
              </div>
              <div className="text-[11px] text-slate-400">Billing &amp; Tally System</div>
            </div>
          </div>
          <button
            onClick={onCloseMobile}
            className="lg:hidden p-1 text-slate-400 hover:text-white"
            aria-label="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleSelect(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? item.highlight
                      ? 'bg-amber-500 text-slate-950 shadow-sm'
                      : 'bg-slate-800 text-white'
                    : item.highlight
                    ? 'bg-amber-500/15 text-amber-300 hover:bg-amber-500/25'
                    : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                      isActive
                        ? 'bg-slate-900 text-white'
                        : 'bg-rose-500/20 text-rose-300'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 text-[11px] text-slate-400">
          <div className="flex items-center justify-between">
            <span>Auto-saved locally</span>
            <span className="inline-flex items-center gap-1 text-emerald-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              Ready
            </span>
          </div>
        </div>
      </aside>
    </>
  );
};
