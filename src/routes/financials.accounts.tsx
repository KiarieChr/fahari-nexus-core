import React, { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  BookOpen,
  Plus,
  Search,
  Lock,
  Pencil,
  Trash2,
  Sliders,
  FileSpreadsheet,
  Layers,
  Wallet,
  TrendingUp,
  TrendingDown,
  Scale,
  X,
  Loader2,
  AlertCircle,
} from "lucide-react";
import {
  useLedgers,
  useAccountTypes,
  useCreateLedger,
  useUpdateLedger,
  useDeleteLedger,
  type LedgerItem,
} from "@/lib/api-financials";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/financials/accounts")({
  head: () => ({
    meta: [
      { title: "Chart of Accounts — Fahari Nexus" },
      {
        name: "description",
        content: "Manage General Ledger accounts, account types, and hierarchy for your organization.",
      },
    ],
  }),
  component: ChartOfAccountsPage,
});

function getTypeBadgeStyle(typeName?: string) {
  const t = (typeName || "").toLowerCase();
  if (t.includes("asset")) return "bg-emerald-50 text-emerald-700 border-emerald-200";
  if (t.includes("liabilit")) return "bg-amber-50 text-amber-700 border-amber-200";
  if (t.includes("equity") || t.includes("capital")) return "bg-indigo-50 text-indigo-700 border-indigo-200";
  if (t.includes("revenue") || t.includes("income")) return "bg-sky-50 text-sky-700 border-sky-200";
  if (t.includes("expense") || t.includes("cogs")) return "bg-rose-50 text-rose-700 border-rose-200";
  return "bg-slate-100 text-slate-700 border-slate-200";
}

