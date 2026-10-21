import { getDatabase } from "./index";
import type {
  Activity,
  Atmosphere,
  Category,
  CrowdLevel,
  Facility,
  MenuItem,
  Place,
  VerificationStatus,
  VisitPlan,
} from "@/lib/types";
import { SEED_PLACES } from "@/lib/mock-data";
import { budgetLevelFromPrice } from "@/lib/utils";

export interface PlaceRow {
  id: string;
  name: string;
  category: Category;
  description: string;
  address: string;
  area: string;
  lat: number;
  lng: number;
  price_min: number;
  price_max: number;
  budget_level: number;
  crowd_level: CrowdLevel;
  crowd_updated_at: string;
  rating: number;
  review_count: number;
  open_time: string;
  close_time: string;
  video_url: string | null;
  menu_updated_at: string;
  verification: VerificationStatus;
  rejection_reason: string | null;
  owner_name: string | null;
  submitted_at: string | null;
  verified_at: string | null;
}

export function rowToPlace(
  row: PlaceRow,
  images: string[],
  atmospheres: Atmosphere[],
  facilities: Facility[],
  activities: Activity[],
  menu: MenuItem[]
): Place {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    description: row.description,
    address: row.address,
    area: row.area,
    coords: {
      lat: row.lat,
      lng: row.lng,
    },
    priceMin: row.price_min,
    priceMax: row.price_max,
    budgetLevel: row.budget_level as 1 | 2 | 3 | 4,
    atmospheres,
    facilities,
    activities,
    crowdLevel: row.crowd_level,
    crowdUpdatedAt: row.crowd_updated_at,
    rating: row.rating,
    reviewCount: row.review_count,
    openHours: {
      open: row.open_time,
      close: row.close_time,
    },
    images,
    videoUrl: row.video_url || undefined,
    menu,
    menuUpdatedAt: row.menu_updated_at,
    verification: row.verification,
    rejectionReason: row.rejection_reason || undefined,
    ownerName: row.owner_name || undefined,
    submittedAt: row.submitted_at || undefined,
    verifiedAt: row.verified_at || undefined,
  };
}

export class PlaceRepository {
  /** Check if database is empty and auto-seed if needed */
  static ensureSeeded() {
    const db = getDatabase();
    const countRow = db.prepare("SELECT COUNT(*) as count FROM places").get() as { count: number };
    if (countRow.count === 0) {
      this.seedInitialPlaces();
    }
  }

  static seedInitialPlaces() {
    const db = getDatabase();
    db.exec("BEGIN TRANSACTION;");
    try {
      // Clear existing data
      db.exec("DELETE FROM menu_items;");
      db.exec("DELETE FROM place_activities;");
      db.exec("DELETE FROM place_facilities;");
      db.exec("DELETE FROM place_atmospheres;");
      db.exec("DELETE FROM place_images;");
      db.exec("DELETE FROM places;");

      const insertPlace = db.prepare(`
        INSERT INTO places (
          id, name, category, description, address, area,
          lat, lng, price_min, price_max, budget_level,
          crowd_level, crowd_updated_at, rating, review_count,
          open_time, close_time, video_url, menu_updated_at,
          verification, rejection_reason, owner_name, submitted_at, verified_at
        ) VALUES (
          ?, ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?,
          ?, ?, ?, ?,
          ?, ?, ?, ?,
          ?, ?, ?, ?, ?
        )
      `);

      const insertImage = db.prepare("INSERT INTO place_images (place_id, image_url, sort_order) VALUES (?, ?, ?)");
      const insertAtmo = db.prepare("INSERT INTO place_atmospheres (place_id, atmosphere) VALUES (?, ?)");
      const insertFac = db.prepare("INSERT INTO place_facilities (place_id, facility) VALUES (?, ?)");
      const insertAct = db.prepare("INSERT INTO place_activities (place_id, activity) VALUES (?, ?)");
      const insertMenu = db.prepare(
        "INSERT INTO menu_items (place_id, name, price, item_group, sort_order) VALUES (?, ?, ?, ?, ?)"
      );

      for (const p of SEED_PLACES) {
        insertPlace.run(
          p.id,
          p.name,
          p.category,
          p.description,
          p.address,
          p.area,
          p.coords.lat,
          p.coords.lng,
          p.priceMin,
          p.priceMax,
          p.budgetLevel,
          p.crowdLevel,
          p.crowdUpdatedAt,
          p.rating,
          p.reviewCount,
          p.openHours.open,
          p.openHours.close,
          p.videoUrl || null,
          p.menuUpdatedAt,
          p.verification,
          p.rejectionReason || null,
          p.ownerName || null,
          p.submittedAt || null,
          p.verifiedAt || null
        );

        p.images.forEach((img, idx) => insertImage.run(p.id, img, idx));
        p.atmospheres.forEach((a) => insertAtmo.run(p.id, a));
        p.facilities.forEach((f) => insertFac.run(p.id, f));
        p.activities.forEach((act) => insertAct.run(p.id, act));
        p.menu.forEach((m, idx) => insertMenu.run(p.id, m.name, m.price, m.group || "Menu", idx));
      }

      db.exec("COMMIT;");
    } catch (e) {
      db.exec("ROLLBACK;");
      throw e;
    }
  }

