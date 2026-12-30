import React, { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ShieldCheck, CheckCircle2, XCircle, ArrowUpRight, Search, RefreshCcw } from "lucide-react";
import { api } from "@/lib/api";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/approvals")({
  head: () => ({ meta: [{ title: "Approval Centre — Fahari Nexus" }] }),
  component: ApprovalCentrePage,
});

const DOC_TABS = [
  { id: "all", label: "All Pending" },
  { id: "quotation", label: "Quotations" },
  { id: "customer_lpo", label: "Customer LPOs" },
  { id: "invoice", label: "Invoices" },
  { id: "supplier_voucher", label: "Supplier Vouchers" },
  { id: "casual_payment", label: "Casual / B2C" },
  { id: "facilitation", label: "Facilitations" },
  { id: "work_plan", label: "Work Plans" },
  { id: "leave", label: "Leave" },
];

function ApprovalCentrePage() {
  const qc = useQueryClient();
  const [typeFilter, setTypeFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [rejectTarget, setRejectTarget] = useState<any>(null);
  const [rejectNotes, setRejectNotes] = useState("");

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["approvals", "pending"],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/approvals/pending/");
      return data;
    },
  });

  const actMutation = useMutation({
    mutationFn: async (payload: { document_type: string; id: number; action: "approve" | "reject"; notes?: string }) => {
      const { data } = await api.post("/api/v1/approvals/act/", payload);
      return data;
    },
    onSuccess: (res: any) => {
      toast.success(`${res?.reference || "Document"} ${res?.status || "updated"}.`);
      qc.invalidateQueries({ queryKey: ["approvals"] });
      setRejectTarget(null);
      setRejectNotes("");
    },
    onError: (err: any) => toast.error(err?.response?.data?.error || "Permission denied."),
  });

  const items: any[] = data?.items || [];
  const filtered = items.filter((item) => {
    if (typeFilter !== "all" && item.document_type !== typeFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const hay = `${item.reference || ""} ${item.title || ""} ${item.document_label || ""} ${item.submitted_by || ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return (
    <div className="p-4 sm:p-6 md:p-8 bg-[#f1f5f9] min-h-screen font-sans">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-blue-600 bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-100 inline-flex items-center gap-1.5">
              <ShieldCheck className="size-3.5" /> Governance &amp; Authorisations
            </span>
            <h1 className="text-2xl font-black text-slate-900 mt-2">Approval Centre</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Review and authorize pending quotations, LPOs, invoices, payment vouchers, facilitations, work plans, and leave requests.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => refetch()}
              className="h-9 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCcw className="size-3.5" /> Refresh
            </button>
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            {DOC_TABS.map((t) => {
              const count = t.id === "all" ? items.length : items.filter((i) => i.document_type === t.id).length;
              return (
                <button
                  key={t.id}
                  onClick={() => setTypeFilter(t.id)}
                  className={cn(
                    "px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors",
                    typeFilter === t.id ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  )}
                >
                  {t.label} ({count})
                </button>
              );
            })}
          </div>
          <div className="relative w-full lg:w-64">
            <Search className="size-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search reference, submitter..."
              className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 text-xs bg-slate-50"
            />
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-24 w-full rounded-2xl" />
            <Skeleton className="h-24 w-full rounded-2xl" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white border border-dashed border-slate-200 rounded-2xl p-12 text-center text-xs text-slate-400">
            No pending approvals in your queue right now.
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((item) => (
              <div
                key={`${item.document_type}-${item.id}`}
                className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-bold uppercase">
                      {item.document_label}
                    </span>
                    <span className="font-mono font-bold text-slate-500">{item.reference}</span>
                  </div>
                  <div className="font-black text-sm text-slate-900">{item.title}</div>
                  <div className="text-[11px] text-slate-500">
                    Submitted by <strong>{item.submitted_by || "Staff"}</strong>
                    {item.created_on ? ` · ${String(item.created_on).slice(0, 10)}` : ""}
                  </div>
                </div>

                <div className="flex items-center gap-3 flex-wrap justify-end">
                  {Number(item.amount || 0) > 0 && (
                    <div className="text-right mr-2">
                      <div className="text-[10px] font-bold uppercase text-slate-400">Amount</div>
                      <div className="text-sm font-black text-slate-900 tabular-nums">
                        KES {Number(item.amount).toLocaleString()}
                      </div>
                    </div>
                  )}
                  <Link
                    to={item.redirect_url as any}
                    className="h-8 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold inline-flex items-center gap-1"
                  >
                    Open <ArrowUpRight className="size-3.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setRejectTarget(item)}
                    className="h-8 px-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <XCircle className="size-3.5" /> Reject
                  </button>
                  <button
                    type="button"
                    disabled={actMutation.isPending}
                    onClick={() =>
                      actMutation.mutate({
                        document_type: item.document_type,
                        id: item.id,
                        action: "approve",
                      })
                    }
                    className="h-8 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <CheckCircle2 className="size-3.5" /> Approve
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {rejectTarget && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 text-xs">
              <h2 className="text-base font-black text-slate-900">
                Reject {rejectTarget.document_label} ({rejectTarget.reference})
              </h2>
              <textarea
                rows={3}
                value={rejectNotes}
                onChange={(e) => setRejectNotes(e.target.value)}
                placeholder="Reason for rejection..."
                className="w-full p-3 rounded-xl border border-slate-200"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRejectTarget(null)}
                  className="h-9 px-4 rounded-xl border border-slate-200 font-bold text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={actMutation.isPending}
                  onClick={() =>
                    actMutation.mutate({
                      document_type: rejectTarget.document_type,
                      id: rejectTarget.id,
                      action: "reject",
                      notes: rejectNotes,
                    })
                  }
                  className="h-9 px-4 rounded-xl bg-rose-600 text-white font-bold cursor-pointer"
                >
                  Confirm Reject
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
