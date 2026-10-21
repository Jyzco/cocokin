"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { DEFAULT_PREFERENCE, USER_LOCATION } from "@/lib/constants";
import { SEED_PLACES } from "@/lib/mock-data";
import type {
  Coordinates,
  CrowdLevel,
  MenuItem,
  Place,
  SortOption,
  UserPreference,
  UserRole,
  VisitPlan,
} from "@/lib/types";
import { budgetLevelFromPrice, uid } from "@/lib/utils";
import { apiClient } from "@/lib/api-client";

const now = () => new Date().toISOString();

export type NewPlaceInput = Omit<
  Place,
  | "id"
  | "budgetLevel"
  | "crowdUpdatedAt"
  | "rating"
  | "reviewCount"
  | "menuUpdatedAt"
  | "verification"
  | "submittedAt"
  | "verifiedAt"
  | "rejectionReason"
>;

export interface UserProfile {
  name: string;
  email: string;
  phone: string;
  avatarUrl: string;
  bio: string;
  badge: string;
  joinedDate: string;
}

export interface AppSettings {
  theme: "light" | "dark";
  notifications: {
    visitReminders: boolean;
    crowdAlerts: boolean;
    promoUpdates: boolean;
  };
  distanceUnit: "km" | "m";
  autoLocation: boolean;
  offlineCache: boolean;
}

interface AppState {
  places: Place[];
  preferences: UserPreference;
  searchQuery: string;
  sort: SortOption;
  userLocation: Coordinates & { label: string };
  favorites: string[];
  plans: VisitPlan[];
  role: UserRole;
  ownerName: string;
  profile: UserProfile;
  settings: AppSettings;
  hasHydrated: boolean;
  isSyncing: boolean;

  // Profile & Settings
  updateProfile: (patch: Partial<UserProfile>) => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
  toggleTheme: () => void;

  // Location
  setUserLocation: (location: Coordinates & { label: string }) => void;

  // Preferences / discovery
  setPreferences: (patch: Partial<UserPreference>) => void;
  resetPreferences: () => void;
  setSearchQuery: (q: string) => void;
  setSort: (s: SortOption) => void;

  // Backend Sync
  syncFromBackend: () => Promise<void>;

  // Favorites & plans
  toggleFavorite: (placeId: string) => boolean;
  addPlan: (plan: Omit<VisitPlan, "id" | "createdAt">) => string;
  updatePlan: (id: string, patch: Partial<Omit<VisitPlan, "id" | "placeId">>) => void;
  removePlan: (id: string) => void;

  // Owner & admin
  setRole: (role: UserRole) => void;
  setOwnerName: (name: string) => void;
  submitPlace: (input: NewPlaceInput) => string;
  verifyPlace: (id: string) => void;
  rejectPlace: (id: string, reason: string) => void;
  updateCrowd: (id: string, level: CrowdLevel) => void;
  updateMenu: (id: string, menu: MenuItem[]) => void;
  deletePlace: (id: string) => void;

  resetDemo: () => void;
  _setHydrated: (v: boolean) => void;
}

const DEFAULT_PROFILE: UserProfile = {
  name: "Budi Santoso",
  email: "budi.santoso@cocokin.id",
  phone: "+62 812-9876-5432",
  avatarUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuDMC8fvr3fNCybRYdiQ3XTIWE1OBE7x8Z_Tsbc_rWoBWKWfEwJWuHp-9EUEp21olN2yxIL4G2fdmpCVy2qzEfZB7sb1CSthRhlC-Qe7I3sMjbNTWmNdO_HmEUYgXYGbuAgo0OzTsNC1DV3EMiswc9n9yIbvdA6cnxalw5Q6O2xjhagtlCxFwwqj7cjSEzu8wgCgTl8Hqqx9dIbci2HCWqGNkOFkPJaQVE1zx3qefHSIbVSW4JClfnnT",
  bio: "Penikmat kopi manual brew & tempat tenang untuk WFC di Jaksel.",
  badge: "CocokIn Pro Explorer",
  joinedDate: "Maret 2024",
};