  static getAllPlaces(filters?: {
    category?: Category;
    verification?: VerificationStatus;
    search?: string;
  }): Place[] {
    this.ensureSeeded();
    const db = getDatabase();

    let sql = "SELECT * FROM places WHERE 1=1";
    const params: (string | number | null)[] = [];

    if (filters?.verification) {
      sql += " AND verification = ?";
      params.push(filters.verification);
    }
    if (filters?.category) {
      sql += " AND category = ?";
      params.push(filters.category);
    }
    if (filters?.search) {
      sql += " AND (name LIKE ? OR area LIKE ? OR description LIKE ?)";
      const term = `%${filters.search}%`;
      params.push(term, term, term);
    }

    sql += " ORDER BY created_at DESC";

    const rows = db.prepare(sql).all(...params) as unknown as PlaceRow[];
    return rows.map((r) => this.populatePlaceRelations(db, r));
  }

  static getPlaceById(id: string): Place | null {
    this.ensureSeeded();
    const db = getDatabase();
    const row = db.prepare("SELECT * FROM places WHERE id = ?").get(id) as unknown as PlaceRow | undefined;
    if (!row) return null;
    return this.populatePlaceRelations(db, row);
  }

  private static populatePlaceRelations(db: ReturnType<typeof getDatabase>, row: PlaceRow): Place {
    const images = (
      db
        .prepare("SELECT image_url FROM place_images WHERE place_id = ? ORDER BY sort_order ASC")
        .all(row.id) as { image_url: string }[]
    ).map((i) => i.image_url);

    const atmospheres = (
      db
        .prepare("SELECT atmosphere FROM place_atmospheres WHERE place_id = ?")
        .all(row.id) as { atmosphere: Atmosphere }[]
    ).map((a) => a.atmosphere);

    const facilities = (
      db
        .prepare("SELECT facility FROM place_facilities WHERE place_id = ?")
        .all(row.id) as { facility: Facility }[]
    ).map((f) => f.facility);

    const activities = (
      db
        .prepare("SELECT activity FROM place_activities WHERE place_id = ?")
        .all(row.id) as { activity: Activity }[]
    ).map((a) => a.activity);

    const menu = (
      db
        .prepare(
          "SELECT name, price, item_group FROM menu_items WHERE place_id = ? ORDER BY sort_order ASC, id ASC"
        )
        .all(row.id) as { name: string; price: number; item_group: string }[]
    ).map((m) => ({ name: m.name, price: m.price, group: m.item_group }));

    return rowToPlace(row, images, atmospheres, facilities, activities, menu);
  }

  static createPlace(place: {
    id: string;
    name: string;
    category: Category;
    description: string;
    address: string;
    area: string;
    coords: { lat: number; lng: number };
    priceMin: number;
    priceMax: number;
    atmospheres: Atmosphere[];
    facilities: Facility[];
    activities: Activity[];
    crowdLevel: CrowdLevel;
    openHours: { open: string; close: string };
    images: string[];
    videoUrl?: string;
    menu: MenuItem[];
    ownerName?: string;
  }): Place {
    const db = getDatabase();
    const now = new Date().toISOString();
    const budgetLevel = budgetLevelFromPrice(place.priceMax);

    db.exec("BEGIN TRANSACTION;");
    try {
      db.prepare(`
        INSERT INTO places (
          id, name, category, description, address, area,
          lat, lng, price_min, price_max, budget_level,
          crowd_level, crowd_updated_at, rating, review_count,
          open_time, close_time, video_url, menu_updated_at,
          verification, owner_name, submitted_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?, ?, ?, 'pending', ?, ?)
      `).run(
        place.id,
        place.name,
        place.category,
        place.description,
        place.address,
        place.area,
        place.coords.lat,
        place.coords.lng,
        place.priceMin,
        place.priceMax,
        budgetLevel,
        place.crowdLevel,
        now,
        place.openHours.open,
        place.openHours.close,
        place.videoUrl || null,
        now,
        place.ownerName || null,
        now
      );

      const insertImg = db.prepare("INSERT INTO place_images (place_id, image_url, sort_order) VALUES (?, ?, ?)");
      place.images.forEach((img, i) => insertImg.run(place.id, img, i));

      const insertAtmo = db.prepare("INSERT INTO place_atmospheres (place_id, atmosphere) VALUES (?, ?)");
      place.atmospheres.forEach((a) => insertAtmo.run(place.id, a));

      const insertFac = db.prepare("INSERT INTO place_facilities (place_id, facility) VALUES (?, ?)");
      place.facilities.forEach((f) => insertFac.run(place.id, f));

      const insertAct = db.prepare("INSERT INTO place_activities (place_id, activity) VALUES (?, ?)");
      place.activities.forEach((act) => insertAct.run(place.id, act));

      const insertMenu = db.prepare(
        "INSERT INTO menu_items (place_id, name, price, item_group, sort_order) VALUES (?, ?, ?, ?, ?)"
      );
      place.menu.forEach((m, idx) => insertMenu.run(place.id, m.name, m.price, m.group || "Menu", idx));

      db.exec("COMMIT;");
      return this.getPlaceById(place.id)!;
    } catch (e) {
      db.exec("ROLLBACK;");
      throw e;
    }
  }

