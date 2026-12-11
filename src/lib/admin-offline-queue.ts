import { supabase } from "@/integrations/supabase/client";
import { readCache, writeCache } from "@/lib/offline";

export type AdminQueueAction = "insert" | "update" | "delete";

export type AdminQueueItem = {
  id: string;
  table: string;
  action: AdminQueueAction;
  recordId?: string;
  payload?: Record<string, unknown>;
  label: string;
  createdAt: string;
};

const ADMIN_QUEUE_KEY = "admin-offline-outbox-v1";
const QUEUE_EVENT = "admin-offline-queue-change";

export function getAdminQueue(): AdminQueueItem[] {
  return readCache<AdminQueueItem[]>(ADMIN_QUEUE_KEY) ?? [];
}

function saveAdminQueue(items: AdminQueueItem[]) {
  writeCache(ADMIN_QUEUE_KEY, items);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(QUEUE_EVENT, { detail: items.length }));
  }
}

export function enqueueAdminAction(item: Omit<AdminQueueItem, "id" | "createdAt">): AdminQueueItem {
  const entry: AdminQueueItem = {
    ...item,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: new Date().toISOString(),
  };
  const current = getAdminQueue();
  saveAdminQueue([...current, entry]);
  return entry;
}

export function subscribeAdminQueue(cb: (count: number) => void): () => void {
  if (typeof window === "undefined") return () => undefined;
  const handler = () => cb(getAdminQueue().length);
  window.addEventListener(QUEUE_EVENT, handler);
  return () => window.removeEventListener(QUEUE_EVENT, handler);
}

let syncing = false;

export async function flushAdminQueue(): Promise<{ synced: number; remaining: number }> {
  if (syncing) {
    return { synced: 0, remaining: getAdminQueue().length };
  }
  if (typeof window !== "undefined" && !window.navigator.onLine) {
    return { synced: 0, remaining: getAdminQueue().length };
  }

  const queue = getAdminQueue();
  if (queue.length === 0) {
    return { synced: 0, remaining: 0 };
  }

  syncing = true;
  let syncedCount = 0;
  const failed: AdminQueueItem[] = [];

  try {
    for (const item of queue) {
      try {
        if (item.action === "insert" && item.payload) {
          const { error } = await (supabase.from(item.table as never) as unknown as {
            insert: (row: Record<string, unknown>) => Promise<{ error: unknown }>;
          }).insert(item.payload);
          if (error) throw error;
          syncedCount++;
        } else if (item.action === "update" && item.recordId && item.payload) {
          const { error } = await (supabase.from(item.table as never) as unknown as {
            update: (row: Record<string, unknown>) => {
              eq: (col: string, val: string) => Promise<{ error: unknown }>;
            };
          })
            .update(item.payload)
            .eq("id", item.recordId);
          if (error) throw error;
          syncedCount++;
        } else if (item.action === "delete" && item.recordId) {
          const { error } = await (supabase.from(item.table as never) as unknown as {
            delete: () => { eq: (col: string, val: string) => Promise<{ error: unknown }> };
          })
            .delete()
            .eq("id", item.recordId);
          if (error) throw error;
          syncedCount++;
        }
      } catch {
        failed.push(item);
      }
    }
  } finally {
    saveAdminQueue(failed);
    syncing = false;
  }

  return { synced: syncedCount, remaining: failed.length };
}
