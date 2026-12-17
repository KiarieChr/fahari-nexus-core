import { openDB, DBSchema, IDBPDatabase } from "idb";

export interface OfflineSaleItem {
  product: number;
  quantity: number;
  unit_price: number;
  total_price: number;
  name?: string;
}

export interface OfflineSale {
  id?: number;
  offline_bill_number: string;
  items: OfflineSaleItem[];
  payment_method: "cash" | "mpesa" | "credit";
  amount_paid: number;
  table_number: string | null;
  customer: number | null;
  terminal_id: string;
  subtotal: number;
  tax: number;
  total: number;
  staff_name: string;
  created_at: string;
  sync_attempts: number;
  sync_error?: string;
}

interface FahariPosDB extends DBSchema {
  offline_sales: {
    key: number;
    value: OfflineSale;
    indexes: { "by-created": string };
  };
}

const DB_NAME = "fahari_nexus_pos_offline";
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<FahariPosDB>> | null = null;

function getDB(): Promise<IDBPDatabase<FahariPosDB>> {
  if (!dbPromise) {
    dbPromise = openDB<FahariPosDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains("offline_sales")) {
          const store = db.createObjectStore("offline_sales", {
            keyPath: "id",
            autoIncrement: true,
          });
          store.createIndex("by-created", "created_at");
        }
      },
    });
  }
  return dbPromise;
}

/**
 * Queue a sale in IndexedDB when network is unavailable
 */
export async function queueOfflineSale(
  sale: Omit<OfflineSale, "id" | "created_at" | "sync_attempts">
): Promise<number> {
  const db = await getDB();
  const entry: OfflineSale = {
    ...sale,
    created_at: new Date().toISOString(),
    sync_attempts: 0,
  };
  return await db.add("offline_sales", entry);
}

/**
 * Retrieve all pending offline sales
 */
export async function getPendingOfflineSales(): Promise<OfflineSale[]> {
  try {
    const db = await getDB();
    return await db.getAllFromIndex("offline_sales", "by-created");
  } catch (e) {
    console.error("Failed to fetch offline sales from IndexedDB", e);
    return [];
  }
}

/**
 * Get total count of pending offline sales
 */
export async function getPendingOfflineCount(): Promise<number> {
  try {
    const db = await getDB();
    return await db.count("offline_sales");
  } catch (e) {
    return 0;
  }
}

/**
 * Remove a sale once successfully posted to backend
 */
export async function removeOfflineSale(id: number): Promise<void> {
  const db = await getDB();
  await db.delete("offline_sales", id);
}

/**
 * Update error or retry attempt on an offline sale
 */
export async function updateOfflineSaleError(id: number, error: string): Promise<void> {
  const db = await getDB();
  const sale = await db.get("offline_sales", id);
  if (sale) {
    sale.sync_attempts += 1;
    sale.sync_error = error;
    await db.put("offline_sales", sale);
  }
}
