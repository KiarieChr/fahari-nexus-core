import React, { useState, useMemo, useEffect, useRef } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  ShoppingCart,
  Search,
  Barcode,
  Loader2,
  Plus,
  Minus,
  Trash2,
  CheckCircle2,
  XCircle,
  Utensils,
  Wine,
  Store,
  ChevronRight,
  ClipboardList,
  Users,
  Coins,
  Package,
  AlertCircle,
  X,
  Phone,
  Smartphone,
  Printer,
  Receipt,
  RotateCcw,
  DollarSign,
  Check,
  Layers,
  Tag,
  CreditCard,
  UserCheck,
  RefreshCw,
  Clock,
} from "lucide-react";
import {
  useProducts,
  useCategories,
  useCreateSale,
  Product,
  useCompany,
  useCreateKDSOrder,
  useTables,
  useCustomers,
  useInventorySettings,
  useMpesaStkPush,
  useMpesaTransactions,
  useLinkMpesaTransaction,
  useUserProfile,
  usePOSTerminals,
  useBranches,
  useLogActivity,
} from "@/lib/api-hooks";
import { cn } from "@/lib/utils";
import { usePrint } from "@/hooks/usePrint";
import { BillTemplate } from "@/components/pos/BillTemplate";
import { KOTTemplate } from "@/components/pos/KOTTemplate";
import { PinPad } from "@/components/pos/PinPad";
import { useOfflineSync } from "@/hooks/useOfflineSync";
import { queueOfflineSale } from "@/lib/offline-pos-store";
import { useWakeLock } from "@/hooks/useWakeLock";
import { NetworkStatusPill } from "@/components/pos/NetworkStatusPill";
import { PwaInstallBanner } from "@/components/pwa/PwaInstallBanner";
import { toast } from "sonner";

export const Route = createFileRoute("/pos")({
  head: () => ({
    meta: [
      { title: "Point of Sale (POS) — Fahari Nexus" },
      { name: "description", content: "Fast omnichannel billing, barcode scanning, and multi-channel checkout." },
    ],
  }),
  component: PosPage,
});

type PosSection = "general" | "restaurant" | "bar";

interface CartItem extends Product {
  quantity: number;
}

const sectionConfig: Record<
  PosSection,
  { label: string; icon: React.ComponentType<{ className?: string }>; color: string; badgeBg: string; text: string }
> = {
  general: { label: "Retail Shop", icon: Store, color: "bg-indigo-600", badgeBg: "bg-indigo-50 border-indigo-200 text-indigo-700", text: "text-indigo-600" },
  restaurant: { label: "Restaurant", icon: Utensils, color: "bg-amber-600", badgeBg: "bg-amber-50 border-amber-200 text-amber-700", text: "text-amber-600" },
  bar: { label: "Bar & Lounge", icon: Wine, color: "bg-purple-600", badgeBg: "bg-purple-50 border-purple-200 text-purple-700", text: "text-purple-600" },
};

function ProductImage({
  src,
  alt,
  categoryType,
  className,
  compact = false,
}: {
  src?: string | null;
  alt: string;
  categoryType?: string;
  className?: string;
  compact?: boolean;
}) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  const normalizedSrc = useMemo(() => {
    if (!src) return null;
    const trimmed = String(src).trim();
    if (!trimmed || trimmed === "null" || trimmed === "undefined" || trimmed === "none") return null;
    if (trimmed.startsWith("http://") || trimmed.startsWith("https://") || trimmed.startsWith("data:")) {
      return trimmed;
    }
    const apiBase = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";
    const base = apiBase.endsWith("/") ? apiBase.slice(0, -1) : apiBase;
    const path = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
    return `${base}${path.startsWith("/media/") ? path : `/media${path}`}`;
  }, [src]);

  if (!normalizedSrc || hasError) {
    if (compact) {
      return (
        <div className={cn("size-full flex flex-col items-center justify-center bg-slate-100/80 border border-slate-200/80 rounded-xl text-slate-400 p-1 text-center select-none", className)}>
          {categoryType === "restaurant" ? (
            <Utensils className="size-4 text-amber-500" />
          ) : categoryType === "bar" ? (
            <Wine className="size-4 text-purple-500" />
          ) : (
            <Package className="size-4 text-indigo-500" />
          )}
        </div>
      );
    }

    return (
      <div className={cn("size-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100/90 border border-dashed border-slate-200/90 rounded-xl p-2 text-center select-none group-hover:border-indigo-300 transition-colors", className)}>
        <div className="size-8 rounded-xl bg-white shadow-2xs flex items-center justify-center mb-1 text-slate-400 border border-slate-200/60">
          {categoryType === "restaurant" ? (
            <Utensils className="size-4 text-amber-500" />
          ) : categoryType === "bar" ? (
            <Wine className="size-4 text-purple-500" />
          ) : (
            <Package className="size-4 text-indigo-500" />
          )}
        </div>
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider leading-tight">
          Image Not Set
        </span>
      </div>
    );
  }

  return (
    <img
      src={normalizedSrc}
      alt=""
      aria-label={alt}
      onError={() => setHasError(true)}
      className={cn("size-full object-cover", className)}
    />
  );
}

