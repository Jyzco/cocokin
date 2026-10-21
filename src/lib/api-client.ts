import type {
  Category,
  CrowdLevel,
  MenuItem,
  Place,
  VerificationStatus,
  VisitPlan,
} from "./types";
import type { NewPlaceInput } from "@/store/app-store";

export const apiClient = {
  async getPlaces(params?: {
    category?: Category;
    verification?: VerificationStatus;
    search?: string;
    all?: boolean;
  }): Promise<Place[]> {
    const qs = new URLSearchParams();
    if (params?.category) qs.set("category", params.category);
    if (params?.verification) qs.set("verification", params.verification);
    if (params?.search) qs.set("search", params.search);
    if (params?.all) qs.set("all", "true");

    const res = await fetch(`/api/places?${qs.toString()}`);
    if (!res.ok) throw new Error("Gagal mengambil data tempat dari backend");
    const json = await res.json();
    return json.data || [];
  },

  async getPlaceById(id: string): Promise<Place | null> {
    const res = await fetch(`/api/places/${id}`);
    if (!res.ok) return null;
    const json = await res.json();
    return json.data || null;
  },

  async createPlace(input: NewPlaceInput): Promise<Place> {
    const res = await fetch("/api/places", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (!res.ok) throw new Error("Gagal mendaftarkan tempat baru");
    const json = await res.json();
    return json.data;
  },

  async updateCrowd(id: string, crowdLevel: CrowdLevel): Promise<Place> {
    const res = await fetch(`/api/places/${id}/crowd`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ crowdLevel }),
    });
    if (!res.ok) throw new Error("Gagal memperbarui status keramaian");
    const json = await res.json();
    return json.data;
  },

  async updateMenu(id: string, menu: MenuItem[]): Promise<Place> {
    const res = await fetch(`/api/places/${id}/menu`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ menu }),
    });
    if (!res.ok) throw new Error("Gagal memperbarui menu");
    const json = await res.json();
    return json.data;
  },

  async verifyPlace(id: string, action: "verify" | "reject", reason?: string): Promise<Place> {
    const res = await fetch(`/api/places/${id}/verify`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, reason }),
    });
    if (!res.ok) throw new Error("Gagal memproses verifikasi tempat");
    const json = await res.json();
    return json.data;
  },

  async deletePlace(id: string): Promise<boolean> {
    const res = await fetch(`/api/places/${id}`, { method: "DELETE" });
    return res.ok;
  },

  async getFavorites(): Promise<string[]> {
    const res = await fetch("/api/favorites");
    if (!res.ok) return [];
    const json = await res.json();
    return json.data || [];
  },

  async toggleFavorite(placeId: string): Promise<{ favorited: boolean }> {
    const res = await fetch("/api/favorites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ placeId }),
    });
    if (!res.ok) throw new Error("Gagal memperbarui status favorit");
    const json = await res.json();
    return json.data;
  },

  async getPlans(): Promise<VisitPlan[]> {
    const res = await fetch("/api/plans");
    if (!res.ok) return [];
    const json = await res.json();
    return json.data || [];
  },

  async createPlan(plan: Omit<VisitPlan, "id" | "createdAt">): Promise<VisitPlan> {
    const res = await fetch("/api/plans", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(plan),
    });
    if (!res.ok) throw new Error("Gagal menyimpan rencana kunjungan");
    const json = await res.json();
    return json.data;
  },

  async updatePlan(id: string, patch: Partial<VisitPlan>): Promise<boolean> {
    const res = await fetch(`/api/plans/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    return res.ok;
  },

  async deletePlan(id: string): Promise<boolean> {
    const res = await fetch(`/api/plans/${id}`, { method: "DELETE" });
    return res.ok;
  },

  async resetDatabase(): Promise<boolean> {
    const res = await fetch("/api/seed", { method: "POST" });
    return res.ok;
  },
};
