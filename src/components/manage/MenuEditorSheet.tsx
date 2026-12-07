"use client";

import { useState } from "react";
import { Plus, Trash2, Utensils, Check } from "lucide-react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import type { MenuItem, Place } from "@/lib/types";
import { formatRupiah } from "@/lib/utils";
import { useAppStore, useToast } from "@/store/app-store";

interface MenuEditorSheetProps {
  open: boolean;
  onClose: () => void;
  place: Place;
}

export function MenuEditorSheet({ open, onClose, place }: MenuEditorSheetProps) {
  const updateMenu = useAppStore((s) => s.updateMenu);
  const toast = useToast((s) => s.show);

  const [menu, setMenu] = useState<MenuItem[]>(place.menu);
  const [newItemName, setNewItemName] = useState("");
  const [newItemPrice, setNewItemPrice] = useState("");
  const [newItemGroup, setNewItemGroup] = useState("Kopi");
  const [saving, setSaving] = useState(false);

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemName.trim() || !newItemPrice) return;
    const priceNum = Math.max(0, parseInt(newItemPrice.replace(/\D/g, ""), 10) || 0);

    const item: MenuItem = {
      name: newItemName.trim(),
      price: priceNum,
      group: newItemGroup.trim() || "Menu",
    };

    setMenu((prev) => [...prev, item]);
    setNewItemName("");
    setNewItemPrice("");
  };

  const handleRemoveItem = (index: number) => {
    setMenu((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    setSaving(true);
    const ok = await updateMenu(place.id, menu);
    setSaving(false);
    if (ok) {
      toast("Menu & harga berhasil diperbarui", "success");
      onClose();
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Kelola Menu & Harga"
      subtitle={place.name}
      footer={
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-2xl border border-slate-200 dark:border-slate-800 py-3.5 text-sm font-bold text-slate-700 dark:text-slate-300 transition hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="flex-[1.5] flex items-center justify-center gap-1.5 rounded-2xl bg-brand-600 dark:bg-blue-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-brand-600/30 transition hover:bg-brand-700 dark:hover:bg-blue-700 active:scale-[0.98] disabled:opacity-60"
          >
            <Check className="h-4 w-4" />
            {saving ? "Menyimpan..." : "Simpan Perubahan"}
          </button>
        </div>
      }
    >
      <div className="space-y-6 pt-1">
        {/* Form add item */}
        <section className="rounded-2xl bg-slate-50 dark:bg-[#121319] p-4 ring-1 ring-slate-200 dark:ring-slate-800">
          <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
            <Utensils className="h-3.5 w-3.5 text-brand-600 dark:text-blue-400" />
            Tambah Menu Baru
          </h3>
          <form onSubmit={handleAddItem} className="mt-3 space-y-2.5">
            <div>
              <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Nama Menu</label>
              <input
                type="text"
                value={newItemName}
                onChange={(e) => setNewItemName(e.target.value)}
                placeholder="Contoh: Es Kopi Susu Aren"
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c0d12] px-3 py-2 text-sm text-slate-800 dark:text-white outline-none focus:border-brand-500 dark:focus:border-blue-500 focus:ring-2 focus:ring-brand-500/20"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Kategori / Grup</label>
                <input
                  type="text"
                  value={newItemGroup}
                  onChange={(e) => setNewItemGroup(e.target.value)}
                  placeholder="Kopi, Makanan, dsb"
                  className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c0d12] px-3 py-2 text-sm text-slate-800 dark:text-white outline-none focus:border-brand-500 dark:focus:border-blue-500 focus:ring-2 focus:ring-brand-500/20"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Harga (Rp)</label>
                <input
                  type="number"
                  value={newItemPrice}
                  onChange={(e) => setNewItemPrice(e.target.value)}
                  placeholder="25000"
                  min="0"
                  step="1000"
                  className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c0d12] px-3 py-2 text-sm text-slate-800 dark:text-white outline-none focus:border-brand-500 dark:focus:border-blue-500 focus:ring-2 focus:ring-brand-500/20"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={!newItemName.trim() || !newItemPrice}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 dark:bg-blue-600 py-2.5 text-xs font-bold text-white transition hover:bg-slate-800 dark:hover:bg-blue-700 disabled:opacity-40"
            >
              <Plus className="h-4 w-4" />
              Tambahkan ke Daftar Menu
            </button>
          </form>
        </section>

        {/* Current menu list */}
        <section>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Daftar Menu ({menu.length})</h3>
            <span className="text-xs text-slate-400">Harga transparan untuk pengunjung</span>
          </div>

          {menu.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 p-4 text-center text-xs text-slate-400">
              Belum ada menu yang didaftarkan.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c0d12]">
              {menu.map((item, idx) => (
                <li key={`${item.name}-${idx}`} className="flex items-center justify-between p-3">
                  <div className="min-w-0 flex-1 pr-2">
                    <p className="line-clamp-1 text-sm font-bold text-slate-900 dark:text-white">{item.name}</p>
                    <p className="text-xs text-slate-400">
                      {item.group ?? "Menu"} ·{" "}
                      <span className="font-semibold text-brand-600 dark:text-blue-400">
                        {item.price === 0 ? "Gratis" : formatRupiah(item.price)}
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveItem(idx)}
                    className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
                    aria-label={`Hapus ${item.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </BottomSheet>
  );
}
