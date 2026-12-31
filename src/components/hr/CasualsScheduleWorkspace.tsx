import React, { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Smartphone,
  Plus,
  CheckCircle2,
  Loader2,
  Users,
  Coins,
  Clock,
  Send,
  Download,
  Trash2,
  CalendarDays,
  CheckSquare,
  Square,
  AlertTriangle,
  FileSpreadsheet,
} from "lucide-react";
import { useProjects } from "@/lib/api-field-service";
import { useLedgers } from "@/lib/api-financials";
import { useUserProfile } from "@/lib/api-hooks";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface ScheduleDraftRow {
  key: string;
  employee?: number | null;
  worker_name: string;
  phone_number: string;
  national_id: string;
  work_location: string;
  work_description: string;
  days_worked: string;
  daily_rate: string;
}

const newEmptyRow = (): ScheduleDraftRow => ({
  key: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  employee: null,
  worker_name: "",
  phone_number: "",
  national_id: "",
  work_location: "",
  work_description: "",
  days_worked: "1",
  daily_rate: "",
});

export function CasualsScheduleWorkspace() {
  const qc = useQueryClient();
  const { data: profile } = useUserProfile();
  const { data: projects = [] } = useProjects();
  const { data: ledgersData } = useLedgers();

  const [activeTab, setActiveTab] = useState<"schedule" | "prepare" | "b2c_logs">("schedule");
  const [statusFilter, setStatusFilter] = useState("all");
  const [scheduleFilter, setScheduleFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [payingId, setPayingId] = useState<number | null>(null);
  const [showBulkB2CModal, setShowBulkB2CModal] = useState(false);

  // Schedule Builder state
  const [scheduleRef, setScheduleRef] = useState("");
  const [paymentDate, setPaymentDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [batchProject, setBatchProject] = useState("");
  const [batchExpenseAccount, setBatchExpenseAccount] = useState("");
  const [draftRows, setDraftRows] = useState<ScheduleDraftRow[]>([newEmptyRow()]);

  const { data: casuals = [], isLoading } = useQuery({
    queryKey: ["casual-payments"],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/accounting/casual-payments/");
      return Array.isArray(data) ? data : data?.results || [];
    },
  });

  const { data: roster = [], isFetching: loadingRoster } = useQuery({
    queryKey: ["casual-roster"],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/accounting/casual-payments/casual-roster/");
      return Array.isArray(data) ? data : [];
    },
  });

  const { data: b2cLogs = [], isLoading: loadingB2C } = useQuery({
    queryKey: ["mpesa-b2c-casuals"],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/integrations/mpesa-b2c/");
      const rows = Array.isArray(data) ? data : data?.results || [];
      return rows.filter((r: any) => r.purpose === "casual_payment");
    },
    enabled: activeTab === "b2c_logs",
  });

  const canApprove = useMemo(() => {
    if (profile?.is_superuser) return true;
    const perms: string[] = Array.isArray(profile?.permissions) ? profile.permissions : [];
    return perms.includes("accounting.can_approve_expense");
  }, [profile]);

  const list: any[] = Array.isArray(casuals) ? casuals : [];
  const projectList: any[] = Array.isArray(projects) ? projects : (projects as any)?.results || [];
  const ledgerList: any[] = useMemo(() => {
    const raw = Array.isArray(ledgersData) ? ledgersData : (ledgersData as any)?.results || [];
    return raw.filter((l: any) => {
      const rawType =
        typeof l.account_type === "string"
          ? l.account_type
          : l.account_type?.name || l.account_type_name || l.type || "";
      const t = String(rawType).toLowerCase();
      return !t || t.includes("expense") || t.includes("cost");
    });
  }, [ledgersData]);

  const scheduleRefs = useMemo(() => {
    const refs = new Set<string>();
    list.forEach((c) => {
      if (c.schedule_ref) refs.add(c.schedule_ref);
    });
    return Array.from(refs);
  }, [list]);

  const filtered = useMemo(() => {
    return list.filter((c) => {
      if (statusFilter !== "all" && (c.status || "").toLowerCase() !== statusFilter) return false;
      if (scheduleFilter !== "all" && (c.schedule_ref || "") !== scheduleFilter) return false;
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const hay = `${c.worker_name || ""} ${c.phone_number || ""} ${c.national_id || ""} ${c.schedule_ref || ""} ${c.work_location || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [list, statusFilter, scheduleFilter, searchTerm]);

  const kpis = useMemo(() => {
    const pending = list.filter((c) => c.status === "Pending");
    const approved = list.filter((c) => c.status === "Approved");
    const paid = list.filter((c) => c.status === "Paid");
    const sum = (arr: any[]) => arr.reduce((s, r) => s + Number(r.total_amount || 0), 0);
    return {
      rosterCount: Array.isArray(roster) ? roster.length : 0,
      pendingCount: pending.length,
      pendingTotal: sum(pending),
      approvedCount: approved.length,
      approvedTotal: sum(approved),
      paidTotal: sum(paid),
    };
  }, [list, roster]);

  const selectedRows = useMemo(
    () => list.filter((c) => selectedIds.includes(c.id)),
    [list, selectedIds]
  );
  const selectedPendingIds = useMemo(
    () => selectedRows.filter((c) => c.status === "Pending").map((c) => c.id),
    [selectedRows]
  );
  const selectedDisbursable = useMemo(
    () => selectedRows.filter((c) => c.status === "Approved" || c.status === "Failed"),
    [selectedRows]
  );

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleSelectAllVisible = () => {
    const visibleIds = filtered.map((c) => c.id);
    const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const approveCasual = useMutation({
    mutationFn: async (id: number) => {
      const { data } = await api.post(`/api/v1/accounting/casual-payments/${id}/approve/`);
      return data;
    },
    onSuccess: () => {
      toast.success("Casual payment approved & expense posted.");
      qc.invalidateQueries({ queryKey: ["casual-payments"] });
    },
    onError: (err: any) => toast.error(err?.response?.data?.error || "Permission denied."),
  });

  const bulkApprove = useMutation({
    mutationFn: async (ids: number[]) => {
      const { data } = await api.post("/api/v1/accounting/casual-payments/bulk-approve/", { ids });
      return data;
    },
    onSuccess: (data) => {
      toast.success(`Approved ${data.approved_count} casual payment(s).`);
      setSelectedIds([]);
      qc.invalidateQueries({ queryKey: ["casual-payments"] });
    },
    onError: (err: any) => toast.error(err?.response?.data?.error || "Bulk approval failed."),
  });

  const bulkPayB2C = useMutation({
    mutationFn: async (ids: number[]) => {
      const { data } = await api.post("/api/v1/accounting/casual-payments/bulk-pay-b2c/", { ids });
      return data;
    },
    onSuccess: (data) => {
      toast.success(
        `Bulk B2C complete: ${data.submitted_count} submitted, ${data.failed_count} failed, ${data.skipped_count} skipped.`
      );
      setShowBulkB2CModal(false);
      setSelectedIds([]);
      qc.invalidateQueries({ queryKey: ["casual-payments"] });
      qc.invalidateQueries({ queryKey: ["mpesa-b2c-casuals"] });
    },
    onError: (err: any) => toast.error(err?.response?.data?.error || "Bulk B2C payout failed."),
  });

  const bulkCreate = useMutation({
    mutationFn: async () => {
      const validItems = draftRows
        .filter((r) => r.worker_name.trim() && r.phone_number.trim() && Number(r.daily_rate || 0) > 0)
        .map((r) => ({
          employee: r.employee || null,
          worker_name: r.worker_name.trim(),
          phone_number: r.phone_number.trim(),
          national_id: r.national_id.trim(),
          work_location: r.work_location.trim(),
          work_description: r.work_description.trim(),
          days_worked: Number(r.days_worked || 1),
          daily_rate: Number(r.daily_rate || 0),
        }));
      if (validItems.length === 0) {
        throw new Error("Add at least one casual worker with name, phone, and daily rate.");
      }
      const { data } = await api.post("/api/v1/accounting/casual-payments/bulk-create/", {
        schedule_ref: scheduleRef.trim(),
        payment_date: paymentDate,
        project: batchProject ? Number(batchProject) : null,
        expense_account: batchExpenseAccount ? Number(batchExpenseAccount) : null,
        items: validItems,
      });
      return data;
    },
    onSuccess: (data) => {
      toast.success(`Created schedule ${data.schedule_ref} (${data.created_count} workers) for approval.`);
      setScheduleRef("");
      setDraftRows([newEmptyRow()]);
      setActiveTab("schedule");
      qc.invalidateQueries({ queryKey: ["casual-payments"] });
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.error || err?.message || "Failed to submit schedule."),
  });

  const handlePayB2C = async (cp: any) => {
    setPayingId(cp.id);
    try {
      const { data } = await api.post(`/api/v1/accounting/casual-payments/${cp.id}/pay-b2c/`);
      toast.success(`M-Pesa B2C submitted (${data.originator_conversation_id}).`);
      qc.invalidateQueries({ queryKey: ["casual-payments"] });
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to initiate M-Pesa B2C payout.");
    } finally {
      setPayingId(null);
    }
  };

  const handleLoadRoster = () => {
    if (!Array.isArray(roster) || roster.length === 0) {
      toast.info("No active casual employees found in HR Employees. You can add rows manually.");
      return;
    }
    const mapped: ScheduleDraftRow[] = roster.map((emp: any) => ({
      key: `emp-${emp.id}`,
      employee: emp.id,
      worker_name: emp.full_name || "",
      phone_number: emp.phone_number || "",
      national_id: emp.national_id || "",
      work_location: emp.work_location || "",
      work_description: emp.designation || "Casual Labour",
      days_worked: "1",
      daily_rate: emp.default_daily_rate != null ? String(emp.default_daily_rate) : "",
    }));
    setDraftRows(mapped);
    toast.success(`Loaded ${mapped.length} casual worker(s) from HR Roster.`);
  };

  const handleExportCsv = async () => {
    try {
      const params = new URLSearchParams();
      if (scheduleFilter !== "all") params.set("schedule_ref", scheduleFilter);
      if (statusFilter !== "all") params.set("status", statusFilter);
      const res = await api.get(`/api/v1/accounting/casual-payments/schedule-export/?${params.toString()}`, {
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `casual_payout_schedule_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      toast.error("Failed to export schedule CSV.");
    }
  };

  const draftGrandTotal = useMemo(
    () =>
      draftRows.reduce(
        (sum, r) => sum + Math.max(1, Number(r.days_worked || 1)) * Number(r.daily_rate || 0),
        0
      ),
    [draftRows]
  );

  return (
    <div className="min-h-screen bg-[#f8fafc] p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-sm flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
            <Smartphone className="size-3" /> HR Casuals • Daraja M-Pesa B2C
          </span>
          <h1 className="text-2xl font-black text-slate-900 mt-2">Casuals Payroll &amp; Bulk B2C Schedule</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Prepare casual wage schedules from HR, approve expenses in batch, and disburse directly to M-Pesa in bulk.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50"
          >
            <Download className="size-4" /> Export Schedule CSV
          </button>
          <button
            onClick={() => setActiveTab("prepare")}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 shadow-sm"
          >
            <Plus className="size-4" /> Prepare Payout Schedule
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm flex items-center gap-3.5">
          <div className="size-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Users className="size-5" />
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase text-slate-400">HR Casual Roster</div>
            <div className="text-lg font-black text-slate-900">{kpis.rosterCount} Active</div>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm flex items-center gap-3.5">
          <div className="size-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Clock className="size-5" />
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase text-slate-400">Pending Approval ({kpis.pendingCount})</div>
            <div className="text-lg font-black text-slate-900">KES {kpis.pendingTotal.toLocaleString()}</div>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm flex items-center gap-3.5">
          <div className="size-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Send className="size-5" />
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase text-slate-400">Ready for B2C ({kpis.approvedCount})</div>
            <div className="text-lg font-black text-indigo-700">KES {kpis.approvedTotal.toLocaleString()}</div>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm flex items-center gap-3.5">
          <div className="size-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Coins className="size-5" />
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase text-slate-400">Disbursed (Paid)</div>
            <div className="text-lg font-black text-emerald-700">KES {kpis.paidTotal.toLocaleString()}</div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        {[
          { id: "schedule", label: "Payout Schedule & Bulk B2C", icon: FileSpreadsheet },
          { id: "prepare", label: "Prepare New Schedule", icon: CalendarDays },
          { id: "b2c_logs", label: "M-Pesa B2C Logs", icon: Smartphone },
        ].map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id as any)}
              className={cn(
                "inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition",
                active
                  ? "bg-slate-900 text-white shadow-sm"
                  : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
              )}
            >
              <Icon className="size-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: PAYOUT SCHEDULE & BULK B2C */}
      {activeTab === "schedule" && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {["all", "pending", "approved", "paid", "failed"].map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition",
                    statusFilter === st ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  )}
                >
                  {st}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={scheduleFilter}
                onChange={(e) => setScheduleFilter(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold bg-white"
              >
                <option value="all">All Schedules / Batches</option>
                {scheduleRefs.map((ref) => (
                  <option key={ref} value={ref}>{ref}</option>
                ))}
              </select>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search worker, phone, ID..."
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs w-52"
              />
            </div>
          </div>

          {/* Bulk Action Bar */}
          {selectedIds.length > 0 && (
            <div className="bg-slate-900 text-white rounded-2xl px-5 py-3 flex flex-wrap items-center justify-between gap-3 shadow-lg">
              <div className="text-xs font-bold">
                {selectedIds.length} worker(s) selected — Total KES{" "}
                {selectedRows.reduce((s, r) => s + Number(r.total_amount || 0), 0).toLocaleString()}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {canApprove && selectedPendingIds.length > 0 && (
                  <button
                    onClick={() => bulkApprove.mutate(selectedPendingIds)}
                    disabled={bulkApprove.isPending}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-bold"
                  >
                    {bulkApprove.isPending ? <Loader2 className="size-3.5 animate-spin" /> : <CheckCircle2 className="size-3.5" />}
                    Approve Selected ({selectedPendingIds.length})
                  </button>
                )}
                {canApprove && selectedDisbursable.length > 0 && (
                  <button
                    onClick={() => setShowBulkB2CModal(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold"
                  >
                    <Smartphone className="size-3.5" />
                    Bulk Pay M-Pesa B2C ({selectedDisbursable.length})
                  </button>
                )}
                <button
                  onClick={() => setSelectedIds([])}
                  className="px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-xs font-bold"
                >
                  Clear
                </button>
              </div>
            </div>
          )}

          {/* Table */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4 w-10">
                    <button onClick={toggleSelectAllVisible} title="Select all visible" className="text-slate-500 hover:text-slate-900">
                      {filtered.length > 0 && filtered.every((c) => selectedIds.includes(c.id)) ? (
                        <CheckSquare className="size-4 text-slate-900" />
                      ) : (
                        <Square className="size-4" />
                      )}
                    </button>
                  </th>
                  <th className="py-3 px-4">Schedule / Date</th>
                  <th className="py-3 px-4">Worker / Phone</th>
                  <th className="py-3 px-4">Place / Project / Task</th>
                  <th className="py-3 px-4 text-right">Days × Rate</th>
                  <th className="py-3 px-4 text-right">Total (KES)</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {isLoading ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      <Loader2 className="size-5 animate-spin mx-auto mb-2" />
                      Loading casual schedule...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      No casual payments found. Use <strong>Prepare New Schedule</strong> to load workers from HR.
                    </td>
                  </tr>
                ) : (
                  filtered.map((cp: any) => {
                    const checked = selectedIds.includes(cp.id);
                    return (
                      <tr key={cp.id} className={cn("hover:bg-slate-50/80", checked && "bg-blue-50/40")}>
                        <td className="py-3 px-4">
                          <button onClick={() => toggleSelect(cp.id)} className="text-slate-500 hover:text-slate-900">
                            {checked ? <CheckSquare className="size-4 text-blue-600" /> : <Square className="size-4" />}
                          </button>
                        </td>
                        <td className="py-3 px-4">
                          <div className="text-xs font-bold text-slate-800">{cp.schedule_ref || `CAS-${cp.id}`}</div>
                          <div className="text-[11px] text-slate-500">{cp.payment_date || (cp.created_on || "").slice(0, 10)}</div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-900">{cp.worker_name}</div>
                          <div className="text-xs text-slate-500">
                            {cp.phone_number}
                            {cp.national_id ? ` • ID: ${cp.national_id}` : ""}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600">
                          <div className="font-semibold text-slate-800">{cp.work_location || cp.project_name || "General Operations"}</div>
                          <div className="text-slate-400">
                            {cp.project_name && cp.work_location ? `${cp.project_name} • ` : ""}
                            {cp.work_description || "—"}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right text-xs text-slate-600">
                          {cp.days_worked}d × {Number(cp.daily_rate || 0).toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-slate-900">
                          {Number(cp.total_amount || 0).toLocaleString()}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={cn(
                              "inline-flex px-2 py-0.5 rounded-full text-[11px] font-bold uppercase",
                              cp.status === "Paid"
                                ? "bg-emerald-50 text-emerald-700"
                                : cp.status === "Approved"
                                ? "bg-blue-50 text-blue-700"
                                : cp.status === "Failed"
                                ? "bg-red-50 text-red-700"
                                : "bg-amber-50 text-amber-700"
                            )}
                          >
                            {cp.status}
                          </span>
                          {cp.b2c_status?.receipt && (
                            <div className="text-[10px] font-mono text-emerald-700 mt-0.5">
                              {cp.b2c_status.receipt}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {cp.status === "Pending" && canApprove && (
                              <button
                                onClick={() => approveCasual.mutate(cp.id)}
                                disabled={approveCasual.isPending}
                                className="px-2.5 py-1 rounded-lg bg-blue-600 text-white text-xs font-bold hover:bg-blue-700"
                              >
                                Approve
                              </button>
                            )}
                            {(cp.status === "Approved" || cp.status === "Failed") && canApprove && (
                              <button
                                onClick={() => handlePayB2C(cp)}
                                disabled={payingId === cp.id}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700"
                              >
                                {payingId === cp.id ? (
                                  <Loader2 className="size-3 animate-spin" />
                                ) : (
                                  <Smartphone className="size-3" />
                                )}
                                Pay B2C
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: PREPARE NEW SCHEDULE */}
      {activeTab === "prepare" && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-sm space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-black text-slate-900">Prepare Casuals Payout Schedule</h2>
              <p className="text-xs text-slate-500">
                Load active casual workers from HR or add ad-hoc workers, set days &amp; rates, and submit as one batch.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={handleLoadRoster}
                disabled={loadingRoster}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 text-xs font-bold hover:bg-blue-100"
              >
                <Users className="size-4" /> Load HR Casual Roster ({Array.isArray(roster) ? roster.length : 0})
              </button>
              <button
                onClick={() => setDraftRows((prev) => [...prev, newEmptyRow()])}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold hover:bg-slate-50"
              >
                <Plus className="size-4" /> Add Row
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="text-[11px] font-bold uppercase text-slate-500">Schedule / Batch Ref (Optional)</label>
              <input
                type="text"
                value={scheduleRef}
                onChange={(e) => setScheduleRef(e.target.value)}
                placeholder="Auto-generated if blank"
                className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase text-slate-500">Payment Date</label>
              <input
                type="date"
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase text-slate-500">Project (Optional)</label>
              <select
                value={batchProject}
                onChange={(e) => setBatchProject(e.target.value)}
                className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-sm"
              >
                <option value="">General Operations</option>
                {projectList.map((p: any) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase text-slate-500">Expense Account</label>
              <select
                value={batchExpenseAccount}
                onChange={(e) => setBatchExpenseAccount(e.target.value)}
                className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-sm"
              >
                <option value="">Default Casual Wages Account</option>
                {ledgerList.map((l: any) => (
                  <option key={l.id} value={l.id}>{l.code ? `${l.code} - ` : ""}{l.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                  <th className="py-2.5 px-3">Worker Name *</th>
                  <th className="py-2.5 px-3">M-Pesa Phone *</th>
                  <th className="py-2.5 px-3">National ID</th>
                  <th className="py-2.5 px-3">Place / Site</th>
                  <th className="py-2.5 px-3">Task / Description</th>
                  <th className="py-2.5 px-3 w-24">Days</th>
                  <th className="py-2.5 px-3 w-32">Daily Rate *</th>
                  <th className="py-2.5 px-3 text-right w-32">Line Total</th>
                  <th className="py-2.5 px-2 w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {draftRows.map((row) => {
                  const lineTotal = Math.max(1, Number(row.days_worked || 1)) * Number(row.daily_rate || 0);
                  return (
                    <tr key={row.key}>
                      <td className="p-2">
                        <input
                          type="text"
                          value={row.worker_name}
                          onChange={(e) =>
                            setDraftRows((prev) =>
                              prev.map((r) => (r.key === row.key ? { ...r, worker_name: e.target.value } : r))
                            )
                          }
                          placeholder="Full name"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="text"
                          value={row.phone_number}
                          onChange={(e) =>
                            setDraftRows((prev) =>
                              prev.map((r) => (r.key === row.key ? { ...r, phone_number: e.target.value } : r))
                            )
                          }
                          placeholder="07XXXXXXXX"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="text"
                          value={row.national_id}
                          onChange={(e) =>
                            setDraftRows((prev) =>
                              prev.map((r) => (r.key === row.key ? { ...r, national_id: e.target.value } : r))
                            )
                          }
                          placeholder="ID No."
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="text"
                          value={row.work_location}
                          onChange={(e) =>
                            setDraftRows((prev) =>
                              prev.map((r) => (r.key === row.key ? { ...r, work_location: e.target.value } : r))
                            )
                          }
                          placeholder="Site / Station"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="text"
                          value={row.work_description}
                          onChange={(e) =>
                            setDraftRows((prev) =>
                              prev.map((r) => (r.key === row.key ? { ...r, work_description: e.target.value } : r))
                            )
                          }
                          placeholder="e.g. Site trenching"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="number"
                          min="1"
                          value={row.days_worked}
                          onChange={(e) =>
                            setDraftRows((prev) =>
                              prev.map((r) => (r.key === row.key ? { ...r, days_worked: e.target.value } : r))
                            )
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="number"
                          min="0"
                          value={row.daily_rate}
                          onChange={(e) =>
                            setDraftRows((prev) =>
                              prev.map((r) => (r.key === row.key ? { ...r, daily_rate: e.target.value } : r))
                            )
                          }
                          placeholder="0.00"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                        />
                      </td>
                      <td className="p-2 text-right font-bold text-slate-900 text-xs">
                        KES {lineTotal.toLocaleString()}
                      </td>
                      <td className="p-2 text-center">
                        <button
                          onClick={() =>
                            setDraftRows((prev) => (prev.length > 1 ? prev.filter((r) => r.key !== row.key) : prev))
                          }
                          className="text-slate-400 hover:text-red-600"
                          title="Remove row"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
            <div className="text-sm font-black text-slate-900">
              Schedule Grand Total: <span className="text-emerald-700">KES {draftGrandTotal.toLocaleString()}</span>
            </div>
            <button
              onClick={() => bulkCreate.mutate()}
              disabled={bulkCreate.isPending}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 disabled:opacity-50"
            >
              {bulkCreate.isPending && <Loader2 className="size-4 animate-spin" />}
              Submit Schedule for Approval
            </button>
          </div>
        </div>
      )}

      {/* TAB 3: M-PESA B2C LOGS */}
      {activeTab === "b2c_logs" && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Recipient / Phone</th>
                <th className="py-3 px-4 text-right">Amount (KES)</th>
                <th className="py-3 px-4">Originator Ref</th>
                <th className="py-3 px-4">M-Pesa Receipt</th>
                <th className="py-3 px-4">Status / Result</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loadingB2C ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">
                    <Loader2 className="size-5 animate-spin mx-auto mb-2" /> Loading B2C transactions...
                  </td>
                </tr>
              ) : b2cLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">
                    No casual M-Pesa B2C disbursements recorded yet.
                  </td>
                </tr>
              ) : (
                b2cLogs.map((tx: any) => (
                  <tr key={tx.id} className="hover:bg-slate-50/80">
                    <td className="py-3 px-4 text-xs text-slate-500">{(tx.created_on || "").slice(0, 16).replace("T", " ")}</td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{tx.recipient_name}</div>
                      <div className="text-xs text-slate-500">{tx.phone_number}</div>
                    </td>
                    <td className="py-3 px-4 text-right font-bold">{Number(tx.amount || 0).toLocaleString()}</td>
                    <td className="py-3 px-4 text-xs font-mono text-slate-600">{tx.originator_conversation_id}</td>
                    <td className="py-3 px-4 text-xs font-mono text-emerald-700">{tx.mpesa_receipt_number || "—"}</td>
                    <td className="py-3 px-4">
                      <span
                        className={cn(
                          "inline-flex px-2 py-0.5 rounded-full text-[11px] font-bold uppercase",
                          tx.status === "completed"
                            ? "bg-emerald-50 text-emerald-700"
                            : tx.status === "failed" || tx.status === "timed_out"
                            ? "bg-red-50 text-red-700"
                            : "bg-blue-50 text-blue-700"
                        )}
                      >
                        {tx.status}
                      </span>
                      {tx.result_desc && <div className="text-[11px] text-slate-500 mt-0.5">{tx.result_desc}</div>}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Bulk B2C Confirmation Modal */}
      {showBulkB2CModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-start gap-3">
              <div className="size-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                <AlertTriangle className="size-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">Confirm Bulk M-Pesa B2C Disbursement</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  You are about to initiate Daraja M-Pesa B2C payouts to {selectedDisbursable.length} worker(s).
                </p>
              </div>
            </div>

            <div className="max-h-56 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
              {selectedDisbursable.map((r: any) => (
                <div key={r.id} className="px-3 py-2 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-bold text-slate-900">{r.worker_name}</div>
                    <div className="text-slate-500">{r.phone_number}</div>
                  </div>
                  <div className="font-bold text-slate-900">KES {Number(r.total_amount || 0).toLocaleString()}</div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between bg-slate-50 rounded-xl px-4 py-2.5 text-sm font-black">
              <span>Total Disbursement</span>
              <span className="text-emerald-700">
                KES {selectedDisbursable.reduce((s, r) => s + Number(r.total_amount || 0), 0).toLocaleString()}
              </span>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setShowBulkB2CModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600"
              >
                Cancel
              </button>
              <button
                onClick={() => bulkPayB2C.mutate(selectedDisbursable.map((r) => r.id))}
                disabled={bulkPayB2C.isPending}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 disabled:opacity-50"
              >
                {bulkPayB2C.isPending && <Loader2 className="size-3.5 animate-spin" />}
                Confirm &amp; Disburse Now
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
