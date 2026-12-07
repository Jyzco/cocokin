"use client";

import { useState } from "react";
import {
  Building2,
  Clock,
  DollarSign,
  Image as ImageIcon,
  MapPin,
  Plus,
  Trash2,
  Utensils,
  CheckCircle2,
} from "lucide-react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Chip } from "@/components/ui/Chip";
import {
  ACTIVITIES,
  ATMOSPHERES,
  CATEGORIES,
  FACILITIES,
} from "@/lib/constants";
import type {
  Activity,
  Atmosphere,
  Category,
  CrowdLevel,
  Facility,
  MenuItem,
  Place,
} from "@/lib/types";
import { formatRupiah, formatRupiahShort } from "@/lib/utils";
import { useAppStore, useToast, type NewPlaceInput } from "@/store/app-store";

interface NewPlaceSheetProps {
  open: boolean;
  onClose: () => void;
  editingPlace?: Place | null;
}

const AREA_PRESETS = [
  { area: "Blok M", lat: -6.2443, lng: 106.8004 },
  { area: "Senopati", lat: -6.2335, lng: 106.8125 },
  { area: "Kemang", lat: -6.275, lng: 106.816 },
  { area: "Tebet", lat: -6.23, lng: 106.85 },
  { area: "Cipete", lat: -6.278, lng: 106.798 },
  { area: "SCBD", lat: -6.225, lng: 106.808 },
];

const PHOTO_PRESETS = [
  {
    label: "Aesthetic Cafe",
    url: "https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=900&q=70",
  },
  {
    label: "Cozy Lounge",
    url: "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=900&q=70",
  },
  {
    label: "Outdoor Garden",
    url: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=900&q=70",
  },
  {
    label: "Noodle & Resto",
    url: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=900&q=70",
  },
  {
    label: "Chill Hangout",
    url: "https://images.unsplash.com/photo-1528605248644-14dd04022da1?auto=format&fit=crop&w=900&q=70",
  },
];

const VIDEO_PRESETS = [
  { label: "Tanpa Video", url: "" },
  {
    label: "Cafe & Coffee",
    url: "https://assets.mixkit.co/videos/preview/mixkit-coffee-cup-on-a-table-in-a-cafe-43187-large.mp4",
  },
  {
    label: "Hangout Crowd",
    url: "https://assets.mixkit.co/videos/preview/mixkit-people-in-a-busy-coffee-shop-43186-large.mp4",
  },
  {
    label: "Cocktail Lounge",
    url: "https://assets.mixkit.co/videos/preview/mixkit-cocktails-being-served-at-a-bar-43183-large.mp4",
  },
];

