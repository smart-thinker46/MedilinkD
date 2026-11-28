/**
 * Medilink HMIS — Central Trash & Retention Engine (Desktop)
 * 
 * Rules:
 * 1. Any record deleted across Medilink-Desktop is moved to Trash with metadata:
 *    - item id, item type, title, module origin, full data payload, deletion timestamp
 * 2. Automatic 30-day retention policy:
 *    - Items older than 30 days are automatically purged permanently on load/audit.
 * 3. Security & Safety:
 *    - ONLY "Restore" is permitted in the UI.
 *    - NO "Empty Trash" or manual permanent delete button exists.
 */

export interface TrashItem {
  id: string;
  originalId: string;
  itemType: "patient" | "appointment" | "order" | "invoice" | "record" | "user" | "document" | "other";
  moduleOrigin: string;
  title: string;
  subtitle?: string;
  deletedAt: string; // ISO string
  expiresAt: string; // ISO string (deletedAt + 30 days)
  reason?: string; // Reason for deletion
  deletedBy?: string; // User who initiated deletion
  data: any; // Full snapshot for restoration
}

const STORAGE_KEY = "medilink_desktop_trash_bin_v1";
const RETENTION_DAYS = 30;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

export const trashService = {
  /**
   * Retrieves all non-expired trash items from storage, automatically pruning
   * any items that have passed the 30-day retention window.
   */
  getItems(): TrashItem[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const list: TrashItem[] = JSON.parse(raw);
      if (!Array.isArray(list)) return [];

      const now = Date.now();
      // Auto-purge items older than 30 days
      const validItems = list.filter((item) => {
        const expiresTime = new Date(item.expiresAt).getTime();
        return expiresTime > now;
      });

      if (validItems.length !== list.length) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(validItems));
      }

      // Sort newest deletions first
      return validItems.sort(
        (a, b) => new Date(b.deletedAt).getTime() - new Date(a.deletedAt).getTime()
      );
    } catch {
      return [];
    }
  },

  /**
   * Moves a record into Trash with 30-day auto-purge expiration metadata.
   */
  moveToTrash(params: {
    originalId: string;
    itemType: TrashItem["itemType"];
    moduleOrigin: string;
    title: string;
    subtitle?: string;
    reason?: string;
    deletedBy?: string;
    data: any;
  }): TrashItem {
    const now = new Date();
    const expires = new Date(now.getTime() + RETENTION_DAYS * MS_PER_DAY);

    const newItem: TrashItem = {
      id: `trash_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      originalId: params.originalId,
      itemType: params.itemType,
      moduleOrigin: params.moduleOrigin,
      title: params.title,
      subtitle: params.subtitle,
      deletedAt: now.toISOString(),
      expiresAt: expires.toISOString(),
      reason: params.reason || "Record deleted by authorized user",
      deletedBy: params.deletedBy || "Authorized Staff",
      data: params.data,
    };

    const current = this.getItems();
    // Prevent duplicate entries for same record id if already in trash
    const filtered = current.filter(
      (item) => !(item.originalId === params.originalId && item.moduleOrigin === params.moduleOrigin)
    );
    const updated = [newItem, ...filtered];

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch (e) {
      console.error("Failed to persist item to Trash bin:", e);
    }

    // Dispatch global event for live counter updates across windows/topbars
    window.dispatchEvent(new CustomEvent("hmis:trash-updated", { detail: { count: updated.length } }));

    return newItem;
  },

  /**
   * Restores an item out of Trash and returns its snapshot data.
   */
  restoreItem(trashId: string): TrashItem | null {
    const current = this.getItems();
    const target = current.find((item) => item.id === trashId) || null;
    if (!target) return null;

    const remaining = current.filter((item) => item.id !== trashId);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(remaining));
    } catch (e) {
      console.error("Failed to update Trash bin after restoration:", e);
    }

    window.dispatchEvent(new CustomEvent("hmis:trash-updated", { detail: { count: remaining.length } }));
    return target;
  },

  /**
   * Returns remaining days before an item is permanently purged.
   */
  getDaysRemaining(expiresAt: string): number {
    const diff = new Date(expiresAt).getTime() - Date.now();
    if (diff <= 0) return 0;
    return Math.ceil(diff / MS_PER_DAY);
  },

  /**
   * Returns current count of items in trash
   */
  getCount(): number {
    return this.getItems().length;
  },
};
