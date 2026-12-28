import React, { useState, useEffect } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  Sliders,
  DollarSign,
  TrendingDown,
  Package,
  Layers,
  Sparkles,
  Save,
  CheckCircle2,
  RefreshCw,
  AlertCircle,
  HelpCircle,
  Store,
  Utensils,
  Wine,
  BedDouble,
  Building2,
  ShieldCheck,
  Check,
} from "lucide-react";
import {
  useFinancialMapping,
  useUpdateFinancialMapping,
  useApplyAccountingProfile,
  useLedgers,
  useSyncSalesLedger,
  useSyncAccommodationLedger,
  FinancialMappingData,
} from "@/lib/api-financials";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/financials/settings")({
  head: () => ({
    meta: [
      { title: "GL Financial Mapping & Automation â€” Fahari Nexus" },
      { name: "description", content: "Configure General Ledger account mappings for multi-channel sales, purchases, COGS, write-offs, and accommodation." },
    ],
  }),
  component: FinancialSettingsPage,
});

function FinancialSettingsPage() {
  const { data: mapping, isLoading: loadingMapping, refetch } = useFinancialMapping();
  const { data: ledgersData, isLoading: loadingLedgers } = useLedgers();
  const updateMappingMutation = useUpdateFinancialMapping();
  const applyProfileMutation = useApplyAccountingProfile();
  const syncSalesMutation = useSyncSalesLedger();
  const syncAccommodationMutation = useSyncAccommodationLedger();

  const [formState, setFormState] = useState<Partial<FinancialMappingData>>({});
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    if (mapping) {
      setFormState(mapping);
      setHasChanges(false);
    }
  }, [mapping]);

  const ledgers = React.useMemo(() => {
    if (!ledgersData) return [];
    if (Array.isArray(ledgersData)) return ledgersData;
    return (ledgersData as any).results || [];
  }, [ledgersData]);

  const revenueLedgers = ledgers.filter((l: any) =>
    (l.account_type_name || "").toLowerCase().includes("revenue") ||
    (l.account_type_name || "").toLowerCase().includes("income") ||
    String(l.code).startsWith("4")
  );

  const expenseLedgers = ledgers.filter((l: any) =>
    (l.account_type_name || "").toLowerCase().includes("expense") ||
    String(l.code).startsWith("5")
  );

  const assetLedgers = ledgers.filter((l: any) =>
    (l.account_type_name || "").toLowerCase().includes("asset") ||
    String(l.code).startsWith("1")
  );

  const liabilityLedgers = ledgers.filter((l: any) =>
    (l.account_type_name || "").toLowerCase().includes("liabilit") ||
    String(l.code).startsWith("2")
  );

  const handleChange = (field: keyof FinancialMappingData, value: any) => {
    setFormState((prev) => ({ ...prev, [field]: value }));
    setHasChanges(true);
  };

  const handleSave = async () => {
    try {
      await updateMappingMutation.mutateAsync(formState);
      setHasChanges(false);
      toast.success("GL Mappings updated successfully");
      refetch();
    } catch (err: any) {
      toast.error(err?.message || "Failed to update GL mappings");
    }
  };

  const handleSyncSales = async () => {
    try {
      const res = await syncSalesMutation.mutateAsync();
      toast.success(`Successfully posted ${res?.synced_count ?? 0} sales to General Ledger!`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to sync sales to General Ledger");
    }
  };

  const handleSyncAccommodation = async () => {
    try {
      const res = await syncAccommodationMutation.mutateAsync();
      toast.success(`Successfully posted ${res?.synced_count ?? 0} room bookings to Accommodation Revenue!`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to sync accommodation revenues");
    }
  };

  if (loadingMapping || loadingLedgers) {
    return (
      <div className="min-h-screen bg-[#f1f5f9] flex flex-col items-center justify-center">
        <div className="size-10 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-xs font-bold text-slate-500">Loading General Ledger Mapping Configurations...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f1f5f9] p-4 sm:p-6 lg:p-8 font-sans text-slate-800">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Executive Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-2xs">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Link
                to="/financials"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-indigo-600 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200/80 transition-all cursor-pointer"
              >
                <ArrowLeft className="size-3.5" />
                <span>Financial Statements</span>
              </Link>
              <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200/80">
                Accounting Engine
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              General Ledger Mapping & Automation
            </h1>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Define target chart of accounts for sales channels, cost of goods sold (COGS), inventory write-offs, and lodge accommodation.
            </p>
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <button
              onClick={handleSave}
              disabled={!hasChanges || updateMappingMutation.isPending}
              className={cn(
                "flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-2xs cursor-pointer",
                hasChanges
                  ? "bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-500/20 active:scale-98"
                  : "bg-slate-100 text-slate-400 cursor-not-allowed"
              )}
            >
              {updateMappingMutation.isPending ? (
                <div className="size-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <Save className="size-3.5" />
              )}
              <span>{hasChanges ? "Save GL Configuration" : "Saved"}</span>
            </button>
          </div>
        </div>

        {/* Business Accounting Profile & Consultation Setup */}
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-black text-slate-900">Business Accounting Profile &amp; COA Template</h3>
              <p className="text-[11px] text-slate-500 font-medium">
                Seed an industry-aligned Chart of Accounts hierarchy and auto-wire GL mappings for your business model.
              </p>
            </div>
            <button
              type="button"
              disabled={applyProfileMutation.isPending}
              onClick={async () => {
                try {
                  const res = await applyProfileMutation.mutateAsync("consultation");
                  toast.success(`Consultation COA & GL Mapping applied (${res?.created_count ?? 0} accounts seeded)`);
                  refetch();
                } catch (err: any) {
                  toast.error(err?.response?.data?.detail || "Failed to apply consultation profile");
                }
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="size-3.5" />
              {applyProfileMutation.isPending ? "Applying..." : "Apply Consultation Setup"}
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50/60">
              <p className="font-black text-slate-900">Retail &amp; Wholesale</p>
              <p className="text-[11px] text-slate-500 mt-0.5">Merchandise inventory, POS channels, COGS &amp; stock write-offs.</p>
            </div>
            <div className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50/60">
              <p className="font-black text-slate-900">Hospitality &amp; Lodge</p>
              <p className="text-[11px] text-slate-500 mt-0.5">Restaurant, Bar, Kitchen COGS, and Room Accommodation revenue.</p>
            </div>
            <div className="p-3.5 rounded-2xl border border-indigo-200 bg-indigo-50/50">
              <p className="font-black text-indigo-950">Consultation &amp; Services</p>
              <p className="text-[11px] text-indigo-700 mt-0.5">Advisory fees, Unearned Retainers, WHT 5%, WIP &amp; Subcontractors.</p>
            </div>
          </div>
        </div>

        {/* Sync Controls Banner */}
        <div className="bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-emerald-500/10 border border-indigo-200/60 rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-white shadow-2xs flex items-center justify-center text-indigo-600 border border-indigo-100 shrink-0">
              <Sparkles className="size-5" />
            </div>
            <div>
              <h4 className="text-xs font-black text-slate-900">Historical Channel Ledger Sync</h4>
              <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                Automatically post historical POS orders or room bookings with channel segregation and COGS double-entries.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto">
            <button
              onClick={handleSyncSales}
              disabled={syncSalesMutation.isPending}
              className="flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 shadow-2xs transition-all cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={cn("size-3.5 text-indigo-600", syncSalesMutation.isPending && "animate-spin")} />
              <span>Sync All POS Sales</span>
            </button>
            <button
              onClick={handleSyncAccommodation}
              disabled={syncAccommodationMutation.isPending}
              className="flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 shadow-2xs transition-all cursor-pointer disabled:opacity-50"
            >
              <BedDouble className={cn("size-3.5 text-emerald-600", syncAccommodationMutation.isPending && "animate-spin")} />
              <span>Sync Room Checkouts</span>
            </button>
          </div>
        </div>

        {/* Section 1: Automation Toggles */}
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
            <div className="size-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <ShieldCheck className="size-4" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900">Automatic Posting Rules</h3>
              <p className="text-[11px] text-slate-500 font-medium">
                Control which operational events generate real-time double-entry journal vouchers in the General Ledger.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 pt-1">
            <label className="flex items-start gap-3 p-3.5 rounded-2xl border border-slate-200/80 bg-slate-50/50 hover:bg-slate-50 cursor-pointer transition-colors">
              <input
                type="checkbox"
                checked={!!formState.auto_post_sales}
                onChange={(e) => handleChange("auto_post_sales", e.target.checked)}
                className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 size-4 cursor-pointer"
              />
              <div>
                <span className="text-xs font-bold text-slate-900 block">Auto-Post POS Sales</span>
                <span className="text-[10px] text-slate-500 leading-snug block mt-0.5">
                  Posts debit to Settlement and credits channel revenue upon transaction completion.
                </span>
              </div>
            </label>

            <label className="flex items-start gap-3 p-3.5 rounded-2xl border border-slate-200/80 bg-slate-50/50 hover:bg-slate-50 cursor-pointer transition-colors">
              <input
                type="checkbox"
                checked={!!formState.auto_recognize_cogs}
                onChange={(e) => handleChange("auto_recognize_cogs", e.target.checked)}
                className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 size-4 cursor-pointer"
              />
              <div>
                <span className="text-xs font-bold text-slate-900 block">Auto-Recognize COGS</span>
                <span className="text-[10px] text-slate-500 leading-snug block mt-0.5">
                  Debits channel COGS and credits inventory assets based on item cost prices.
                </span>
              </div>
            </label>

            <label className="flex items-start gap-3 p-3.5 rounded-2xl border border-slate-200/80 bg-slate-50/50 hover:bg-slate-50 cursor-pointer transition-colors">
              <input
                type="checkbox"
                checked={!!formState.auto_post_grn}
                onChange={(e) => handleChange("auto_post_grn", e.target.checked)}
                className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 size-4 cursor-pointer"
              />
              <div>
                <span className="text-xs font-bold text-slate-900 block">Auto-Post Purchases (GRN)</span>
                <span className="text-[10px] text-slate-500 leading-snug block mt-0.5">
                  Debits Merchandise Inventory Asset and credits Accounts Payable upon goods receipt.
                </span>
              </div>
            </label>

            <label className="flex items-start gap-3 p-3.5 rounded-2xl border border-slate-200/80 bg-slate-50/50 hover:bg-slate-50 cursor-pointer transition-colors">
              <input
                type="checkbox"
                checked={!!formState.auto_post_accommodation}
                onChange={(e) => handleChange("auto_post_accommodation", e.target.checked)}
                className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 size-4 cursor-pointer"
              />
              <div>
                <span className="text-xs font-bold text-slate-900 block">Auto-Post Accommodation</span>
                <span className="text-[10px] text-slate-500 leading-snug block mt-0.5">
                  Records lodge guest checkouts directly into Accommodation Revenue (4050).
                </span>
              </div>
            </label>
          </div>
        </div>

        {/* Section 2: Channel-Segregated Revenue Ledgers */}
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
            <div className="size-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <DollarSign className="size-4" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900">Revenue Channels (Income Accounts)</h3>
              <p className="text-[11px] text-slate-500 font-medium">
                Map each operational sales channel to its corresponding income ledger in the Chart of Accounts.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-1">
            {/* Wholesale */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Store className="size-3.5 text-indigo-600" />
                <span>Wholesale Revenue Account</span>
              </label>
              <select
                value={formState.wholesale_revenue_account || ""}
                onChange={(e) => handleChange("wholesale_revenue_account", Number(e.target.value) || null)}
                className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="">Default (4010 Wholesale Sales Revenue)</option>
                {revenueLedgers.map((l: any) => (
                  <option key={l.id} value={l.id}>
                    {l.code} - {l.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Retail */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Store className="size-3.5 text-blue-600" />
                <span>Retail Shop Revenue Account</span>
              </label>
              <select
                value={formState.retail_revenue_account || ""}
                onChange={(e) => handleChange("retail_revenue_account", Number(e.target.value) || null)}
                className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="">Default (4020 Retail Shop Sales Revenue)</option>
                {revenueLedgers.map((l: any) => (
                  <option key={l.id} value={l.id}>
                    {l.code} - {l.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Restaurant Food */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Utensils className="size-3.5 text-amber-600" />
                <span>Restaurant & Food Revenue Account</span>
              </label>
              <select
                value={formState.restaurant_revenue_account || ""}
                onChange={(e) => handleChange("restaurant_revenue_account", Number(e.target.value) || null)}
                className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="">Default (4030 Restaurant & Food Revenue)</option>
                {revenueLedgers.map((l: any) => (
                  <option key={l.id} value={l.id}>
                    {l.code} - {l.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Bar & Beverages */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Wine className="size-3.5 text-purple-600" />
                <span>Bar & Beverage Revenue Account</span>
              </label>
              <select
                value={formState.bar_revenue_account || ""}
                onChange={(e) => handleChange("bar_revenue_account", Number(e.target.value) || null)}
                className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="">Default (4040 Bar & Beverage Sales Revenue)</option>
                {revenueLedgers.map((l: any) => (
                  <option key={l.id} value={l.id}>
                    {l.code} - {l.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Accommodation & Lodge */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <BedDouble className="size-3.5 text-emerald-600" />
                <span>Accommodation & Lodge Revenue Account</span>
              </label>
              <select
                value={formState.accommodation_revenue_account || ""}
                onChange={(e) => handleChange("accommodation_revenue_account", Number(e.target.value) || null)}
                className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="">Default (4050 Accommodation & Lodge Revenue)</option>
                {revenueLedgers.map((l: any) => (
                  <option key={l.id} value={l.id}>
                    {l.code} - {l.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Section 3: Cost of Goods Sold (COGS) */}
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
            <div className="size-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <TrendingDown className="size-4" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900">Cost of Goods Sold (COGS Matching)</h3>
              <p className="text-[11px] text-slate-500 font-medium">
                Accounts debited for the inventory acquisition cost upon product sales to establish gross margin.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-1">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">COGS Wholesale</label>
              <select
                value={formState.cogs_wholesale_account || ""}
                onChange={(e) => handleChange("cogs_wholesale_account", Number(e.target.value) || null)}
                className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="">Default (5010 COGS - Wholesale)</option>
                {expenseLedgers.map((l: any) => (
                  <option key={l.id} value={l.id}>
                    {l.code} - {l.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">COGS Retail Merchandise</label>
              <select
                value={formState.cogs_retail_account || ""}
                onChange={(e) => handleChange("cogs_retail_account", Number(e.target.value) || null)}
                className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="">Default (5020 COGS - Retail Merchandise)</option>
                {expenseLedgers.map((l: any) => (
                  <option key={l.id} value={l.id}>
                    {l.code} - {l.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">COGS Food Cost (Kitchen)</label>
              <select
                value={formState.cogs_food_account || ""}
                onChange={(e) => handleChange("cogs_food_account", Number(e.target.value) || null)}
                className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="">Default (5030 COGS - Food Cost)</option>
                {expenseLedgers.map((l: any) => (
                  <option key={l.id} value={l.id}>
                    {l.code} - {l.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">COGS Bar & Beverage Cost</label>
              <select
                value={formState.cogs_bar_account || ""}
                onChange={(e) => handleChange("cogs_bar_account", Number(e.target.value) || null)}
                className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="">Default (5040 COGS - Bar Cost)</option>
                {expenseLedgers.map((l: any) => (
                  <option key={l.id} value={l.id}>
                    {l.code} - {l.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Section 4: Inventory Assets & Write-Off Losses */}
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
            <div className="size-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Package className="size-4" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900">Inventory Assets & Write-off Disposals</h3>
              <p className="text-[11px] text-slate-500 font-medium">
                Hold inventory valuation on the balance sheet and record shrinkage, spoilage, and expiration losses.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-1">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Merchandise Inventory (Asset)</label>
              <select
                value={formState.inventory_asset_account || ""}
                onChange={(e) => handleChange("inventory_asset_account", Number(e.target.value) || null)}
                className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="">Default (1300 Merchandise Inventory)</option>
                {assetLedgers.map((l: any) => (
                  <option key={l.id} value={l.id}>
                    {l.code} - {l.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Kitchen & Food Inventory (Asset)</label>
              <select
                value={formState.kitchen_inventory_account || ""}
                onChange={(e) => handleChange("kitchen_inventory_account", Number(e.target.value) || null)}
                className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="">Default (1310 Kitchen & Food Inventory)</option>
                {assetLedgers.map((l: any) => (
                  <option key={l.id} value={l.id}>
                    {l.code} - {l.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Spoilage & Shrinkage (Write-off)</label>
              <select
                value={formState.write_off_expense_account || ""}
                onChange={(e) => handleChange("write_off_expense_account", Number(e.target.value) || null)}
                className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="">Default (5080 Inventory Spoilage & Write-offs)</option>
                {expenseLedgers.map((l: any) => (
                  <option key={l.id} value={l.id}>
                    {l.code} - {l.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Expired Stock Disposal Loss</label>
              <select
                value={formState.expired_disposal_account || ""}
                onChange={(e) => handleChange("expired_disposal_account", Number(e.target.value) || null)}
                className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="">Default (5090 Expired Stock Disposal Loss)</option>
                {expenseLedgers.map((l: any) => (
                  <option key={l.id} value={l.id}>
                    {l.code} - {l.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Section 5: Settlement & Payables / Receivables */}
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
            <div className="size-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <Building2 className="size-4" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900">Settlement, Cash & Accounts Payable</h3>
              <p className="text-[11px] text-slate-500 font-medium">
                Accounts for customer tender payments, Accounts Receivable (debt/credit sales), and Supplier Payables.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-1">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Cash on Hand</label>
              <select
                value={formState.cash_account || ""}
                onChange={(e) => handleChange("cash_account", Number(e.target.value) || null)}
                className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="">Default (1010 Cash/Bank Account)</option>
                {assetLedgers.map((l: any) => (
                  <option key={l.id} value={l.id}>
                    {l.code} - {l.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">M-Pesa Till / Paybill</label>
              <select
                value={formState.mpesa_account || ""}
                onChange={(e) => handleChange("mpesa_account", Number(e.target.value) || null)}
                className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="">Default (1020 M-Pesa Till & Paybill)</option>
                {assetLedgers.map((l: any) => (
                  <option key={l.id} value={l.id}>
                    {l.code} - {l.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Accounts Receivable (Customer Debt)</label>
              <select
                value={formState.accounts_receivable_account || ""}
                onChange={(e) => handleChange("accounts_receivable_account", Number(e.target.value) || null)}
                className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="">Default (1100 Accounts Receivable)</option>
                {assetLedgers.map((l: any) => (
                  <option key={l.id} value={l.id}>
                    {l.code} - {l.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Accounts Payable (Supplier Bills)</label>
              <select
                value={formState.accounts_payable_account || ""}
                onChange={(e) => handleChange("accounts_payable_account", Number(e.target.value) || null)}
                className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="">Default (2000 Accounts Payable)</option>
                {liabilityLedgers.map((l: any) => (
                  <option key={l.id} value={l.id}>
                    {l.code} - {l.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Section 6: Consultation & Professional Services GL Mapping */}
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between gap-2.5 pb-3 border-b border-slate-100 flex-wrap">
            <div>
              <h3 className="text-sm font-black text-slate-900">Consultation &amp; Professional Services Mapping</h3>
              <p className="text-[11px] text-slate-500 font-medium">
                Map advisory fees, client retainers, withholding tax (WHT), and subcontractor direct costs.
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <label className="inline-flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={!!formState.auto_recognize_retainers}
                  onChange={(e) => handleChange("auto_recognize_retainers", e.target.checked)}
                  className="rounded border-slate-300 text-indigo-600 size-4"
                />
                Auto-Recognize Retainers
              </label>
              <label className="inline-flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={!!formState.enable_wht_on_invoices}
                  onChange={(e) => handleChange("enable_wht_on_invoices", e.target.checked)}
                  className="rounded border-slate-300 text-indigo-600 size-4"
                />
                Enable WHT on Invoices
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-1">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Consulting &amp; Advisory Revenue</label>
              <select
                value={formState.consulting_revenue_account || ""}
                onChange={(e) => handleChange("consulting_revenue_account", Number(e.target.value) || null)}
                className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3 py-2 text-xs font-bold text-slate-800"
              >
                <option value="">Default (4110 Consulting &amp; Advisory Fees)</option>
                {revenueLedgers.map((l: any) => (
                  <option key={l.id} value={l.id}>{l.code} - {l.name}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Unearned Client Retainers (Liability)</label>
              <select
                value={formState.retainer_liability_account || ""}
                onChange={(e) => handleChange("retainer_liability_account", Number(e.target.value) || null)}
                className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3 py-2 text-xs font-bold text-slate-800"
              >
                <option value="">Default (2140 Unearned Client Retainers)</option>
                {liabilityLedgers.map((l: any) => (
                  <option key={l.id} value={l.id}>{l.code} - {l.name}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Subcontractor &amp; Associate Cost</label>
              <select
                value={formState.subcontractor_cost_account || ""}
                onChange={(e) => handleChange("subcontractor_cost_account", Number(e.target.value) || null)}
                className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3 py-2 text-xs font-bold text-slate-800"
              >
                <option value="">Default (5110 Subcontractor &amp; Associate Fees)</option>
                {expenseLedgers.map((l: any) => (
                  <option key={l.id} value={l.id}>{l.code} - {l.name}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">WHT Receivable (Client Deductions)</label>
              <select
                value={formState.wht_receivable_account || ""}
                onChange={(e) => handleChange("wht_receivable_account", Number(e.target.value) || null)}
                className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3 py-2 text-xs font-bold text-slate-800"
              >
                <option value="">Default (1140 Withholding Tax Receivable)</option>
                {assetLedgers.map((l: any) => (
                  <option key={l.id} value={l.id}>{l.code} - {l.name}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">WHT Payable (Vendor Deductions)</label>
              <select
                value={formState.wht_payable_account || ""}
                onChange={(e) => handleChange("wht_payable_account", Number(e.target.value) || null)}
                className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3 py-2 text-xs font-bold text-slate-800"
              >
                <option value="">Default (2130 Withholding Tax Payable)</option>
                {liabilityLedgers.map((l: any) => (
                  <option key={l.id} value={l.id}>{l.code} - {l.name}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