  static updateVerification(id: string, status: "verified" | "rejected", reason?: string) {
    const db = getDatabase();
    const now = new Date().toISOString();
    if (status === "verified") {
      db.prepare(
        "UPDATE places SET verification = 'verified', verified_at = ?, rejection_reason = NULL WHERE id = ?"
      ).run(now, id);
    } else {
      db.prepare(
        "UPDATE places SET verification = 'rejected', rejection_reason = ? WHERE id = ?"
      ).run(reason || "Tidak memenuhi standar kurasi CocokIn", id);
    }
    return this.getPlaceById(id);
  }

  static updateCrowd(id: string, level: CrowdLevel) {
    const db = getDatabase();
    const now = new Date().toISOString();
    db.prepare("UPDATE places SET crowd_level = ?, crowd_updated_at = ? WHERE id = ?").run(level, now, id);
    return this.getPlaceById(id);
  }

  static updateMenu(id: string, menu: MenuItem[]) {
    const db = getDatabase();
    const now = new Date().toISOString();

    db.exec("BEGIN TRANSACTION;");
    try {
      db.prepare("DELETE FROM menu_items WHERE place_id = ?").run(id);
      const insert = db.prepare(
        "INSERT INTO menu_items (place_id, name, price, item_group, sort_order) VALUES (?, ?, ?, ?, ?)"
      );
      menu.forEach((m, idx) => insert.run(id, m.name, m.price, m.group || "Menu", idx));
      db.prepare("UPDATE places SET menu_updated_at = ? WHERE id = ?").run(now, id);
      db.exec("COMMIT;");
      return this.getPlaceById(id);
    } catch (e) {
      db.exec("ROLLBACK;");
      throw e;
    }
  }

  static deletePlace(id: string) {
    const db = getDatabase();
    db.prepare("DELETE FROM places WHERE id = ?").run(id);
    return true;
  }
}

export class FavoriteRepository {
  static getFavorites(userId = "default_user"): string[] {
    PlaceRepository.ensureSeeded();
    const db = getDatabase();
    const rows = db.prepare("SELECT place_id FROM favorites WHERE user_id = ? ORDER BY created_at DESC").all(userId) as {
      place_id: string;
    }[];
    return rows.map((r) => r.place_id);
  }

  static toggleFavorite(placeId: string, userId = "default_user"): { favorited: boolean } {
    PlaceRepository.ensureSeeded();
    const db = getDatabase();
    const existing = db
      .prepare("SELECT id FROM favorites WHERE user_id = ? AND place_id = ?")
      .get(userId, placeId);

    if (existing) {
      db.prepare("DELETE FROM favorites WHERE user_id = ? AND place_id = ?").run(userId, placeId);
      return { favorited: false };
    } else {
      db.prepare("INSERT INTO favorites (user_id, place_id) VALUES (?, ?)").run(userId, placeId);
      return { favorited: true };
    }
  }
}

export class PlanRepository {
  static getPlans(userId = "default_user"): VisitPlan[] {
    PlaceRepository.ensureSeeded();
    const db = getDatabase();
    const rows = db
      .prepare(
        "SELECT id, place_id, visit_date, visit_time, notes, created_at FROM visit_plans WHERE user_id = ? ORDER BY visit_date ASC, visit_time ASC"
      )
      .all(userId) as {
      id: string;
      place_id: string;
      visit_date: string;
      visit_time: string;
      notes: string | null;
      created_at: string;
    }[];

    return rows.map((r) => ({
      id: r.id,
      placeId: r.place_id,
      date: r.visit_date,
      time: r.visit_time,
      notes: r.notes || "",
      createdAt: r.created_at,
    }));
  }

  static createPlan(plan: VisitPlan, userId = "default_user"): VisitPlan {
    PlaceRepository.ensureSeeded();
    const db = getDatabase();
    db.prepare(`
      INSERT INTO visit_plans (id, user_id, place_id, visit_date, visit_time, notes, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(plan.id, userId, plan.placeId, plan.date, plan.time, plan.notes, plan.createdAt);
    return plan;
  }

  static updatePlan(id: string, patch: Partial<VisitPlan>): boolean {
    const db = getDatabase();
    const sets: string[] = [];
    const params: string[] = [];

    if (patch.date !== undefined) {
      sets.push("visit_date = ?");
      params.push(patch.date);
    }
    if (patch.time !== undefined) {
      sets.push("visit_time = ?");
      params.push(patch.time);
    }
    if (patch.notes !== undefined) {
      sets.push("notes = ?");
      params.push(patch.notes);
    }

    if (sets.length === 0) return false;
    params.push(id);

    db.prepare(`UPDATE visit_plans SET ${sets.join(", ")} WHERE id = ?`).run(...params);
    return true;
  }

  static deletePlan(id: string): boolean {
    const db = getDatabase();
    db.prepare("DELETE FROM visit_plans WHERE id = ?").run(id);
    return true;
  }
}
