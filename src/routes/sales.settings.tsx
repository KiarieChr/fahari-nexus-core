import { createFileRoute } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import {
  Settings,
  Utensils,
  Plus,
  Trash2,
  Edit2,
  Save,
  X,
  Loader2,
  Table as TableIcon,
  Store,
  ShoppingBag,
  Info,
  ShieldCheck,
  Wine,
} from "lucide-react";
import {
  useTables,
  useCompany,
  useBranches,
  useUserProfile,
  usePOSTerminals,
  useCreatePOSTerminal,
  useDeletePOSTerminal,
  Table,
} from "@/lib/api-hooks";
import { getWorkspacePolicy, useWorkspaceStore } from "@/lib/workspaces";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

export const Route = createFileRoute("/sales/settings")({
  component: SalesSettingsPage,
});

function SalesSettingsPage() {
  const { data: company, isLoading: loadingCompany } = useCompany();
  const { data: posTerminals = [] } = usePOSTerminals();
  const createTerminal = useCreatePOSTerminal();
  const deleteTerminal = useDeletePOSTerminal();
  const [termForm, setTermForm] = useState({ code: "", name: "", mpesa_till_number: "", etims_serial_number: "" });
  const { data: tableData, isLoading } = useTables();
  const { data: branchesData } = useBranches();
  const { data: profile } = useUserProfile();
  const selectedWorkspace = useWorkspaceStore((s) => s.selectedWorkspace);
  const policy = getWorkspacePolicy(profile, selectedWorkspace);
  const canEditSalesSettings =
    Boolean(profile?.is_superuser) ||
    policy.isUnrestricted ||
    (profile?.permissions || []).includes("utility.change_company");
  const tables = tableData?.results || [];
  const queryClient = useQueryClient();

  const defaultBranchId = useMemo(() => {
    const list = Array.isArray(branchesData) ? branchesData : branchesData?.results || [];
    const main = list.find((b: any) => b.is_main_branch) || list[0];
    return main?.id || 1;
  }, [branchesData]);

  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    table_number: "",
    capacity: 4,
  });

  const createTable = useMutation({
    mutationFn: async (data: any) => {
      const { data: response } = await api.post("/api/v1/restaurant/tables/", {
        ...data,
        company: company?.id,
        branch: defaultBranchId,
      });
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tables"] });
      setIsAdding(false);
      setFormData({ name: "", table_number: "", capacity: 4 });
      toast.success("Table created");
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.detail || "Failed to create table");
    },
  });

  const updateTable = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: any }) => {
      const { data: response } = await api.patch(`/api/v1/restaurant/tables/${id}/`, data);
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tables"] });
      setEditingId(null);
      toast.success("Table updated");
    },
  });

  const deleteTable = useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/api/v1/restaurant/tables/${id}/`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tables"] });
      toast.success("Table removed");
    },
  });

  const updateCompanySettings = useMutation({
    mutationFn: async (data: any) => {
      const { data: response } = await api.patch("/api/v1/company/", data);
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["company"] });
      toast.success("Settings updated successfully");
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.detail || error.message || "Failed to update settings");
    },
  });

  const handleEdit = (table: Table) => {
    setEditingId(table.id);
    setFormData({
      name: table.name,
      table_number: table.table_number,
      capacity: table.capacity,
    });
  };

  if (isLoading || loadingCompany) {
    if (!loadingCompany && profile && !canEditSalesSettings) {
    return (
      <div className="min-h-screen bg-[#f1f5f9] flex items-center justify-center p-6 font-sans">
        <div className="bg-white border border-slate-200 rounded-3xl p-8 max-w-md w-full text-center shadow-2xs space-y-3">
          <div className="size-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
            <ShieldCheck className="size-6" />
          </div>
          <h2 className="text-lg font-black text-slate-900">Restricted Settings</h2>
          <p className="text-xs text-slate-500">
            Only administrators or managers with company configuration permissions can modify Sales &amp; Table settings.
          </p>
        </div>
      </div>
    );
  }

  return (
      <div className="min-h-screen bg-[#f1f5f9] flex flex-col items-center justify-center gap-3 text-slate-400 font-sans">
        <Loader2 className="size-8 animate-spin text-indigo-600" />
        <p className="text-xs font-semibold">Loading sales configuration...</p>
      </div>
    );
  }

  if (!loadingCompany && profile && !canEditSalesSettings) {
    return (
      <div className="min-h-screen bg-[#f1f5f9] flex items-center justify-center p-6 font-sans">
        <div className="bg-white border border-slate-200 rounded-3xl p-8 max-w-md w-full text-center shadow-2xs space-y-3">
          <div className="size-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
            <ShieldCheck className="size-6" />
          </div>
          <h2 className="text-lg font-black text-slate-900">Restricted Settings</h2>
          <p className="text-xs text-slate-500">
            Only administrators or managers with company configuration permissions can modify Sales &amp; Table settings.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f1f5f9] p-4 sm:p-6 md:p-8 font-sans animate-in fade-in duration-300">
      <div className="max-w-6xl mx-auto space-y-6 pb-12">
        {/* Executive Header */}
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="size-12 rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center shrink-0">
              <Settings className="size-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100">
                  Sales · Configuration
                </span>
                {company?.name && (
                  <span className="text-xs text-slate-400 font-semibold">• {company.name}</span>
                )}
              </div>
              <h1 className="text-2xl font-black text-slate-900 tracking-tight mt-0.5">
                Sales &amp; Terminal Settings
              </h1>
              <p className="text-xs text-slate-500 font-medium">
                Configure active operational modes, restaurant floor tables, and POS checkout rules.
              </p>
            </div>
          </div>
        </div>

        {/* Section 1: Operational Modes */}
        <section className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-6 shadow-2xs space-y-5">
          <div className="flex items-center justify-between flex-wrap gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="size-9 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center">
                <Store className="size-4" />
              </div>
              <div>
                <h2 className="text-sm font-black text-slate-900">Operational Modes</h2>
                <p className="text-[11px] text-slate-400 font-medium">
                  Control which sales channels, products, and reports are visible across the system
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-indigo-50 border border-indigo-100 text-indigo-700 text-[10px] font-extrabold uppercase tracking-wider">
              Tenant-Wide Scope
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              {
                key: "enable_retail_mode",
                title: "Retail Shop (B2C)",
                desc: 'Standard retail POS checkout and barcode terminal. Disabling suppresses "General" retail items.',
                icon: ShoppingBag,
                iconStyle: "bg-emerald-50 text-emerald-600 border-emerald-100",
                active: !!company?.enable_retail_mode,
                warning: !company?.enable_retail_mode
                  ? "Retail items and counter sales are currently hidden."
                  : null,
              },
              {
                key: "enable_wholesale_mode",
                title: "Wholesale / B2B Mode",
                desc: "Activates bulk order flows, customer credit ledger, and tiered wholesale pricing.",
                icon: ShieldCheck,
                iconStyle: "bg-blue-50 text-blue-600 border-blue-100",
                active: !!company?.enable_wholesale_mode,
                warning: null,
              },
              {
                key: "enable_restaurant_mode",
                title: "Restaurant Mode",
                desc: "Enables table floor map, KDS kitchen tickets, dining sessions, and food costing reports.",
                icon: Utensils,
                iconStyle: "bg-amber-50 text-amber-600 border-amber-100",
                active: !!company?.enable_restaurant_mode,
                warning: null,
              },
              {
                key: "enable_bar_mode",
                title: "Bar & Drinks Mode",
                desc: "Enables beverage-specific menus, bar counter service, and drink station tickets.",
                icon: Wine,
                iconStyle: "bg-purple-50 text-purple-600 border-purple-100",
                active: !!company?.enable_bar_mode,
                warning: null,
              },
            ].map((mode) => {
              const Icon = mode.icon;
              if (!loadingCompany && profile && !canEditSalesSettings) {
    return (
      <div className="min-h-screen bg-[#f1f5f9] flex items-center justify-center p-6 font-sans">
        <div className="bg-white border border-slate-200 rounded-3xl p-8 max-w-md w-full text-center shadow-2xs space-y-3">
          <div className="size-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
            <ShieldCheck className="size-6" />
          </div>
          <h2 className="text-lg font-black text-slate-900">Restricted Settings</h2>
          <p className="text-xs text-slate-500">
            Only administrators or managers with company configuration permissions can modify Sales &amp; Table settings.
          </p>
        </div>
      </div>
    );
  }

  return (
                <div
                  key={mode.key}
                  className={cn(
                    "p-5 rounded-2xl border transition-all",
                    mode.active
                      ? "bg-white border-slate-200 shadow-2xs"
                      : "bg-slate-50/70 border-slate-200/70"
                  )}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div
                      className={cn(
                        "size-10 rounded-xl border flex items-center justify-center",
                        mode.iconStyle
                      )}
                    >
                      <Icon className="size-5" />
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateCompanySettings.mutate({
                          [mode.key]: !mode.active,
                        })
                      }
                      className={cn(
                        "w-12 h-6 rounded-full transition-all relative cursor-pointer",
                        mode.active ? "bg-emerald-500" : "bg-slate-300"
                      )}
                    >
                      <div
                        className={cn(
                          "absolute top-1 size-4 rounded-full bg-white transition-all shadow-sm",
                          mode.active ? "right-1" : "left-1"
                        )}
                      />
                    </button>
                  </div>
                  <h3 className="font-bold text-sm text-slate-900">{mode.title}</h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">{mode.desc}</p>
                  {mode.warning && (
                    <div className="mt-3 p-2.5 rounded-xl bg-amber-50 border border-amber-200 flex items-center gap-2">
                      <Info className="size-3.5 text-amber-600 shrink-0" />
                      <p className="text-[11px] text-amber-800 font-semibold">{mode.warning}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Section 2: Restaurant Table Management (Only when Restaurant Mode is active) */}
        {company?.enable_restaurant_mode && (
          <section className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-6 shadow-2xs space-y-5">
            <div className="flex items-center justify-between flex-wrap gap-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="size-9 rounded-xl bg-amber-50 text-amber-600 border border-amber-100 flex items-center justify-center">
                  <Utensils className="size-4" />
                </div>
                <div>
                  <h2 className="text-sm font-black text-slate-900">Restaurant Floor Tables</h2>
                  <p className="text-[11px] text-slate-400 font-medium">
                    Manage dining tables, seating capacity, and table numbers
                  </p>
                </div>
              </div>
              {!isAdding && (
                <button
                  onClick={() => setIsAdding(true)}
                  className="h-9 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-2xs cursor-pointer"
                >
                  <Plus className="size-3.5" />
                  <span>Add New Table</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {isAdding && (
                <div className="p-5 rounded-2xl border-2 border-indigo-200 bg-indigo-50/40 space-y-3 animate-in fade-in zoom-in-95">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black uppercase tracking-wider text-indigo-700">
                      New Table
                    </span>
                    <button
                      onClick={() => setIsAdding(false)}
                      className="text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      <X className="size-4" />
                    </button>
                  </div>
                  <input
                    placeholder="Table Name (e.g. Window Booth)"
                    className="w-full h-9 px-3 rounded-xl bg-white border border-slate-200 text-xs font-semibold outline-none focus:border-indigo-500"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      placeholder="Number (T1)"
                      className="h-9 px-3 rounded-xl bg-white border border-slate-200 text-xs font-semibold outline-none focus:border-indigo-500"
                      value={formData.table_number}
                      onChange={(e) => setFormData({ ...formData, table_number: e.target.value })}
                    />
                    <input
                      type="number"
                      placeholder="Seats"
                      className="h-9 px-3 rounded-xl bg-white border border-slate-200 text-xs font-semibold outline-none focus:border-indigo-500"
                      value={formData.capacity}
                      onChange={(e) =>
                        setFormData({ ...formData, capacity: parseInt(e.target.value) || 4 })
                      }
                    />
                  </div>
                  <button
                    disabled={createTable.isPending}
                    onClick={() => createTable.mutate(formData)}
                    className="w-full h-9 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {createTable.isPending ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Save className="size-3.5" />
                    )}
                    <span>Save Table</span>
                  </button>
                </div>
              )}

              {tables.map((table) => (
                <div
                  key={table.id}
                  className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 hover:border-indigo-300 hover:bg-white transition-all group relative"
                >
                  {editingId === table.id ? (
                    <div className="space-y-2.5">
                      <input
                        className="w-full h-9 px-3 rounded-xl bg-white border border-slate-200 text-xs font-semibold"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          className="h-9 px-3 rounded-xl bg-white border border-slate-200 text-xs font-semibold"
                          value={formData.table_number}
                          onChange={(e) =>
                            setFormData({ ...formData, table_number: e.target.value })
                          }
                        />
                        <input
                          type="number"
                          className="h-9 px-3 rounded-xl bg-white border border-slate-200 text-xs font-semibold"
                          value={formData.capacity}
                          onChange={(e) =>
                            setFormData({ ...formData, capacity: parseInt(e.target.value) || 4 })
                          }
                        />
                      </div>
                      <div className="flex gap-2 pt-1">
                        <button
                          onClick={() => updateTable.mutate({ id: table.id, data: formData })}
                          className="flex-1 h-8 bg-slate-900 text-white rounded-lg text-xs font-bold cursor-pointer"
                        >
                          Save
                        </button>
                        <button
                          onClick={() => setEditingId(null)}
                          className="px-3 h-8 border border-slate-200 bg-white rounded-lg text-xs font-semibold cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center gap-3">
                        <div
                          className={cn(
                            "size-10 rounded-xl flex items-center justify-center text-sm font-black border",
                            table.status === "occupied"
                              ? "bg-amber-50 text-amber-700 border-amber-200"
                              : "bg-emerald-50 text-emerald-700 border-emerald-200"
                          )}
                        >
                          {table.table_number}
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-xs text-slate-900 truncate">
                            {table.name || `Table ${table.table_number}`}
                          </div>
                          <div className="text-[11px] text-slate-500 capitalize">
                            {table.capacity} Seats • {table.status}
                          </div>
                        </div>
                      </div>

                      <div className="absolute top-3.5 right-3.5 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => handleEdit(table)}
                          className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-indigo-600 transition-colors cursor-pointer"
                        >
                          <Edit2 className="size-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            if (confirm("Delete this table?")) deleteTable.mutate(table.id);
                          }}
                          className="p-1.5 hover:bg-rose-50 rounded-lg text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Section 3: Terminal Configuration */}
        <section className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-6 shadow-2xs space-y-5">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
            <div className="size-9 rounded-xl bg-slate-100 text-slate-700 border border-slate-200 flex items-center justify-center">
              <TableIcon className="size-4" />
            </div>
            <div>
              <h2 className="text-sm font-black text-slate-900">Terminal Configuration</h2>
              <p className="text-[11px] text-slate-400 font-medium">
                Tax calculation, cart security overrides, and hardware drawer rules
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center justify-between p-4 rounded-2xl border border-slate-200/80 bg-slate-50/50">
              <div>
                <div className="font-bold text-xs text-slate-900">Tax-Inclusive Pricing</div>
                <div className="text-[11px] text-slate-500">Prices shown include VAT (16%)</div>
              </div>
              <button
                onClick={() =>
                  updateCompanySettings.mutate({
                    tax_inclusive_pricing: !company?.tax_inclusive_pricing,
                  })
                }
                className={cn(
                  "w-12 h-6 rounded-full transition-all relative cursor-pointer",
                  company?.tax_inclusive_pricing ? "bg-emerald-500" : "bg-slate-300"
                )}
              >
                <div
                  className={cn(
                    "absolute top-1 size-4 rounded-full bg-white transition-all shadow-sm",
                    company?.tax_inclusive_pricing ? "right-1" : "left-1"
                  )}
                />
              </button>
            </div>

            <div className="flex items-center justify-between p-4 rounded-2xl border border-slate-200/80 bg-slate-50/50">
              <div>
                <div className="font-bold text-xs text-slate-900">
                  Require Manager PIN to Clear Cart
                </div>
                <div className="text-[11px] text-slate-500">
                  Locks active POS basket; requires override to empty
                </div>
              </div>
              <button
                onClick={() =>
                  updateCompanySettings.mutate({
                    require_manager_to_clear_cart: !company?.require_manager_to_clear_cart,
                  })
                }
                className={cn(
                  "w-12 h-6 rounded-full transition-all relative cursor-pointer",
                  company?.require_manager_to_clear_cart ? "bg-emerald-500" : "bg-slate-300"
                )}
              >
                <div
                  className={cn(
                    "absolute top-1 size-4 rounded-full bg-white transition-all shadow-sm",
                    company?.require_manager_to_clear_cart ? "right-1" : "left-1"
                  )}
                />
              </button>
            </div>

            {company?.require_manager_to_clear_cart && (
              <div className="flex items-center justify-between p-4 rounded-2xl border border-indigo-200 bg-indigo-50/40 animate-in slide-in-from-top-2">
                <div>
                  <div className="font-bold text-xs text-slate-900">Manager Override PIN</div>
                  <div className="text-[11px] text-slate-500">
                    4-digit security code for cart clear overrides
                  </div>
                </div>
                <input
                  type="text"
                  maxLength={4}
                  pattern="\d{4}"
                  defaultValue={company?.manager_pin || "0000"}
                  onBlur={(e) => {
                    const val = e.target.value;
                    if (val.length === 4 && /^\d+$/.test(val)) {
                      updateCompanySettings.mutate({ manager_pin: val });
                    }
                  }}
                  className="w-20 h-9 px-3 text-center text-xs font-black tracking-widest rounded-xl bg-white border border-slate-200 focus:outline-none focus:border-indigo-500"
                />
              </div>
            )}

            <div className="flex items-center justify-between p-4 rounded-2xl border border-slate-200/80 bg-slate-50/50">
              <div>
                <div className="font-bold text-xs text-slate-900">
                  Link POS Cash Payments to Register Drawer
                </div>
                <div className="text-[11px] text-slate-500">
                  Opens cash drawer automatically on cash completion
                </div>
              </div>
              <button
                onClick={() =>
                  updateCompanySettings.mutate({
                    link_cash_register: !company?.link_cash_register,
                  })
                }
                className={cn(
                  "w-12 h-6 rounded-full transition-all relative cursor-pointer",
                  company?.link_cash_register ? "bg-emerald-500" : "bg-slate-300"
                )}
              >
                <div
                  className={cn(
                    "absolute top-1 size-4 rounded-full bg-white transition-all shadow-sm",
                    company?.link_cash_register ? "right-1" : "left-1"
                  )}
                />
              </button>
            </div>
          </div>
        </section>

        {/* POS Terminals & Counters Registry */}
        <section className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-black text-slate-900">POS Terminals &amp; Counters</h2>
              <p className="text-[11px] text-slate-400 font-medium">
                Register physical tills/counters (e.g. POS-01, WHOLESALE-DESK) with optional M-Pesa Till &amp; eTIMS overrides.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 text-xs">
            <input
              placeholder="Code (POS-01)"
              value={termForm.code}
              onChange={(e) => setTermForm({ ...termForm, code: e.target.value.toUpperCase() })}
              className="h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 font-mono font-bold"
            />
            <input
              placeholder="Counter Name"
              value={termForm.name}
              onChange={(e) => setTermForm({ ...termForm, name: e.target.value })}
              className="h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 font-semibold sm:col-span-2"
            />
            <input
              placeholder="M-Pesa Till (Optional)"
              value={termForm.mpesa_till_number}
              onChange={(e) => setTermForm({ ...termForm, mpesa_till_number: e.target.value })}
              className="h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 font-mono"
            />
            <button
              type="button"
              disabled={createTerminal.isPending || !termForm.code || !termForm.name}
              onClick={async () => {
                await createTerminal.mutateAsync(termForm);
                setTermForm({ code: "", name: "", mpesa_till_number: "", etims_serial_number: "" });
                toast.success("POS Terminal registered");
              }}
              className="h-9 px-4 rounded-xl bg-slate-900 text-white font-bold hover:bg-slate-800 cursor-pointer disabled:opacity-50"
            >
              Add Terminal
            </button>
          </div>

          {posTerminals.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
              {posTerminals.map((t: any) => (
                <div key={t.id} className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50/50 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="font-mono font-black text-indigo-700">{t.code}</span>
                    <div className="font-bold text-slate-900">{t.name}</div>
                    {t.mpesa_till_number && <div className="text-[10px] text-slate-500">M-Pesa Till: {t.mpesa_till_number}</div>}
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteTerminal.mutate(t.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                    title="Remove terminal"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
