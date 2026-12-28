import React, { useState, useMemo } from 'react';
import { Plus, Edit, Trash2, Search } from 'lucide-react';
import type { BusinessProfile, EquipmentCategory, EquipmentItem } from '../types';
import { formatCurrency, uid } from '../utils/format';

interface EquipmentCatalogProps {
  equipment: EquipmentItem[];
  profile: BusinessProfile;
  onSaveEquipment: (item: EquipmentItem) => void;
  onDeleteEquipment: (id: string) => void;
}

const CATEGORIES: EquipmentCategory[] = [
  'Speakers & Bass',
  'Mixers & Consoles',
  'Microphones',
  'Amplifiers & Power',
  'Lighting & FX',
  'DJ & Crew',
  'Cables & Rigging',
  'Transport',
];

export const EquipmentCatalog: React.FC<EquipmentCatalogProps> = ({
  equipment,
  profile,
  onSaveEquipment,
  onDeleteEquipment,
}) => {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<EquipmentCategory | 'All'>('All');
  const [editing, setEditing] = useState<EquipmentItem | null>(null);

  const sym = profile.currencySymbol || '₹';

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return equipment.filter((e) => {
      if (catFilter !== 'All' && e.category !== catFilter) return false;
      if (!q) return true;
      return e.name.toLowerCase().includes(q) || e.category.toLowerCase().includes(q);
    });
  }, [equipment, search, catFilter]);

  const openNew = () => {
    setEditing({
      id: uid('eq'),
      name: '',
      category: 'Speakers & Bass',
      unit: 'Pair',
      defaultRate: 2000,
      stockQty: 2,
      notes: '',
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.name.trim()) return;
    onSaveEquipment(editing);
    setEditing(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Sound Gear &amp; Rate Card</h2>
          <p className="text-xs text-slate-500">
            Manage your speakers, mixers, mics, and daily rental rates for 1-click billing
          </p>
        </div>
        <button
          onClick={openNew}
          className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold flex items-center gap-1.5 shadow-sm"
        >
          <Plus className="w-4 h-4" /> Add Equipment
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search speakers, mics, mixers..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value as EquipmentCategory | 'All')}
          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold bg-white"
        >
          <option value="All">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {filtered.map((item) => (
          <div
            key={item.id}
            className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col justify-between gap-3"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <span className="inline-block px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-bold uppercase tracking-wider">
                  {item.category}
                </span>
                <span className="text-xs font-semibold text-slate-500">
                  Stock: {item.stockQty}
                </span>
              </div>
              <h3 className="text-sm font-bold text-slate-900 mt-2">{item.name}</h3>
              {item.notes && <p className="text-xs text-slate-500 mt-1">{item.notes}</p>}
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <div>
                <span className="text-base font-extrabold text-slate-900">
                  {formatCurrency(item.defaultRate, sym)}
                </span>
                <span className="text-xs text-slate-500"> / {item.unit}</span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setEditing(item)}
                  className="p-1.5 rounded hover:bg-slate-100 text-slate-600"
                  title="Edit"
                >
                  <Edit className="w-4 h-4" />
                </button>
                <button
                  onClick={() => onDeleteEquipment(item.id)}
                  className="p-1.5 rounded hover:bg-rose-50 text-slate-400 hover:text-rose-600"
                  title="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add/Edit Modal */}
      {editing && (
        <div className="fixed inset-0 bg-slate-950/50 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="bg-white rounded-xl border border-slate-200 shadow-xl max-w-md w-full p-5 space-y-3"
          >
            <h3 className="text-base font-bold text-slate-900">Sound Equipment Details</h3>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Equipment / Service Name *
              </label>
              <input
                type="text"
                required
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Category</label>
                <select
                  value={editing.category}
                  onChange={(e) =>
                    setEditing({ ...editing, category: e.target.value as EquipmentCategory })
                  }
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm bg-white"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Unit</label>
                <input
                  type="text"
                  placeholder="Pair / Set / Piece"
                  value={editing.unit}
                  onChange={(e) => setEditing({ ...editing, unit: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Default Rate ({sym})
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  value={editing.defaultRate}
                  onChange={(e) =>
                    setEditing({ ...editing, defaultRate: Number(e.target.value) })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Stock Qty</label>
                <input
                  type="number"
                  min={0}
                  value={editing.stockQty}
                  onChange={(e) => setEditing({ ...editing, stockQty: Number(e.target.value) })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Notes (Optional)
              </label>
              <input
                type="text"
                value={editing.notes || ''}
                onChange={(e) => setEditing({ ...editing, notes: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold"
              >
                Save Equipment
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
