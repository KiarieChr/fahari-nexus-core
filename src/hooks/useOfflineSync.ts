import { useState, useEffect, useCallback, useRef } from "react";
import {
  getPendingOfflineSales,
  getPendingOfflineCount,
  removeOfflineSale,
  updateOfflineSaleError,
} from "@/lib/offline-pos-store";
import { toast } from "sonner";

export function useOfflineSync(createSaleMutation?: (payload: any) => Promise<any>) {
  const [isOnline, setIsOnline] = useState<boolean>(() => {
    return typeof navigator !== "undefined" ? navigator.onLine : true;
  });
  const [pendingCount, setPendingCount] = useState<number>(0);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const isSyncingRef = useRef<boolean>(false);

  // Refresh pending offline sales count
  const refreshPendingCount = useCallback(async () => {
    const count = await getPendingOfflineCount();
    setPendingCount(count);
  }, []);

  useEffect(() => {
    refreshPendingCount();

    const handleOnline = () => {
      setIsOnline(true);
      toast.success("Network connection restored.", {
        description: "Checking for queued offline sales to sync...",
      });
      if (createSaleMutation) {
        triggerSync();
      }
    };

    const handleOffline = () => {
      setIsOnline(false);
      toast.warning("You are currently offline.", {
        description: "Sales will be queued locally and synced when connection resumes.",
      });
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [refreshPendingCount, createSaleMutation]);

  // Synchronize queued offline sales with server
  const triggerSync = useCallback(async () => {
    if (!createSaleMutation || isSyncingRef.current || !navigator.onLine) return;

    const queuedSales = await getPendingOfflineSales();
    if (queuedSales.length === 0) return;

    isSyncingRef.current = true;
    setIsSyncing(true);

    let syncedCount = 0;
    let failedCount = 0;

    for (const sale of queuedSales) {
      try {
        await createSaleMutation({
          items: sale.items,
          payment_method: sale.payment_method,
          amount_paid: sale.amount_paid,
          table_number: sale.table_number,
          customer: sale.customer,
          terminal_id: sale.terminal_id,
          offline_bill_number: sale.offline_bill_number,
        });

        if (sale.id) {
          await removeOfflineSale(sale.id);
        }
        syncedCount++;
      } catch (err: any) {
        console.error("Failed to sync offline sale", sale.offline_bill_number, err);
        failedCount++;
        if (sale.id) {
          await updateOfflineSaleError(sale.id, err?.message || "Sync failed");
        }
      }
    }

    await refreshPendingCount();
    isSyncingRef.current = false;
    setIsSyncing(false);

    if (syncedCount > 0) {
      toast.success(`Successfully synced ${syncedCount} offline ${syncedCount === 1 ? "sale" : "sales"} to ledger!`);
    }
    if (failedCount > 0) {
      toast.error(`${failedCount} offline ${failedCount === 1 ? "sale" : "sales"} could not be synced. Will retry shortly.`);
    }
  }, [createSaleMutation, refreshPendingCount]);

  return {
    isOnline,
    pendingCount,
    isSyncing,
    triggerSync,
    refreshPendingCount,
  };
}