function PosPage() {
  const { data: company } = useCompany();
  const { data: profile } = useUserProfile();
  const { data: invSettings } = useInventorySettings();
  const { data: categoriesData } = useCategories();
  const { data: tablesData } = useTables();
  const { data: customersData } = useCustomers();
  const { data: posTerminals = [] } = usePOSTerminals();

  const [terminalId, setTerminalId] = useState<string>("");
  const [terminalName, setTerminalName] = useState<string>("");
  useEffect(() => {
    let id = localStorage.getItem("fahari-terminal-id");
    if (!id) {
      id = "POS-" + Math.random().toString(36).substring(2, 6).toUpperCase();
      localStorage.setItem("fahari-terminal-id", id);
    }
    setTerminalId(id);
    setTerminalName(localStorage.getItem("fahari-terminal-name") || "");
  }, []);

  const [activeSection, setActiveSection] = useState<PosSection>("general");
  const [searchQuery, setSearchQuery] = useState("");
  const [barcodeInput, setBarcodeInput] = useState("");
  const [isBarcodeFocused, setIsBarcodeFocused] = useState(false);
  const barcodeInputRef = useRef<HTMLInputElement>(null);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("all");
  const [selectedTableNumber, setSelectedTableNumber] = useState<string>("");
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>("");

  const [cart, setCart] = useState<CartItem[]>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("fahari-pos-cart");
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch (e) {
          console.error("Failed to parse cart", e);
        }
      }
    }
    return [];
  });

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("fahari-pos-cart", JSON.stringify(cart));
    }
  }, [cart]);

  const { data: productsData, isLoading: loadingProducts } = useProducts({ is_pos: true });
  const allProducts = useMemo(() => productsData?.results || [], [productsData]);

  // Section & Category Filter
  const filteredProducts = useMemo(() => {
    return allProducts.filter((p) => {
      // 1. Section match
      if (activeSection === "restaurant") {
        if (p.product_type !== "menu_item" && p.category_type !== "restaurant") return false;
      } else if (activeSection === "bar") {
        const catName = (p.category_name || "").toLowerCase();
        const isBar = p.category_type === "bar" || catName.includes("bar") || catName.includes("beer") || catName.includes("wine") || catName.includes("whiskey");
        if (!isBar) return false;
      }

      // 2. Category pill match
      if (selectedCategoryId !== "all" && String((p as any).category || p.category_name) !== String(selectedCategoryId)) {
        return false;
      }

      // 3. Search query match
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const nameMatch = p.name.toLowerCase().includes(q);
        const skuMatch = p.sku?.toLowerCase().includes(q);
        const barcodeMatch = (p as any).barcode?.toLowerCase().includes(q);
        if (!nameMatch && !skuMatch && !barcodeMatch) return false;
      }

      return true;
    });
  }, [allProducts, activeSection, selectedCategoryId, searchQuery]);

  const isProductOutOfStock = (product: Product) => {
    if (invSettings?.allow_negative_inventory) return false;
    if (product.product_type === "service") return false;
    if (product.product_type === "menu_item") {
      return (product.portions_available ?? 0) <= 0;
    }
    return (product.stock_quantity ?? 0) <= 0;
  };

  const hasPortionShortage = useMemo(() => {
    return cart.some((item) => {
      if (item.product_type === "service") return false;
      if (invSettings?.allow_negative_inventory) return false;
      if (item.product_type === "menu_item") {
        return (item.portions_available ?? 0) < item.quantity;
      }
      return (item.stock_quantity ?? 0) < item.quantity;
    });
  }, [cart, invSettings]);

  const addToCart = (product: Product) => {
    if (isProductOutOfStock(product)) {
      setCheckoutError(
        `Cannot add ${product.name}: Insufficient stock/portions (${
          product.product_type === "menu_item"
            ? `${product.portions_available ?? 0} portions`
            : `${product.stock_quantity ?? 0} units`
        } available).`
      );
      return;
    }

    setCart((prev) => {
      const existing = prev.find((i) => i.id === product.id);
      if (existing) {
        const maxAvail =
          product.product_type === "menu_item"
            ? (product.portions_available ?? Infinity)
            : (product.stock_quantity ?? Infinity);
        if (!invSettings?.allow_negative_inventory && existing.quantity >= maxAvail) {
          setCheckoutError(`Cannot add more ${product.name}: Only ${maxAvail} available.`);
          return prev;
        }
        return prev.map((i) => (i.id === product.id ? { ...i, quantity: i.quantity + 1 } : i));
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const updateQuantity = (productId: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.id === productId) {
            const nextQty = item.quantity + delta;
            return nextQty > 0 ? { ...item, quantity: nextQty } : null;
          }
          return item;
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const removeFromCart = (productId: number) => {
    setCart((prev) => prev.filter((i) => i.id !== productId));
  };

  const [showClearCartPinPad, setShowClearCartPinPad] = useState(false);
  const handleClearCart = () => {
    if (cart.length === 0) return;
    if (company?.require_manager_to_clear_cart) {
      setShowClearCartPinPad(true);
    } else {
      setCart([]);
    }
  };

  const subtotal = useMemo(() => cart.reduce((sum, i) => sum + i.selling_price * i.quantity, 0), [cart]);
  const tax = useMemo(() => (company?.tax_rate ? subtotal * (company.tax_rate / 100) : 0), [subtotal, company]);
  const total = subtotal + tax;

  // Modals & State
  const [showCashCheckoutModal, setShowCashCheckoutModal] = useState(false);
  const [showMpesaModal, setShowMpesaModal] = useState(false);
  const [mpesaPhone, setMpesaPhone] = useState("");
  const [mpesaTab, setMpesaTab] = useState<"stk" | "received">("stk");
  const [mpesaSearch, setMpesaSearch] = useState("");
  const [activeCheckoutReqId, setActiveCheckoutReqId] = useState<string | null>(null);
  const [linkingTxId, setLinkingTxId] = useState<number | null>(null);
  const [cashTendered, setCashTendered] = useState<number>(0);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleBarcodeScan = (rawCode: string) => {
    const code = rawCode.trim().toLowerCase();
    if (!code) return;

    const match = allProducts.find((p: any) => {
      const pBarcode = (p.barcode || "").trim().toLowerCase();
      const pSku = (p.sku || "").trim().toLowerCase();
      return (pBarcode && pBarcode === code) || (pSku && pSku === code);
    });

    if (match) {
      addToCart(match);
      toast.success(`Scanned: ${match.name}`, { duration: 1500 });
      setBarcodeInput("");
    } else {
      toast.error(`No product found for barcode/SKU "${rawCode.trim()}"`);
      setBarcodeInput("");
    }
    barcodeInputRef.current?.focus();
  };

  // Keep barcode scanner focused in Retail mode whenever no modal or other input is active
  useEffect(() => {
    if (activeSection !== "general") return;
    if (showCashCheckoutModal || showMpesaModal || showClearCartPinPad) return;

    const timer = setTimeout(() => {
      const activeTag = document.activeElement?.tagName;
      if (activeTag !== "INPUT" && activeTag !== "TEXTAREA" && activeTag !== "SELECT") {
        barcodeInputRef.current?.focus();
      }
    }, 60);

    return () => clearTimeout(timer);
  }, [activeSection, showCashCheckoutModal, showMpesaModal, showClearCartPinPad, cart]);

  useEffect(() => {
    if (activeSection !== "general") return;

    const handleDocumentClick = (e: MouseEvent) => {
      if (showCashCheckoutModal || showMpesaModal || showClearCartPinPad) return;
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const tag = target.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.closest("select, input, textarea")) {
        return;
      }
      setTimeout(() => {
        const activeTag = document.activeElement?.tagName;
        if (activeTag !== "INPUT" && activeTag !== "TEXTAREA" && activeTag !== "SELECT") {
          barcodeInputRef.current?.focus();
        }
      }, 40);
    };

    document.addEventListener("click", handleDocumentClick);
    return () => document.removeEventListener("click", handleDocumentClick);
  }, [activeSection, showCashCheckoutModal, showMpesaModal, showClearCartPinPad]);

  const { mutateAsync: createSale } = useCreateSale();
  const { mutateAsync: createKDSOrder } = useCreateKDSOrder();
  const { mutateAsync: triggerStkPush } = useMpesaStkPush();
  const { mutateAsync: linkMpesaTransaction } = useLinkMpesaTransaction();

  const {
    data: completedMpesaData,
    isLoading: loadingMpesaTx,
    isFetching: fetchingMpesaTx,
    refetch: refetchMpesaTx,
  } = useMpesaTransactions({
    status: "SUCCESS",
    unlinked: true,
    search: mpesaSearch.trim() || undefined,
    enabled: showMpesaModal && mpesaTab === "received",
  });

  const { data: stkPollData } = useMpesaTransactions({
    checkout_request_id: activeCheckoutReqId || undefined,
    enabled: showMpesaModal && !!activeCheckoutReqId,
  });

  const completedMpesaTransactions = useMemo(() => {
    const list = completedMpesaData?.results || [];
    return [...list].sort((a, b) => {
      const aMatch = Math.abs(Number(a.amount) - total) < 0.01 ? 1 : 0;
      const bMatch = Math.abs(Number(b.amount) - total) < 0.01 ? 1 : 0;
      return bMatch - aMatch;
    });
  }, [completedMpesaData, total]);

  useEffect(() => {
    if (!activeCheckoutReqId || !stkPollData?.results?.length) return;
    const tx = stkPollData.results.find((t: any) => t.checkout_request_id === activeCheckoutReqId);
    if (!tx) return;

    if (tx.status === "SUCCESS") {
      toast.success("M-Pesa Payment Confirmed", {
        description: `Receipt ${tx.mpesa_receipt_number || "verified"} — KES ${Number(tx.amount).toLocaleString()}`,
      });
      setActiveCheckoutReqId(null);
      executeSale("mpesa", Number(tx.amount || total), tx.id);
    } else if (tx.status === "FAILED" || tx.status === "CANCELLED") {
      setCheckoutError(tx.result_desc || "M-Pesa prompt was cancelled or failed.");
      setActiveCheckoutReqId(null);
      setIsSubmitting(false);
    }
  }, [stkPollData, activeCheckoutReqId]);
  const { printElement } = usePrint();
  const billRef = useRef<HTMLDivElement>(null);
  const [lastCompletedBill, setLastCompletedBill] = useState<any>(null);
  const [showReceiptPreview, setShowReceiptPreview] = useState(false);

  // Screen Wake Lock & PWA Offline Sync Engine
  useWakeLock(true);
  const { isOnline, pendingCount, isSyncing, triggerSync, refreshPendingCount } = useOfflineSync(createSale);

  const executeSale = async (
    paymentMethod: "cash" | "mpesa" | "credit",
    amountPaid: number,
    mpesaTransactionId?: number
  ) => {
    if (cart.length === 0) return;
    if (hasPortionShortage) {
      setCheckoutError("Cart contains items exceeding available portion stock. Please adjust quantities.");
      return;
    }

    setIsSubmitting(true);
    setCheckoutError(null);

    const payload: any = {
      items: cart.map((i) => ({
        product: i.id,
        quantity: i.quantity,
        unit_price: i.selling_price,
        total_price: i.selling_price * i.quantity,
        name: i.name,
      })),
      payment_method: paymentMethod,
      amount_paid: amountPaid,
      table_number: selectedTableNumber || null,
      customer: selectedCustomerId ? Number(selectedCustomerId) : null,
      terminal_id: terminalId,
    };

    // 1. Offline Mode Fast-Path: If device is offline, queue directly in IndexedDB
    if (!navigator.onLine) {
      const offlineBillNum = `OFF-${Date.now().toString().slice(-6)}`;
      try {
        await queueOfflineSale({
          offline_bill_number: offlineBillNum,
          items: payload.items,
          payment_method: paymentMethod,
          amount_paid: amountPaid,
          table_number: selectedTableNumber || null,
          customer: selectedCustomerId ? Number(selectedCustomerId) : null,
          terminal_id: terminalId,
          subtotal,
          tax,
          total,
          staff_name: profile?.username || "Cashier",
        });

        await refreshPendingCount();
        toast.info("Offline Sale Recorded", {
          description: `Bill ${offlineBillNum} saved to terminal. Will sync once internet resumes.`,
        });

        setLastCompletedBill({
          billNumber: offlineBillNum,
          items: cart.map((i) => ({ name: i.name, quantity: i.quantity, price: i.selling_price })),
          subtotal,
          tax,
          total,
          tableNumber: selectedTableNumber || "Takeaway",
          staffName: profile?.username || "Cashier",
          paymentMethod: `${paymentMethod.toUpperCase()} (OFFLINE)`,
          amountPaid,
          changeAmount: Math.max(0, amountPaid - total),
        });

        setCart([]);
        setShowCashCheckoutModal(false);
        setShowMpesaModal(false);
      } catch (dbErr: any) {
        setCheckoutError("Failed to save offline sale to device storage: " + dbErr?.message);
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    // 2. Online Mode Path with Network Drop Fallback
    try {
      const saleResult = await createSale(payload);

      if (mpesaTransactionId && saleResult?.id) {
        try {
          await linkMpesaTransaction({ id: mpesaTransactionId, sale_id: saleResult.id });
        } catch (linkErr) {
          console.warn("Could not link M-Pesa transaction:", linkErr);
        }
      }

      // If restaurant/bar, also post to KDS
      if (activeSection !== "general") {
        try {
          await createKDSOrder({
            table_number: selectedTableNumber || "Bar Walk-in",
            order_type: activeSection === "restaurant" ? "dine_in" : "bar",
            items: cart.map((i) => ({
              name: i.name,
              quantity: i.quantity,
              notes: "",
            })),
          });
        } catch (kdsErr) {
          console.warn("KDS order dispatch note:", kdsErr);
        }
      }

      const selectedCust = customers.find((c: any) => String(c.id) === String(selectedCustomerId));
      const activeTerm = posTerminals.find((t: any) => t.code === terminalId);
      setLastCompletedBill({
        billNumber: saleResult?.sale_number || saleResult?.receipt_number || `BN-${Date.now().toString().slice(-6)}`,
        transactionId: saleResult?.sale_number || "",
        items: cart.map((i) => ({ name: i.name, quantity: i.quantity, price: i.selling_price })),
        subtotal,
        tax,
        total,
        tableNumber: selectedTableNumber || "Takeaway",
        staffName: profile?.username || "Cashier",
        customerName: saleResult?.customer_name || selectedCust?.name || "",
        customerPhone: saleResult?.customer_phone || selectedCust?.phone || "",
        paymentMethod: paymentMethod.toUpperCase(),
        paymentStatus: paymentMethod === "credit" ? "UNPAID" : "PAID",
        amountPaid,
        changeAmount: Math.max(0, amountPaid - total),
        debtAmount: paymentMethod === "credit" ? Math.max(0, total - amountPaid) : 0,
        mpesaPhone: mpesaPhone || saleResult?.mpesa_phone || "",
        mpesaTill: saleResult?.mpesa_till_number || activeTerm?.mpesa_till_number || "",
        mpesaCode: saleResult?.mpesa_receipt_number || "",
        terminalId: saleResult?.terminal_id || terminalId || "POS-01",
        isEtimsEnabled: Boolean(saleResult?.etims_enabled || saleResult?.etims_cu_id),
        kraPin: saleResult?.etims_kra_pin || company?.tax_id || "",
        cuId: saleResult?.etims_cu_id || "",
        serialNumber: saleResult?.etims_serial_number || activeTerm?.etims_serial_number || "",
        qrUrl: saleResult?.etims_qr_url || "",
        etimsMode: saleResult?.etims_mode || "",
        etimsStatus: saleResult?.etims_status || "",
      });
      setShowReceiptPreview(true);

      setCart([]);
      setShowCashCheckoutModal(false);
      setShowMpesaModal(false);
      setActiveCheckoutReqId(null);
      setLinkingTxId(null);
    } catch (err: any) {
      // If server dropped connection or network failed, gracefully fallback to local queue
      const isNetworkDrop = !navigator.onLine || !err?.response || err?.message === "Network Error" || err?.code === "ERR_NETWORK";
      if (isNetworkDrop) {
        const offlineBillNum = `OFF-${Date.now().toString().slice(-6)}`;
        try {
          await queueOfflineSale({
            offline_bill_number: offlineBillNum,
            items: payload.items,
            payment_method: paymentMethod,
            amount_paid: amountPaid,
            table_number: selectedTableNumber || null,
            customer: selectedCustomerId ? Number(selectedCustomerId) : null,
            terminal_id: terminalId,
            subtotal,
            tax,
            total,
            staff_name: profile?.username || "Cashier",
          });
          await refreshPendingCount();
          toast.warning("Server Unreachable — Sale Queued Locally", {
            description: `Bill ${offlineBillNum} safely saved to terminal. Will auto-sync when connection restores.`,
          });
          setLastCompletedBill({
            billNumber: offlineBillNum,
            items: cart.map((i) => ({ name: i.name, quantity: i.quantity, price: i.selling_price })),
            subtotal,
            tax,
            total,
            tableNumber: selectedTableNumber || "Takeaway",
            staffName: profile?.username || "Cashier",
            paymentMethod: `${paymentMethod.toUpperCase()} (OFFLINE)`,
            amountPaid,
            changeAmount: Math.max(0, amountPaid - total),
          });
          setCart([]);
          setShowCashCheckoutModal(false);
          setShowMpesaModal(false);
          return;
        } catch (queueErr) {
          console.error("Local queue failed", queueErr);
        }
      }

      const msg = err?.response?.data?.error || err?.response?.data?.detail || err?.message || "Failed to process sale.";
      setCheckoutError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePrintReceipt = () => {
    if (billRef.current) {
      printElement(billRef.current);
    }
  };

  return (
    <div className="flex h-screen bg-[#f1f5f9] overflow-hidden font-sans">
      {/* Receipt Preview Modal */}
      {showReceiptPreview && lastCompletedBill && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900">Receipt Preview — {lastCompletedBill.billNumber}</h3>
              <button
                type="button"
                onClick={() => setShowReceiptPreview(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 bg-slate-100 flex justify-center">
              <div className="bg-white shadow-sm rounded-lg overflow-hidden border border-slate-200">
                <BillTemplate
                  ref={billRef}
                  businessName={company?.name || "Fahari Nexus"}
                  address={company?.address || company?.primary_address || ""}
                  phone={company?.phone || company?.phone_number || ""}
                  tableNumber={lastCompletedBill.tableNumber}
                  waiterName={lastCompletedBill.staffName}
                  staffName={lastCompletedBill.staffName}
                  billNumber={lastCompletedBill.billNumber}
                  transactionId={lastCompletedBill.transactionId}
                  customerName={lastCompletedBill.customerName}
                  customerPhone={lastCompletedBill.customerPhone}
                  items={lastCompletedBill.items}
                  subtotal={lastCompletedBill.subtotal}
                  tax={lastCompletedBill.tax}
                  total={lastCompletedBill.total}
                  paymentMethod={lastCompletedBill.paymentMethod}
                  paymentStatus={lastCompletedBill.paymentStatus}
                  amountPaid={lastCompletedBill.amountPaid}
                  changeAmount={lastCompletedBill.changeAmount}
                  debtAmount={lastCompletedBill.debtAmount}
                  mpesaPhone={lastCompletedBill.mpesaPhone}
                  mpesaTill={lastCompletedBill.mpesaTill}
                  mpesaCode={lastCompletedBill.mpesaCode}
                  terminalId={lastCompletedBill.terminalId || terminalId}
                  isEtimsEnabled={lastCompletedBill.isEtimsEnabled}
                  kraPin={lastCompletedBill.kraPin}
                  cuId={lastCompletedBill.cuId}
                  serialNumber={lastCompletedBill.serialNumber}
                  qrUrl={lastCompletedBill.qrUrl}
                  etimsMode={lastCompletedBill.etimsMode}
                  etimsStatus={lastCompletedBill.etimsStatus}
                />
              </div>
            </div>
            <div className="px-5 py-3.5 border-t border-slate-100 bg-white flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowReceiptPreview(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Done / New Sale
              </button>
              <button
                type="button"
                onClick={() => {
                  if (billRef.current) printElement(billRef.current);
                }}
                className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="size-3.5" /> Print Receipt
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Catalog View */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header Navigation */}
        <header className="bg-white border-b border-slate-200/90 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shrink-0 shadow-2xs z-20">
          {posTerminals.length > 0 && (
            <select
              value={terminalId}
              onChange={(e) => {
                const code = e.target.value;
                const found = posTerminals.find((t: any) => t.code === code);
                setTerminalId(code);
                setTerminalName(found?.name || "");
                localStorage.setItem("fahari-terminal-id", code);
                localStorage.setItem("fahari-terminal-name", found?.name || "");
              }}
              title={terminalName || "Select POS Terminal"}
              className="h-9 px-3 rounded-xl bg-slate-100 border border-slate-200 text-xs font-bold text-slate-800"
            >
              {!posTerminals.some((t: any) => t.code === terminalId) && terminalId && (
                <option value={terminalId}>{terminalId} (Device)</option>
              )}
              {posTerminals.map((t: any) => (
                <option key={t.id} value={t.code}>
                  {t.code} — {t.name}
                </option>
              ))}
            </select>
          )}
          {/* Section Switcher Pills */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-100/90 rounded-2xl border border-slate-200/80">
            {(Object.keys(sectionConfig) as PosSection[]).map((sec) => {
              const cfg = sectionConfig[sec];
              const Icon = cfg.icon;
              const isActive = activeSection === sec;
              return (
                <button
                  key={sec}
                  onClick={() => {
                    setActiveSection(sec);
                    setSelectedCategoryId("all");
                  }}
                  className={cn(
                    "flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer",
                    isActive
                      ? "bg-white text-slate-900 shadow-2xs border border-slate-200/60"
                      : "text-slate-500 hover:text-slate-900 hover:bg-white/50"
                  )}
                >
                  <Icon className={cn("size-3.5", isActive ? cfg.text : "text-slate-400")} />
                  {cfg.label}
                </button>
              );
            })}
          </div>

          {/* Dedicated Always-Focused Barcode Scanner (Retail Mode) */}
          {activeSection === "general" && (
            <div className="relative flex-1 max-w-xs min-w-[210px]">
              <Barcode
                className={cn(
                  "absolute left-3 top-1/2 -translate-y-1/2 size-4 transition-colors",
                  isBarcodeFocused ? "text-emerald-600" : "text-slate-400"
                )}
              />
              <input
                ref={barcodeInputRef}
                type="text"
                autoFocus
                placeholder="Scan barcode / SKU..."
                value={barcodeInput}
                onChange={(e) => setBarcodeInput(e.target.value)}
                onFocus={() => setIsBarcodeFocused(true)}
                onBlur={() => {
                  setIsBarcodeFocused(false);
                  if (
                    activeSection === "general" &&
                    !showCashCheckoutModal &&
                    !showMpesaModal &&
                    !showClearCartPinPad
                  ) {
                    setTimeout(() => {
                      const activeTag = document.activeElement?.tagName;
                      if (activeTag !== "INPUT" && activeTag !== "TEXTAREA" && activeTag !== "SELECT") {
                        barcodeInputRef.current?.focus();
                      }
                    }, 80);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleBarcodeScan(barcodeInput);
                  }
                }}
                className={cn(
                  "w-full rounded-xl pl-9 pr-16 py-2 text-xs font-bold text-slate-900 placeholder:text-slate-400 focus:outline-none transition-all",
                  isBarcodeFocused
                    ? "bg-emerald-50/60 border border-emerald-400 ring-2 ring-emerald-500/20"
                    : "bg-slate-50 border border-slate-200/90"
                )}
              />
              <span
                className={cn(
                  "absolute right-2 top-1/2 -translate-y-1/2 text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded",
                  isBarcodeFocused
                    ? "bg-emerald-600 text-white"
                    : "bg-slate-200 text-slate-500"
                )}
              >
                {isBarcodeFocused ? "READY" : "SCAN"}
              </span>
            </div>
          )}

          {/* Search Bar */}
          <div className="relative flex-1 max-w-md min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search products, SKU or barcode..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200/90 rounded-xl pl-9 pr-3.5 py-2 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>

          {/* Table / Customer Selectors */}
          <div className="flex items-center gap-2.5">
            {activeSection !== "general" && (
              <select
                value={selectedTableNumber}
                onChange={(e) => setSelectedTableNumber(e.target.value)}
                className="bg-slate-50 border border-slate-200/90 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-700 focus:outline-none"
              >
                <option value="">Walk-in / Bar Counter</option>
                {((Array.isArray(tablesData) ? tablesData : tablesData?.results) || []).map((t: any) => (
                  <option key={t.id} value={t.number}>
                    Table {t.number} ({t.status})
                  </option>
                ))}
              </select>
            )}

            <select
              value={selectedCustomerId}
              onChange={(e) => setSelectedCustomerId(e.target.value)}
              className="bg-slate-50 border border-slate-200/90 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-700 focus:outline-none"
            >
              <option value="">Walk-in Customer</option>
              {((Array.isArray(customersData) ? customersData : customersData?.results) || []).map((c: any) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.phone || "No phone"})
                </option>
              ))}
            </select>

            {/* Offline Status & PWA Install Controls */}
            <div className="flex items-center gap-2">
              <NetworkStatusPill
                isOnline={isOnline}
                pendingCount={pendingCount}
                isSyncing={isSyncing}
                onSync={triggerSync}
              />
              <PwaInstallBanner />
            </div>
          </div>
        </header>

        {/* Categories Capsule Bar */}
        <div className="bg-white border-b border-slate-200/80 px-5 py-2.5 flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0">
          <button
            onClick={() => setSelectedCategoryId("all")}
            className={cn(
              "px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer",
              selectedCategoryId === "all"
                ? "bg-slate-900 text-white shadow-2xs"
                : "bg-slate-50 border border-slate-200/80 text-slate-600 hover:bg-slate-100"
            )}
          >
            All Categories
          </button>
          {((Array.isArray(categoriesData) ? categoriesData : categoriesData?.results) || []).map((cat: any) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategoryId(String(cat.id))}
              className={cn(
                "px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer",
                selectedCategoryId === String(cat.id)
                  ? "bg-slate-900 text-white shadow-2xs"
                  : "bg-slate-50 border border-slate-200/80 text-slate-600 hover:bg-slate-100"
              )}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Global Error Banner */}
        {checkoutError && (
          <div className="mx-5 mt-4 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 flex items-center justify-between text-xs font-bold animate-in fade-in">
            <div className="flex items-center gap-2">
              <AlertCircle className="size-4 shrink-0 text-rose-600" />
              <span>{checkoutError}</span>
            </div>
            <button onClick={() => setCheckoutError(null)} className="text-rose-400 hover:text-rose-600">
              <X className="size-4" />
            </button>
          </div>
        )}

        {/* Product Grid */}
        <div className="flex-1 overflow-y-auto p-5 custom-scrollbar">
          {loadingProducts ? (
            <div className="h-64 flex flex-col items-center justify-center text-slate-400">
              <Loader2 className="size-8 animate-spin text-indigo-600 mb-2" />
              <span className="text-xs font-bold">Loading POS Catalog...</span>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center text-slate-400 text-xs">
              <Package className="size-10 opacity-30 mb-2" />
              <span className="font-bold">No products match current filters</span>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3.5">
              {filteredProducts.map((p) => {
                const isOutOfStock = isProductOutOfStock(p);
                const portions = p.portions_available ?? 0;
                const stockQty = p.stock_quantity ?? 0;

                return (
                  <button
                    key={p.id}
                    disabled={isOutOfStock}
                    onClick={() => addToCart(p)}
                    className={cn(
                      "group flex flex-col justify-between p-3 rounded-2xl border transition-all text-left shadow-2xs relative overflow-hidden select-none",
                      isOutOfStock
                        ? "bg-slate-50/70 border-slate-200/80 opacity-60 cursor-not-allowed"
                        : "bg-white border-slate-200/90 hover:border-indigo-400 hover:shadow-md active:scale-[0.98] cursor-pointer"
                    )}
                  >
                    <div className="w-full aspect-square rounded-xl mb-2.5 overflow-hidden relative shadow-inner bg-slate-50">
                      <ProductImage
                        src={p.image_url || p.image}
                        alt={p.name}
                        categoryType={p.category_type}
                      />

                      {/* Stock / Portion Badge */}
                      <div className="absolute top-2 right-2">
                        {p.product_type === "service" ? (
                          <span className="px-2 py-0.5 rounded-full bg-slate-900/80 text-[10px] font-bold text-white backdrop-blur-md">
                            Unlimited
                          </span>
                        ) : isOutOfStock ? (
                          <span className="px-2 py-0.5 rounded-full bg-rose-500 text-[10px] font-black text-white shadow-xs">
                            Sold Out
                          </span>
                        ) : p.product_type === "menu_item" ? (
                          <span
                            className={cn(
                              "px-2 py-0.5 rounded-full text-[10px] font-bold backdrop-blur-md shadow-xs",
                              portions < 5
                                ? "bg-amber-500 text-white animate-pulse"
                                : "bg-slate-900/80 text-white"
                            )}
                          >
                            {portions} portions
                          </span>
                        ) : (
                          <span
                            className={cn(
                              "px-2 py-0.5 rounded-full text-[10px] font-bold backdrop-blur-md shadow-xs",
                              stockQty < 5
                                ? "bg-amber-500 text-white"
                                : "bg-slate-900/80 text-white"
                            )}
                          >
                            {stockQty} left
                          </span>
                        )}
                      </div>
                    </div>

                    <div>
                      <h4 className="font-bold text-xs text-slate-800 leading-tight mb-1 truncate w-full group-hover:text-indigo-600 transition-colors">
                        {p.name}
                      </h4>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                          {p.sku || "SKU"}
                        </span>
                        <p className="text-indigo-600 font-black text-xs tabular-nums">
                          <span className="text-[10px] font-bold text-slate-400 mr-0.5">KES</span>
                          {p.selling_price.toLocaleString()}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Cart Checkout Sidebar */}
      <aside className="w-80 md:w-96 bg-white border-l border-slate-200/90 flex flex-col h-full shrink-0 shadow-sm z-30">
        {/* Sidebar Header */}
        <div className="p-4 border-b border-slate-200/80 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl border border-indigo-100">
              <ShoppingCart className="size-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900">Current Order</h3>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                {cart.length} {cart.length === 1 ? "Item" : "Items"}
              </p>
            </div>
          </div>
          {cart.length > 0 && (
            <button
              onClick={handleClearCart}
              className="text-xs font-bold text-rose-500 hover:text-rose-700 flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="size-3" />
              Clear
            </button>
          )}
        </div>

        {/* Portion Shortage Warning in Cart */}
        {hasPortionShortage && (
          <div className="p-2.5 bg-rose-50 border-b border-rose-200 text-rose-700 text-[11px] font-bold flex items-center gap-2">
            <AlertCircle className="size-4 shrink-0 text-rose-600" />
            <span>Some items exceed kitchen portions / stock. Adjust quantity.</span>
          </div>
        )}

        {/* Cart Item List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5 custom-scrollbar">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-400 text-center p-6">
              <ShoppingCart className="size-12 opacity-20 mb-3" />
              <p className="font-bold text-sm text-slate-700 mb-1">Basket is Empty</p>
              <p className="text-xs text-slate-400">Click products from the catalog to add items to this order.</p>
            </div>
          ) : (
            cart.map((item) => {
              const isItemOver =
                item.product_type === "menu_item"
                  ? (item.portions_available ?? 0) < item.quantity
                  : !invSettings?.allow_negative_inventory && (item.stock_quantity ?? 0) < item.quantity;

              return (
                <div
                  key={item.id}
                  className={cn(
                    "p-2.5 rounded-2xl border transition-all flex items-center gap-3 bg-white",
                    isItemOver ? "border-rose-300 bg-rose-50/30" : "border-slate-200/80 shadow-2xs"
                  )}
                >
                  <div className="size-11 rounded-xl bg-slate-50 border border-slate-200/80 overflow-hidden shrink-0">
                    <ProductImage
                      src={item.image_url || item.image}
                      alt={item.name}
                      categoryType={item.category_type}
                      compact
                    />
                  </div>

                  <div className="flex-1 min-w-0">
                    <h5 className="font-bold text-xs text-slate-900 truncate">{item.name}</h5>
                    <p className="text-[11px] font-bold text-indigo-600 tabular-nums">
                      KES {(item.selling_price * item.quantity).toLocaleString()}
                    </p>
                    {isItemOver && (
                      <span className="text-[10px] font-black text-rose-600 block mt-0.5">
                        {item.product_type === "menu_item"
                          ? `Max ${item.portions_available ?? 0} portions`
                          : `Max ${item.stock_quantity ?? 0} units`}
                      </span>
                    )}
                  </div>

                  {/* Quantity Controller */}
                  <div className="flex items-center gap-1.5 bg-slate-100/90 rounded-xl p-1 border border-slate-200/70">
                    <button
                      onClick={() => updateQuantity(item.id, -1)}
                      className="size-6 rounded-lg bg-white shadow-2xs hover:bg-slate-50 flex items-center justify-center text-slate-700 active:scale-95 cursor-pointer"
                    >
                      <Minus className="size-3" />
                    </button>
                    <span className="w-5 text-center text-xs font-bold text-slate-900 tabular-nums">
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => updateQuantity(item.id, 1)}
                      className="size-6 rounded-lg bg-white shadow-2xs hover:bg-slate-50 flex items-center justify-center text-slate-700 active:scale-95 cursor-pointer"
                    >
                      <Plus className="size-3" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Sidebar Summary & Payment Controls */}
        <div className="p-4 border-t border-slate-200/90 bg-slate-50/60 space-y-3 shrink-0">
          <div className="space-y-1.5 text-xs font-bold">
            <div className="flex items-center justify-between text-slate-500">
              <span>Subtotal</span>
              <span className="tabular-nums text-slate-700">KES {subtotal.toLocaleString()}</span>
            </div>
            {company?.tax_rate ? (
              <div className="flex items-center justify-between text-slate-500">
                <span>Tax ({company.tax_rate}%)</span>
                <span className="tabular-nums text-slate-700">KES {tax.toLocaleString()}</span>
              </div>
            ) : null}
            <div className="flex items-center justify-between text-base font-black text-slate-900 pt-1.5 border-t border-slate-200/80">
              <span>Payable Total</span>
              <span className="text-indigo-600 tabular-nums">KES {total.toLocaleString()}</span>
            </div>
          </div>

          {/* Payment Method Action Buttons */}
          <div className="grid grid-cols-3 gap-2 pt-1">
            <button
              disabled={cart.length === 0 || hasPortionShortage}
              onClick={() => {
                setCashTendered(total);
                setShowCashCheckoutModal(true);
              }}
              className={cn(
                "py-3 rounded-2xl font-black text-xs transition-all flex flex-col items-center justify-center gap-1 shadow-2xs cursor-pointer",
                cart.length === 0 || hasPortionShortage
                  ? "bg-slate-200 text-slate-400 cursor-not-allowed"
                  : "bg-emerald-600 hover:bg-emerald-700 text-white active:scale-98 shadow-emerald-500/20"
              )}
            >
              <Coins className="size-4" />
              Cash
            </button>

            <button
              disabled={cart.length === 0 || hasPortionShortage}
              onClick={() => setShowMpesaModal(true)}
              className={cn(
                "py-3 rounded-2xl font-black text-xs transition-all flex flex-col items-center justify-center gap-1 shadow-2xs cursor-pointer",
                cart.length === 0 || hasPortionShortage
                  ? "bg-slate-200 text-slate-400 cursor-not-allowed"
                  : "bg-emerald-800 hover:bg-emerald-900 text-white active:scale-98"
              )}
            >
              <Smartphone className="size-4" />
              M-Pesa
            </button>

            <button
              disabled={cart.length === 0 || hasPortionShortage}
              onClick={() => executeSale("credit", total)}
              className={cn(
                "py-3 rounded-2xl font-black text-xs transition-all flex flex-col items-center justify-center gap-1 shadow-2xs cursor-pointer",
                cart.length === 0 || hasPortionShortage
                  ? "bg-slate-200 text-slate-400 cursor-not-allowed"
                  : "bg-slate-900 hover:bg-slate-800 text-white active:scale-98"
              )}
            >
              <CreditCard className="size-4" />
              Debt/Credit
            </button>
          </div>

          {/* Last Completed Receipt Action */}
          {lastCompletedBill && (
            <button
              onClick={handlePrintReceipt}
              className="w-full py-2 rounded-xl border border-indigo-200 bg-indigo-50/70 text-indigo-700 font-bold text-xs flex items-center justify-center gap-2 hover:bg-indigo-100 transition-colors cursor-pointer"
            >
              <Printer className="size-3.5" />
              Print Receipt ({lastCompletedBill.billNumber})
            </button>
          )}
        </div>
      </aside>

      {/* Cash Checkout Modal */}
      {showCashCheckoutModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 w-full max-w-md shadow-2xl space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="font-black text-base text-slate-900">Cash Payment Checkout</h3>
              <button onClick={() => setShowCashCheckoutModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="size-5" />
              </button>
            </div>

            <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200/80 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">Amount Due</span>
              <span className="text-xl font-black text-indigo-600 tabular-nums">
                KES {total.toLocaleString()}
              </span>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700">Amount Tendered</label>
              <input
                type="number"
                value={cashTendered || ""}
                onChange={(e) => setCashTendered(Number(e.target.value))}
                className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-2.5 text-lg font-black text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />

              {/* Quick Denomination Chips */}
              <div className="flex flex-wrap gap-2 pt-1">
                {[100, 200, 500, 1000, 2000].map((amt) => (
                  <button
                    key={amt}
                    onClick={() => setCashTendered(amt)}
                    className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                  >
                    KES {amt}
                  </button>
                ))}
              </div>
            </div>

            {/* Change Calculation */}
            <div className="p-3.5 bg-emerald-50/70 rounded-2xl border border-emerald-200 flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-800">Change Due</span>
              <span className="text-lg font-black text-emerald-700 tabular-nums">
                KES {Math.max(0, cashTendered - total).toLocaleString()}
              </span>
            </div>

            <div className="flex gap-2.5 pt-2">
              <button
                onClick={() => setShowCashCheckoutModal(false)}
                className="flex-1 py-2.5 rounded-2xl border border-slate-200 font-bold text-xs text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                disabled={isSubmitting || cashTendered < total}
                onClick={() => executeSale("cash", cashTendered)}
                className={cn(
                  "flex-1 py-2.5 rounded-2xl font-black text-xs text-white transition-all shadow-md cursor-pointer",
                  isSubmitting || cashTendered < total
                    ? "bg-slate-300 text-slate-500 cursor-not-allowed"
                    : "bg-emerald-600 hover:bg-emerald-700"
                )}
              >
                {isSubmitting ? "Processing..." : "Complete & Print"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* M-Pesa Checkout Modal (STK Push + Received Payments) */}
      {showMpesaModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 w-full max-w-lg shadow-2xl space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="size-8 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-black text-xs">
                  M
                </div>
                <div>
                  <h3 className="font-black text-base text-slate-900 leading-tight">M-Pesa Checkout</h3>
                  <p className="text-[11px] font-medium text-slate-400">
                    Send STK prompt or match a completed payment
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowMpesaModal(false);
                  setActiveCheckoutReqId(null);
                  setIsSubmitting(false);
                }}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="size-5" />
              </button>
            </div>

            {/* Mode Tabs */}
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-2xl border border-slate-200/80">
              <button
                type="button"
                onClick={() => setMpesaTab("stk")}
                className={cn(
                  "py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer",
                  mpesaTab === "stk"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-500 hover:text-slate-800"
                )}
              >
                <Smartphone className="size-3.5 text-emerald-600" />
                <span>Send STK Push</span>
              </button>
              <button
                type="button"
                onClick={() => setMpesaTab("received")}
                className={cn(
                  "py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer",
                  mpesaTab === "received"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-500 hover:text-slate-800"
                )}
              >
                <CheckCircle2 className="size-3.5 text-emerald-600" />
                <span>Received Payments</span>
              </button>
            </div>

            {/* Payable Total Bar */}
            <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">Payable Total</span>
              <span className="text-xl font-black text-emerald-700 tabular-nums">
                KES {total.toLocaleString()}
              </span>
            </div>

            {mpesaTab === "stk" ? (
              activeCheckoutReqId ? (
                <div className="p-5 bg-emerald-50/60 border border-emerald-200 rounded-2xl text-center space-y-3">
                  <div className="size-11 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                    <Loader2 className="size-5 animate-spin" />
                  </div>
                  <div>
                    <p className="text-sm font-black text-slate-900">Waiting for Customer PIN...</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      STK prompt sent to <span className="font-bold text-slate-700">{mpesaPhone}</span>. Checking Daraja confirmation automatically.
                    </p>
                  </div>
                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveCheckoutReqId(null);
                        setIsSubmitting(false);
                        setMpesaTab("received");
                      }}
                      className="flex-1 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      Check Received Payments
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveCheckoutReqId(null);
                        executeSale("mpesa", total);
                      }}
                      className="flex-1 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-xs font-bold text-white cursor-pointer"
                    >
                      Complete Manually
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">Customer Phone Number</label>
                    <input
                      type="text"
                      placeholder="07XXXXXXXX or 2547XXXXXXXX"
                      value={mpesaPhone}
                      onChange={(e) => setMpesaPhone(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-2.5 text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                    />
                  </div>

                  <div className="flex gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowMpesaModal(false)}
                      className="flex-1 py-2.5 rounded-2xl border border-slate-200 font-bold text-xs text-slate-600 hover:bg-slate-50 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={isSubmitting || !mpesaPhone.trim()}
                      onClick={async () => {
                        try {
                          setIsSubmitting(true);
                          setCheckoutError(null);
                          const stkRes = await triggerStkPush({
                            phone: mpesaPhone,
                            amount: total,
                            reference: selectedTableNumber ? `TBL-${selectedTableNumber}` : "POS-ORDER",
                          });
                          if (stkRes?.CheckoutRequestID) {
                            setActiveCheckoutReqId(stkRes.CheckoutRequestID);
                          } else {
                            await executeSale("mpesa", total);
                          }
                        } catch (err: any) {
                          setCheckoutError(err?.response?.data?.error || err?.message || "M-Pesa prompt failed.");
                          setIsSubmitting(false);
                        }
                      }}
                      className={cn(
                        "flex-1 py-2.5 rounded-2xl font-black text-xs text-white transition-all shadow-md cursor-pointer",
                        isSubmitting || !mpesaPhone.trim()
                          ? "bg-slate-300 text-slate-500 cursor-not-allowed"
                          : "bg-emerald-700 hover:bg-emerald-800"
                      )}
                    >
                      {isSubmitting ? "Prompting..." : "Send STK Push"}
                    </button>
                  </div>
                </>
              )
            ) : (
              <div className="space-y-3">
                {/* Search & Refresh */}
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search phone or M-Pesa receipt code..."
                      value={mpesaSearch}
                      onChange={(e) => setMpesaSearch(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl pl-8 pr-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => refetchMpesaTx()}
                    disabled={fetchingMpesaTx}
                    className="h-9 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    title="Refresh M-Pesa transactions"
                  >
                    <RefreshCw className={cn("size-3.5", fetchingMpesaTx && "animate-spin")} />
                    <span>Refresh</span>
                  </button>
                </div>

                {/* Completed Unlinked Transactions List */}
                <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
                  {loadingMpesaTx ? (
                    <div className="py-10 flex flex-col items-center justify-center text-slate-400 text-xs gap-2">
                      <Loader2 className="size-5 animate-spin text-emerald-600" />
                      <span>Loading completed M-Pesa payments...</span>
                    </div>
                  ) : completedMpesaTransactions.length === 0 ? (
                    <div className="py-8 text-center bg-slate-50 rounded-2xl border border-slate-200/70 px-4">
                      <CheckCircle2 className="size-7 text-slate-300 mx-auto mb-2" />
                      <p className="text-xs font-bold text-slate-700">No unclaimed completed payments</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Verified M-Pesa receipts that have not been linked to an order will appear here.
                      </p>
                    </div>
                  ) : (
                    completedMpesaTransactions.map((tx: any) => {
                      const txAmount = Number(tx.amount || 0);
                      const isExactMatch = Math.abs(txAmount - total) < 0.01;
                      const isInsufficient = txAmount + 0.01 < total;
                      const isRowSubmitting = linkingTxId === tx.id && isSubmitting;
                      return (
                        <div
                          key={tx.id}
                          className={cn(
                            "p-3 rounded-2xl border transition-all flex items-center justify-between gap-3",
                            isExactMatch
                              ? "bg-emerald-50/60 border-emerald-300"
                              : "bg-white border-slate-200 hover:border-slate-300"
                          )}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-xs font-black text-slate-900 font-mono">
                                {tx.mpesa_receipt_number || tx.checkout_request_id?.slice(-10) || `MP-${tx.id}`}
                              </span>
                              {isExactMatch && (
                                <span className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-emerald-600 text-white">
                                  Exact Match
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2 text-[11px] text-slate-500 font-medium mt-0.5">
                              <span className="flex items-center gap-1">
                                <Phone className="size-3 text-slate-400" />
                                {tx.phone_number}
                              </span>
                              <span className="flex items-center gap-1">
                                <Clock className="size-3 text-slate-400" />
                                {tx.transaction_date || tx.created_on
                                  ? new Date(tx.transaction_date || tx.created_on).toLocaleTimeString([], {
                                      hour: "2-digit",
                                      minute: "2-digit",
                                    })
                                  : "Recent"}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2.5 shrink-0">
                            <div className="text-right">
                              <div className="text-xs font-black text-slate-900 tabular-nums">
                                KES {txAmount.toLocaleString()}
                              </div>
                              {isInsufficient && (
                                <div className="text-[9px] font-bold text-amber-600">
                                  Short by KES {(total - txAmount).toLocaleString()}
                                </div>
                              )}
                            </div>
                            <button
                              type="button"
                              disabled={isSubmitting}
                              onClick={async () => {
                                setLinkingTxId(tx.id);
                                await executeSale("mpesa", txAmount, tx.id);
                              }}
                              className="px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-black shadow-2xs cursor-pointer disabled:opacity-50"
                            >
                              {isRowSubmitting ? "Linking..." : "Use & Complete"}
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setShowMpesaModal(false)}
                    className="w-full py-2.5 rounded-2xl border border-slate-200 font-bold text-xs text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Clear Basket PIN Pad Modal */}
      {showClearCartPinPad && (
        <PinPad
          title="Manager Override"
          description="Enter manager PIN to void/clear active POS basket"
          correctPin={company?.manager_pin || "0000"}
          onSuccess={() => {
            setCart([]);
            setShowClearCartPinPad(false);
          }}
          onCancel={() => setShowClearCartPinPad(false)}
        />
      )}
    </div>
  );
}