const DEFAULT_SETTINGS: AppSettings = {
  theme: "light",
  notifications: {
    visitReminders: true,
    crowdAlerts: true,
    promoUpdates: false,
  },
  distanceUnit: "km",
  autoLocation: true,
  offlineCache: true,
};

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      places: SEED_PLACES,
      preferences: DEFAULT_PREFERENCE,
      searchQuery: "",
      sort: "match",
      userLocation: USER_LOCATION,
      favorites: [],
      plans: [],
      role: "owner",
      ownerName: "Budi Santoso",
      profile: DEFAULT_PROFILE,
      settings: DEFAULT_SETTINGS,
      hasHydrated: false,
      isSyncing: false,

      updateProfile: (patch) => set((s) => ({ profile: { ...s.profile, ...patch } })),
      updateSettings: (patch) => {
        set((s) => {
          const next = { ...s.settings, ...patch };
          if (patch.theme && typeof document !== "undefined") {
            if (patch.theme === "dark") {
              document.documentElement.classList.add("dark");
            } else {
              document.documentElement.classList.remove("dark");
            }
          }
          return { settings: next };
        });
      },
      toggleTheme: () => {
        const current = get().settings.theme;
        const next = current === "dark" ? "light" : "dark";
        get().updateSettings({ theme: next });
      },

      setUserLocation: (userLocation) => set({ userLocation }),

      setPreferences: (patch) => set((s) => ({ preferences: { ...s.preferences, ...patch } })),
      resetPreferences: () => set({ preferences: DEFAULT_PREFERENCE }),
      setSearchQuery: (searchQuery) => set({ searchQuery }),
      setSort: (sort) => set({ sort }),

      syncFromBackend: async () => {
        try {
          set({ isSyncing: true });
          const [backendPlaces, backendFavorites, backendPlans] = await Promise.all([
            apiClient.getPlaces({ all: true }).catch(() => null),
            apiClient.getFavorites().catch(() => null),
            apiClient.getPlans().catch(() => null),
          ]);

          set((s) => ({
            places: backendPlaces && backendPlaces.length > 0 ? backendPlaces : s.places,
            favorites: backendFavorites ? backendFavorites : s.favorites,
            plans: backendPlans ? backendPlans : s.plans,
            isSyncing: false,
          }));
        } catch {
          set({ isSyncing: false });
        }
      },

      toggleFavorite: (placeId) => {
        const isFav = get().favorites.includes(placeId);
        set((s) => ({
          favorites: isFav ? s.favorites.filter((id) => id !== placeId) : [placeId, ...s.favorites],
        }));

        // Persist to SQL backend
        apiClient.toggleFavorite(placeId).catch(() => {});
        return !isFav;
      },

      addPlan: (plan) => {
        const id = uid("plan");
        const newPlan = { ...plan, id, createdAt: now() };
        set((s) => ({ plans: [...s.plans, newPlan] }));

        // Persist to SQL backend
        apiClient.createPlan(newPlan).catch(() => {});
        return id;
      },

      updatePlan: (id, patch) => {
        set((s) => ({ plans: s.plans.map((p) => (p.id === id ? { ...p, ...patch } : p)) }));
        // Persist to SQL backend
        apiClient.updatePlan(id, patch).catch(() => {});
      },

      removePlan: (id) => {
        set((s) => ({ plans: s.plans.filter((p) => p.id !== id) }));
        // Persist to SQL backend
        apiClient.deletePlan(id).catch(() => {});
      },

      setRole: (role) => set({ role }),
      setOwnerName: (ownerName) => set({ ownerName }),

      submitPlace: (input) => {
        const id = uid("p");
        const place: Place = {
          ...input,
          id,
          budgetLevel: budgetLevelFromPrice(input.priceMax),
          crowdUpdatedAt: now(),
          rating: 0,
          reviewCount: 0,
          menuUpdatedAt: now(),
          verification: "pending",
          submittedAt: now(),
        };
        set((s) => ({ places: [place, ...s.places] }));

        // Persist to SQL backend
        apiClient.createPlace({ ...input, id } as NewPlaceInput).catch(() => {});
        return id;
      },

      verifyPlace: (id) => {
        set((s) => ({
          places: s.places.map((p) =>
            p.id === id
              ? { ...p, verification: "verified", verifiedAt: now(), rejectionReason: undefined }
              : p
          ),
        }));
        // Persist to SQL backend
        apiClient.verifyPlace(id, "verify").catch(() => {});
      },

      rejectPlace: (id, reason) => {
        set((s) => ({
          places: s.places.map((p) =>
            p.id === id ? { ...p, verification: "rejected", rejectionReason: reason } : p
          ),
        }));
        // Persist to SQL backend
        apiClient.verifyPlace(id, "reject", reason).catch(() => {});
      },

      updateCrowd: (id, level) => {
        set((s) => ({
          places: s.places.map((p) =>
            p.id === id ? { ...p, crowdLevel: level, crowdUpdatedAt: now() } : p
          ),
        }));
        // Persist to SQL backend
        apiClient.updateCrowd(id, level).catch(() => {});
      },

      updateMenu: (id, menu) => {
        set((s) => ({
          places: s.places.map((p) => (p.id === id ? { ...p, menu, menuUpdatedAt: now() } : p)),
        }));
        // Persist to SQL backend
        apiClient.updateMenu(id, menu).catch(() => {});
      },

      deletePlace: (id) => {
        set((s) => ({
          places: s.places.filter((p) => p.id !== id),
          favorites: s.favorites.filter((f) => f !== id),
          plans: s.plans.filter((pl) => pl.placeId !== id),
        }));
        // Persist to SQL backend
        apiClient.deletePlace(id).catch(() => {});
      },

      resetDemo: () => {
        set({
          places: SEED_PLACES,
          preferences: DEFAULT_PREFERENCE,
          searchQuery: "",
          sort: "match",
          userLocation: USER_LOCATION,
          favorites: [],
          plans: [],
        });
        // Reset SQL database
        apiClient.resetDatabase().catch(() => {});
      },

      _setHydrated: (hasHydrated) => set({ hasHydrated }),
    }),
    {
      name: "cocokin-store",
      version: 2,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: ({ hasHydrated: _h, isSyncing: _s, ...rest }) => {
        void _h;
        void _s;
        return Object.fromEntries(
          Object.entries(rest).filter(([, v]) => typeof v !== "function")
        ) as Partial<AppState>;
      },
      onRehydrateStorage: () => (state) => {
        state?._setHydrated(true);
        // Automatically sync from SQL backend on rehydrate
        state?.syncFromBackend().catch(() => {});
      },
    }
  )
);

export const usePlace = (id: string | undefined) =>
  useAppStore((s) => s.places.find((p) => p.id === id));

/* ------------------------------ Toasts ------------------------------------ */

export interface Toast {
  id: string;
  message: string;
  tone?: "default" | "success" | "error";
}

interface ToastState {
  toasts: Toast[];
  show: (message: string, tone?: Toast["tone"]) => void;
  dismiss: (id: string) => void;
}

export const useToast = create<ToastState>()((set, get) => ({
  toasts: [],
  show: (message, tone = "default") => {
    const id = uid("t");
    set((s) => ({ toasts: [...s.toasts.slice(-2), { id, message, tone }] }));
    setTimeout(() => get().dismiss(id), 2600);
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));