function formatMoney(val: string | number | undefined) {
  const num = Number(val || 0);
  return num.toLocaleString("en-KE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function ChartOfAccountsPage() {
  const { data: ledgersData, isLoading: loadingLedgers } = useLedgers();
  const { data: accountTypes = [], isLoading: loadingTypes } = useAccountTypes();
  const createLedger = useCreateLedger();
  const updateLedger = useUpdateLedger();
  const deleteLedger = useDeleteLedger();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState<string>("all");

  // Modal state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingLedger, setEditingLedger] = useState<LedgerItem | null>(null);
  const [deletingLedger, setDeletingLedger] = useState<LedgerItem | null>(null);

  const [formState, setFormState] = useState({
    code: "",
    name: "",
    account_type: "",
    parent_account: "",
    description: "",
  });

  const ledgers: LedgerItem[] = useMemo(() => {
    if (!ledgersData) return [];
    if (Array.isArray(ledgersData)) return ledgersData;
    return (ledgersData as any).results || [];
  }, [ledgersData]);

  const stats = useMemo(() => {
    const assets = ledgers.filter((l) => (l.account_type_name || "").toLowerCase().includes("asset")).length;
    const liabEq = ledgers.filter((l) => {
      const t = (l.account_type_name || "").toLowerCase();
      return t.includes("liabilit") || t.includes("equity");
    }).length;
    const revExp = ledgers.filter((l) => {
      const t = (l.account_type_name || "").toLowerCase();
      return t.includes("revenue") || t.includes("income") || t.includes("expense");
    }).length;
    return { total: ledgers.length, assets, liabEq, revExp };
  }, [ledgers]);

  const filteredLedgers = useMemo(() => {
    return ledgers.filter((l) => {
      const matchesType =
        selectedType === "all" ||
        (l.account_type_name || "").toLowerCase() === selectedType.toLowerCase();
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        (l.name || "").toLowerCase().includes(q) ||
        (l.code || "").toLowerCase().includes(q) ||
        (l.description || "").toLowerCase().includes(q);
      return matchesType && matchesSearch;
    });
  }, [ledgers, selectedType, searchQuery]);

  const openCreateModal = () => {
    setEditingLedger(null);
    setFormState({
      code: "",
      name: "",
      account_type: accountTypes[0]?.id ? String(accountTypes[0].id) : "",
      parent_account: "",
      description: "",
    });
    setIsFormOpen(true);
  };

  const openEditModal = (ledger: LedgerItem) => {
    setEditingLedger(ledger);
    setFormState({
      code: ledger.code || "",
      name: ledger.name || "",
      account_type: ledger.account_type ? String(ledger.account_type) : "",
      parent_account: ledger.parent_account ? String(ledger.parent_account) : "",
      description: ledger.description || "",
    });
    setIsFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState.code.trim() || !formState.name.trim() || !formState.account_type) {
      toast.error("Account Code, Name, and Account Type are required.");
      return;
    }

    const payload: any = {
      code: formState.code.trim(),
      name: formState.name.trim(),
      account_type: Number(formState.account_type),
      parent_account: formState.parent_account ? Number(formState.parent_account) : null,
      description: formState.description.trim(),
    };

    try {
      if (editingLedger) {
        await updateLedger.mutateAsync({ id: editingLedger.id, ...payload });
        toast.success(`Updated account ${payload.code} — ${payload.name}`);
      } else {
        await createLedger.mutateAsync(payload);
        toast.success(`Created account ${payload.code} — ${payload.name}`);
      }
      setIsFormOpen(false);
    } catch (err: any) {
      const errData = err?.response?.data;
      const msg =
        errData?.code?.[0] ||
        errData?.detail ||
        errData?.error ||
        (Array.isArray(errData) ? errData[0] : null) ||
        "Failed to save ledger account";
      toast.error(String(msg));
    }
  };

  const handleDelete = async () => {
    if (!deletingLedger) return;
    try {
      await deleteLedger.mutateAsync(deletingLedger.id);
      toast.success(`Deleted account ${deletingLedger.code} — ${deletingLedger.name}`);
      setDeletingLedger(null);
    } catch (err: any) {
      const errData = err?.response?.data;
      const msg =
        errData?.detail ||
        (Array.isArray(errData) ? errData[0] : null) ||
        "Cannot delete this ledger account";
      toast.error(String(msg));
    }
  };

  const isLoading = loadingLedgers || loadingTypes;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#f1f5f9] flex flex-col items-center justify-center font-sans">
        <div className="size-10 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-xs font-bold text-slate-500">Loading Chart of Accounts...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f1f5f9] p-4 sm:p-6 lg:p-8 font-sans text-slate-800">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Executive Header */}
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="size-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center shadow-md shrink-0">
              <BookOpen className="size-6 text-indigo-400" />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                  General Ledger Structure
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                Chart of Accounts
              </h1>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Configure ledger accounts, account hierarchy, and view live debit/credit balances.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap w-full sm:w-auto">
            <Link
              to="/financials/ledger"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 shadow-2xs transition-all cursor-pointer"
            >
              <FileSpreadsheet className="size-3.5 text-emerald-600" />
              <span>Ledger Report</span>
            </Link>
            <Link
              to="/financials/settings"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 shadow-2xs transition-all cursor-pointer"
            >
              <Sliders className="size-3.5 text-indigo-600" />
              <span>GL Mapping</span>
            </Link>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 shadow-xs transition-all cursor-pointer"
            >
              <Plus className="size-3.5" />
              <span>New Account</span>
            </button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex items-center gap-3.5">
            <div className="size-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
              <Layers className="size-5" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Ledgers</p>
              <p className="text-xl font-black text-slate-900">{stats.total}</p>
            </div>
          </div>
          <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex items-center gap-3.5">
            <div className="size-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <Wallet className="size-5" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Assets</p>
              <p className="text-xl font-black text-slate-900">{stats.assets}</p>
            </div>
          </div>
          <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex items-center gap-3.5">
            <div className="size-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <Scale className="size-5" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Liabilities &amp; Equity</p>
              <p className="text-xl font-black text-slate-900">{stats.liabEq}</p>
            </div>
          </div>
          <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex items-center gap-3.5">
            <div className="size-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
              <TrendingUp className="size-5" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Revenue &amp; Expenses</p>
              <p className="text-xl font-black text-slate-900">{stats.revExp}</p>
            </div>
          </div>
        </div>

        {/* Filter & Table Card */}
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl shadow-2xs overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by code, account name, or notes..."
                className="w-full h-9 bg-slate-50 border border-slate-200/90 rounded-xl pl-9 pr-3 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => setSelectedType("all")}
                className={cn(
                  "px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer",
                  selectedType === "all"
                    ? "bg-slate-900 text-white shadow-xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
                )}
              >
                All ({ledgers.length})
              </button>
              {accountTypes.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedType(t.name)}
                  className={cn(
                    "px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer",
                    selectedType.toLowerCase() === t.name.toLowerCase()
                      ? "bg-slate-900 text-white shadow-xs"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
                  )}
                >
                  {t.name}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/60 text-[10px] font-black uppercase tracking-wider text-slate-400">
                  <th className="py-3 px-4">Code</th>
                  <th className="py-3 px-4">Account Name</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Control</th>
                  <th className="py-3 px-4 text-right">Total Debit</th>
                  <th className="py-3 px-4 text-right">Total Credit</th>
                  <th className="py-3 px-4 text-right">Balance (KES)</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredLedgers.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-14 text-center text-slate-400 font-medium">
                      No ledger accounts match your current filter.
                    </td>
                  </tr>
                ) : (
                  filteredLedgers.map((ledger) => (
                    <tr key={ledger.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="font-mono font-bold text-slate-700 bg-slate-100 px-2 py-1 rounded-lg border border-slate-200/70">
                          {ledger.code || "—"}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900">{ledger.name}</div>
                        {(ledger.parent_account_name || ledger.description) && (
                          <div className="text-[11px] text-slate-400 truncate max-w-xs">
                            {ledger.parent_account_name ? `Sub-account of ${ledger.parent_account_name}` : ledger.description}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={cn(
                            "inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold border",
                            getTypeBadgeStyle(ledger.account_type_name)
                          )}
                        >
                          {ledger.account_type_name || "Unassigned"}
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {ledger.is_system ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200">
                            <Lock className="size-2.5" /> System
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-200">
                            Custom
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600">
                        {formatMoney(ledger.total_debit)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600">
                        {formatMoney(ledger.total_credit)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold tabular-nums text-slate-900">
                        {formatMoney(ledger.balance)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(ledger)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer"
                            title="Edit Account"
                          >
                            <Pencil className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={ledger.is_system}
                            onClick={() => setDeletingLedger(ledger)}
                            className={cn(
                              "p-1.5 rounded-lg transition-colors",
                              ledger.is_system
                                ? "text-slate-300 cursor-not-allowed"
                                : "text-slate-500 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                            )}
                            title={ledger.is_system ? "System control account cannot be deleted" : "Delete Account"}
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Create / Edit Modal */}
      {isFormOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl sm:rounded-3xl shadow-xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-base font-black text-slate-900">
                  {editingLedger ? "Edit Ledger Account" : "Create Ledger Account"}
                </h2>
                <p className="text-[11px] text-slate-500">
                  Define account code, classification, and optional parent hierarchy.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Code *
                  </label>
                  <input
                    type="text"
                    required
                    value={formState.code}
                    onChange={(e) => setFormState({ ...formState, code: e.target.value })}
                    placeholder="e.g. 4050"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Account Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formState.name}
                    onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                    placeholder="e.g. Delivery & Logistics Revenue"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Account Type *
                  </label>
                  <select
                    required
                    value={formState.account_type}
                    onChange={(e) => setFormState({ ...formState, account_type: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  >
                    <option value="">Select type...</option>
                    {accountTypes.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Parent Account (Optional)
                  </label>
                  <select
                    value={formState.parent_account}
                    onChange={(e) => setFormState({ ...formState, parent_account: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  >
                    <option value="">None (Top-level)</option>
                    {ledgers
                      .filter((l) => l.id !== editingLedger?.id)
                      .map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.code} — {l.name}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Description / Usage Notes
                </label>
                <textarea
                  rows={2}
                  value={formState.description}
                  onChange={(e) => setFormState({ ...formState, description: e.target.value })}
                  placeholder="Optional accounting policy or posting notes..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createLedger.isPending || updateLedger.isPending}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
                >
                  {(createLedger.isPending || updateLedger.isPending) && (
                    <Loader2 className="size-3.5 animate-spin" />
                  )}
                  <span>{editingLedger ? "Save Changes" : "Create Account"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingLedger && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="size-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                <AlertCircle className="size-5" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900">Delete Ledger Account?</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Are you sure you want to delete <span className="font-bold text-slate-800">{deletingLedger.code} — {deletingLedger.name}</span>? Accounts with posted journal history cannot be deleted.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeletingLedger(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteLedger.isPending}
                onClick={handleDelete}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-60 cursor-pointer"
              >
                {deleteLedger.isPending && <Loader2 className="size-3.5 animate-spin" />}
                <span>Delete Account</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