export function NewPlaceSheet({ open, onClose, editingPlace }: NewPlaceSheetProps) {
  const submitPlace = useAppStore((s) => s.submitPlace);
  const editPlace = useAppStore((s) => s.editPlace);
  const ownerName = useAppStore((s) => s.ownerName);
  const toast = useToast((s) => s.show);
  const isEditing = Boolean(editingPlace);
  const [submitting, setSubmitting] = useState(false);

  // Form states
  const [name, setName] = useState(editingPlace?.name ?? "");
  const [category, setCategory] = useState<Category>(editingPlace?.category ?? "cafe");
  const [description, setDescription] = useState(editingPlace?.description ?? "");
  const [area, setArea] = useState(editingPlace?.area ?? AREA_PRESETS[0].area);
  const [address, setAddress] = useState(editingPlace?.address ?? "");
  const [coords, setCoords] = useState(
    editingPlace?.coords ?? { lat: AREA_PRESETS[0].lat, lng: AREA_PRESETS[0].lng }
  );

  const [priceMin, setPriceMin] = useState(editingPlace?.priceMin ?? 25_000);
  const [priceMax, setPriceMax] = useState(editingPlace?.priceMax ?? 65_000);

  const [openTime, setOpenTime] = useState(editingPlace?.openHours.open ?? "09:00");
  const [closeTime, setCloseTime] = useState(editingPlace?.openHours.close ?? "22:00");

  const [atmospheres, setAtmospheres] = useState<Atmosphere[]>(
    editingPlace?.atmospheres ?? ["cozy", "work-friendly"]
  );
  const [facilities, setFacilities] = useState<Facility[]>(
    editingPlace?.facilities ?? ["ac", "wifi", "colokan"]
  );
  const [activities, setActivities] = useState<Activity[]>(
    editingPlace?.activities ?? ["kerja", "nongkrong"]
  );
  const crowdLevel: CrowdLevel = editingPlace?.crowdLevel ?? "low";

  const [imageUrl, setImageUrl] = useState(editingPlace?.images[0] ?? PHOTO_PRESETS[0].url);
  const [videoUrl, setVideoUrl] = useState(editingPlace?.videoUrl ?? VIDEO_PRESETS[1].url);

  const [menuItems, setMenuItems] = useState<MenuItem[]>(
    editingPlace?.menu ?? [
      { name: "Signature Coffee", price: 28_000, group: "Kopi" },
      { name: "Croissant / Pastry", price: 32_000, group: "Camilan" },
    ]
  );

  const [newMenuName, setNewMenuName] = useState("");
  const [newMenuPrice, setNewMenuPrice] = useState("");
  const [newMenuGroup, setNewMenuGroup] = useState("Kopi");

  const toggleAtmosphere = (val: Atmosphere) => {
    setAtmospheres((prev) =>
      prev.includes(val) ? prev.filter((x) => x !== val) : [...prev, val]
    );
  };

  const toggleFacility = (val: Facility) => {
    setFacilities((prev) =>
      prev.includes(val) ? prev.filter((x) => x !== val) : [...prev, val]
    );
  };

  const toggleActivity = (val: Activity) => {
    setActivities((prev) =>
      prev.includes(val) ? prev.filter((x) => x !== val) : [...prev, val]
    );
  };

  const handleSelectArea = (preset: (typeof AREA_PRESETS)[number]) => {
    setArea(preset.area);
    setCoords({ lat: preset.lat, lng: preset.lng });
  };

  const handleAddMenuItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMenuName.trim() || !newMenuPrice) return;
    const priceNum = Math.max(0, parseInt(newMenuPrice.replace(/\D/g, ""), 10) || 0);
    setMenuItems((prev) => [
      ...prev,
      { name: newMenuName.trim(), price: priceNum, group: newMenuGroup.trim() || "Menu" },
    ]);
    setNewMenuName("");
    setNewMenuPrice("");
  };

  const handleRemoveMenuItem = (index: number) => {
    setMenuItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast("Nama tempat wajib diisi", "error");
      return;
    }
    if (!address.trim()) {
      toast("Alamat lengkap wajib diisi", "error");
      return;
    }
    if (priceMin > priceMax) {
      toast("Harga minimum tidak boleh melebihi harga maksimum", "error");
      return;
    }

    setSubmitting(true);
    try {
      if (editingPlace) {
        const ok = await editPlace(editingPlace.id, {
          name: name.trim(),
          category,
          description: description.trim() || `${name} adalah tempat yang nyaman di area ${area}.`,
          address: address.trim(),
          area,
          coords,
          priceMin,
          priceMax,
          atmospheres,
          facilities,
          activities,
          openHours: { open: openTime, close: closeTime },
          images: [imageUrl, ...editingPlace.images.slice(1)].filter(Boolean),
          videoUrl: videoUrl.trim() || undefined,
          resubmit: editingPlace.verification === "rejected",
        });
        if (ok) {
          toast(
            editingPlace.verification === "rejected"
              ? "Perubahan disimpan & diajukan ulang untuk verifikasi!"
              : "Perubahan tempat berhasil disimpan!",
            "success"
          );
          onClose();
        }
        return;
      }

      const payload: NewPlaceInput = {
        name: name.trim(),
        category,
        description: description.trim() || `${name} adalah tempat yang nyaman di area ${area}.`,
        address: address.trim(),
        area,
        coords,
        priceMin,
        priceMax,
        atmospheres,
        facilities,
        activities,
        crowdLevel,
        openHours: { open: openTime, close: closeTime },
        images: [imageUrl],
        videoUrl: videoUrl.trim() || undefined,
        menu: menuItems,
        ownerName: ownerName || "Pemilik Tempat",
      };

      const createdId = await submitPlace(payload);
      if (createdId) {
        toast("Tempat berhasil diajukan! Menunggu verifikasi kurator CocokIn 🎉", "success");
        onClose();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={isEditing ? "Edit Informasi Tempat" : "Daftarkan Tempat Baru"}
      subtitle={
        editingPlace?.verification === "rejected"
          ? "Perbaiki catatan kurator lalu ajukan ulang verifikasi"
          : isEditing
          ? editingPlace?.name
          : "Jadikan tempatmu mudah ditemukan pengunjung yang tepat"
      }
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
            disabled={submitting}
            onClick={handleSubmit}
            className="flex-[1.8] flex items-center justify-center gap-1.5 rounded-2xl bg-brand-600 dark:bg-blue-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-brand-600/30 transition hover:bg-brand-700 dark:hover:bg-blue-700 active:scale-[0.98] disabled:opacity-60"
          >
            <CheckCircle2 className="h-4 w-4" />
            {submitting
              ? "Menyimpan..."
              : editingPlace?.verification === "rejected"
              ? "Simpan & Ajukan Ulang"
              : isEditing
              ? "Simpan Perubahan"
              : "Ajukan Tempat"}
          </button>
        </div>
      }
    >
      <div className="space-y-6 pt-1">
        {/* Info dasar */}
        <section className="space-y-3">
          <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
            <Building2 className="h-3.5 w-3.5 text-brand-600 dark:text-blue-400" />
            Informasi Dasar
          </h3>

          <div>
            <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Nama Tempat *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Kopi Titik Temu Senopati"
              className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121319] px-3.5 py-2.5 text-sm text-slate-800 dark:text-white outline-none focus:border-brand-500 dark:focus:border-blue-500 focus:ring-2 focus:ring-brand-500/20"
            />
          </div>

          <div>
            <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Kategori</label>
            <div className="mt-1 grid grid-cols-5 gap-1.5">
              {CATEGORIES.map(({ value, label, icon: Icon }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setCategory(value)}
                  className={`flex flex-col items-center gap-1 rounded-xl border py-2 text-[10px] font-semibold transition ${
                    category === value
                      ? "border-brand-600 dark:border-blue-500 bg-brand-50 dark:bg-blue-950/60 text-brand-700 dark:text-blue-300"
                      : "border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Deskripsi Singkat</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              placeholder="Ceritakan keistimewaan tempat, suasana, atau menu andalanmu..."
              className="mt-1 w-full resize-none rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121319] px-3.5 py-2 text-sm text-slate-800 dark:text-white outline-none focus:border-brand-500 dark:focus:border-blue-500 focus:ring-2 focus:ring-brand-500/20"
            />
          </div>
        </section>

        {/* Lokasi */}
        <section className="space-y-3">
          <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
            <MapPin className="h-3.5 w-3.5 text-brand-600 dark:text-blue-400" />
            Area & Lokasi
          </h3>

          <div>
            <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Pilih Area Cepat</label>
            <div className="no-scrollbar mt-1 flex gap-1.5 overflow-x-auto pb-1">
              {AREA_PRESETS.map((preset) => (
                <button
                  key={preset.area}
                  type="button"
                  onClick={() => handleSelectArea(preset)}
                  className={`rounded-full border px-3 py-1 text-xs font-semibold whitespace-nowrap transition ${
                    area === preset.area
                      ? "border-brand-600 bg-brand-600 dark:bg-blue-600 dark:border-blue-600 text-white"
                      : "border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700"
                  }`}
                >
                  {preset.area}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Alamat Lengkap *</label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Contoh: Jl. Senopati No. 45, Kebayoran Baru"
              className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121319] px-3.5 py-2.5 text-sm text-slate-800 dark:text-white outline-none focus:border-brand-500 dark:focus:border-blue-500 focus:ring-2 focus:ring-brand-500/20"
            />
          </div>
        </section>

        {/* Harga & Jam buka */}
        <section className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="flex items-center gap-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <DollarSign className="h-3 w-3 text-brand-600 dark:text-blue-400" /> Harga Min / Orang
              </label>
              <input
                type="number"
                value={priceMin}
                step={5000}
                min={0}
                onChange={(e) => setPriceMin(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121319] px-3 py-2 text-sm font-bold text-slate-800 dark:text-white outline-none focus:border-brand-500 dark:focus:border-blue-500"
              />
            </div>
            <div>
              <label className="flex items-center gap-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <DollarSign className="h-3 w-3 text-brand-600 dark:text-blue-400" /> Harga Maks / Orang
              </label>
              <input
                type="number"
                value={priceMax}
                step={5000}
                min={0}
                onChange={(e) => setPriceMax(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121319] px-3 py-2 text-sm font-bold text-slate-800 dark:text-white outline-none focus:border-brand-500 dark:focus:border-blue-500"
              />
            </div>
          </div>
          <p className="text-right text-[11px] font-semibold text-brand-600 dark:text-blue-400">
            Rentang perkiraan: {formatRupiahShort(priceMin)} – {formatRupiahShort(priceMax)}
          </p>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="flex items-center gap-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <Clock className="h-3 w-3 text-brand-600 dark:text-blue-400" /> Jam Buka
              </label>
              <input
                type="time"
                value={openTime}
                onChange={(e) => setOpenTime(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121319] px-3 py-2 text-sm font-medium text-slate-800 dark:text-white outline-none focus:border-brand-500 dark:focus:border-blue-500"
              />
            </div>
            <div>
              <label className="flex items-center gap-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <Clock className="h-3 w-3 text-brand-600 dark:text-blue-400" /> Jam Tutup
              </label>
              <input
                type="time"
                value={closeTime}
                onChange={(e) => setCloseTime(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121319] px-3 py-2 text-sm font-medium text-slate-800 dark:text-white outline-none focus:border-brand-500 dark:focus:border-blue-500"
              />
            </div>
          </div>
        </section>

        {/* Suasana */}
        <section>
          <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Suasana Tempat</label>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {ATMOSPHERES.map(({ value, label, emoji }) => (
              <Chip
                key={value}
                size="sm"
                selected={atmospheres.includes(value)}
                onClick={() => toggleAtmosphere(value)}
                icon={<span className="text-xs">{emoji}</span>}
              >
                {label}
              </Chip>
            ))}
          </div>
        </section>

        {/* Fasilitas */}
        <section>
          <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Fasilitas Tersedia</label>
          <div className="mt-1.5 grid grid-cols-3 gap-1.5">
            {FACILITIES.map(({ value, label, icon: Icon }) => {
              const active = facilities.includes(value);
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => toggleFacility(value)}
                  className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-semibold transition ${
                    active
                      ? "border-brand-600 dark:border-blue-500 bg-brand-50 dark:bg-blue-950/60 text-brand-700 dark:text-blue-300"
                      : "border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Aktivitas */}
        <section>
          <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Cocok Untuk Aktivitas</label>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {ACTIVITIES.map(({ value, label, icon: Icon }) => (
              <Chip
                key={value}
                size="sm"
                selected={activities.includes(value)}
                onClick={() => toggleActivity(value)}
                icon={<Icon className="h-3.5 w-3.5" />}
              >
                {label}
              </Chip>
            ))}
          </div>
        </section>

        {/* Foto */}
        <section className="space-y-2">
          <label className="flex items-center gap-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            <ImageIcon className="h-3 w-3 text-brand-600 dark:text-blue-400" /> Foto Utama Tempat
          </label>
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
            {PHOTO_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setImageUrl(p.url)}
                className={`flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  imageUrl === p.url
                    ? "border-brand-600 dark:border-blue-500 bg-brand-50 dark:bg-blue-950/60 text-brand-700 dark:text-blue-300"
                    : "border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
          <input
            type="url"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="https://... URL gambar"
            className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121319] px-3 py-2 text-xs text-slate-700 dark:text-white outline-none focus:border-brand-500 dark:focus:border-blue-500"
          />
        </section>

        {/* Video Preview Vertikal */}
        <section className="space-y-2">
          <label className="flex items-center gap-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            <Clock className="h-3 w-3 text-brand-600 dark:text-blue-400" /> Video Preview Vertikal (9:16 TikTok-Style Ambient)
          </label>
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
            {VIDEO_PRESETS.map((vp) => (
              <button
                key={vp.label}
                type="button"
                onClick={() => setVideoUrl(vp.url)}
                className={`flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  videoUrl === vp.url
                    ? "border-brand-600 dark:border-blue-500 bg-brand-50 dark:bg-blue-950/60 text-brand-700 dark:text-blue-300"
                    : "border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
                }`}
              >
                {vp.label}
              </button>
            ))}
          </div>
          <input
            type="url"
            value={videoUrl}
            onChange={(e) => setVideoUrl(e.target.value)}
            placeholder="https://... URL video MP4 vertikal (opsional)"
            className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121319] px-3 py-2 text-xs text-slate-700 dark:text-white outline-none focus:border-brand-500 dark:focus:border-blue-500"
          />
        </section>

        {/* Menu awal (khusus pendaftaran baru; edit menu tersedia di tombol Menu) */}
        {!isEditing && (
          <section className="space-y-3 rounded-2xl bg-slate-50 dark:bg-[#121319] p-4 ring-1 ring-slate-200 dark:ring-slate-800">
            <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              <Utensils className="h-3.5 w-3.5 text-brand-600 dark:text-blue-400" />
              Menu Unggulan Awal
            </h3>

            <div className="space-y-2">
              {menuItems.map((m, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between rounded-xl bg-white dark:bg-[#0c0d12] px-3 py-2 text-xs ring-1 ring-slate-100 dark:ring-slate-800"
                >
                  <div>
                    <span className="font-bold text-slate-800 dark:text-white">{m.name}</span>
                    <span className="ml-1 text-slate-400">({m.group})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-brand-600 dark:text-blue-400">{formatRupiah(m.price)}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveMenuItem(i)}
                      className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              <input
                type="text"
                value={newMenuName}
                onChange={(e) => setNewMenuName(e.target.value)}
                placeholder="Nama menu"
                className="col-span-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c0d12] px-2.5 py-1.5 text-xs text-slate-800 dark:text-white outline-none focus:border-brand-500 dark:focus:border-blue-500"
              />
              <input
                type="text"
                value={newMenuGroup}
                onChange={(e) => setNewMenuGroup(e.target.value)}
                placeholder="Kategori (e.g. Kopi)"
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c0d12] px-2 py-1.5 text-xs text-slate-800 dark:text-white outline-none focus:border-brand-500 dark:focus:border-blue-500"
              />
              <input
                type="number"
                value={newMenuPrice}
                onChange={(e) => setNewMenuPrice(e.target.value)}
                placeholder="Harga (Rp)"
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c0d12] px-2 py-1.5 text-xs text-slate-800 dark:text-white outline-none focus:border-brand-500 dark:focus:border-blue-500"
              />
            </div>
            <button
              type="button"
              onClick={handleAddMenuItem}
              className="flex w-full items-center justify-center gap-1 rounded-xl bg-slate-900 dark:bg-blue-600 px-3 py-2 text-xs font-bold text-white hover:bg-slate-800 dark:hover:bg-blue-700 transition-colors"
            >
              <Plus className="h-3.5 w-3.5" /> Tambah Menu
            </button>
          </section>
        )}
      </div>
    </BottomSheet>
  );
}
