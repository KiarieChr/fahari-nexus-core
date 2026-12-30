import React, { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CalendarOff, Plus, XCircle } from "lucide-react";
import {
  useMyLeaves,
  useMyLeaveSummary,
  useApplyLeave,
  useCancelLeave,
} from "@/lib/api-my-workspace";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/my-workspace/leave")({
  head: () => ({ meta: [{ title: "Leave Management — My Workspace" }] }),
  component: MyLeavePage,
});

function MyLeavePage() {
  const { data: leaves = [], isLoading } = useMyLeaves(true);
  const { data: summary } = useMyLeaveSummary();
  const applyLeave = useApplyLeave();
  const cancelLeave = useCancelLeave();

  const [showApply, setShowApply] = useState(false);
  const [form, setForm] = useState({
    subject: "Annual Leave",
    date_from: new Date().toISOString().slice(0, 10),
    end_date: new Date().toISOString().slice(0, 10),
    description: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.subject.trim() || !form.date_from || !form.end_date) return;
    try {
      await applyLeave.mutateAsync(form);
      toast.success("Leave application submitted.");
      setShowApply(false);
      setForm({
        subject: "Annual Leave",
        date_from: new Date().toISOString().slice(0, 10),
        end_date: new Date().toISOString().slice(0, 10),
        description: "",
      });
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Failed to submit leave application.");
    }
  };

  return (
    <div className="p-4 sm:p-6 md:p-8 bg-[#f1f5f9] min-h-screen font-sans">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-amber-700 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200 inline-flex items-center gap-1.5">
              <CalendarOff className="size-3.5" /> My Workspace
            </span>
            <h1 className="text-2xl font-black text-slate-900 mt-2">Leave Management</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Check your leave balance, apply for time off, and track approval decisions.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowApply(true)}
            className="h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            <Plus className="size-4" /> Apply for Leave
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
            <p className="text-[10px] font-bold uppercase text-slate-400">Annual Entitlement</p>
            <p className="text-2xl font-black text-slate-900 mt-1 tabular-nums">{summary?.annual_entitlement ?? 21}d</p>
          </div>
          <div className="bg-white border border-emerald-200/80 rounded-2xl p-4 shadow-2xs">
            <p className="text-[10px] font-bold uppercase text-emerald-600">Available Balance</p>
            <p className="text-2xl font-black text-emerald-700 mt-1 tabular-nums">{summary?.remaining_days ?? 21}d</p>
          </div>
          <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
            <p className="text-[10px] font-bold uppercase text-slate-400">Days Used</p>
            <p className="text-2xl font-black text-slate-900 mt-1 tabular-nums">{summary?.used_days ?? 0}d</p>
          </div>
          <div className="bg-white border border-amber-200/80 rounded-2xl p-4 shadow-2xs">
            <p className="text-[10px] font-bold uppercase text-amber-600">Pending Applications</p>
            <p className="text-2xl font-black text-amber-700 mt-1 tabular-nums">{summary?.pending_count ?? 0}</p>
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-20 w-full rounded-2xl" />
            <Skeleton className="h-20 w-full rounded-2xl" />
          </div>
        ) : (leaves as any[]).length === 0 ? (
          <div className="bg-white border border-dashed border-slate-200 rounded-2xl p-12 text-center text-xs text-slate-400">
            No leave applications submitted yet.
          </div>
        ) : (
          <div className="space-y-3">
            {(leaves as any[]).map((lv: any) => (
              <div key={lv.id} className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-black text-sm text-slate-900">{lv.subject || "Leave Request"}</span>
                    <span className={cn(
                      "px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border",
                      lv.status === "approve"
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : lv.status === "reject"
                        ? "bg-rose-50 text-rose-700 border-rose-200"
                        : lv.status === "cancelled"
                        ? "bg-slate-100 text-slate-500 border-slate-200"
                        : "bg-amber-50 text-amber-700 border-amber-200"
                    )}>
                      {lv.status_label}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {lv.date_from} → {lv.end_date} ({lv.days_requested || 1} day(s))
                  </div>
                  {lv.description && <p className="text-slate-600">{lv.description}</p>}
                  {lv.comments && (
                    <p className="text-[11px] text-slate-500 italic">HR Note: {lv.comments}</p>
                  )}
                </div>

                {(!lv.status || lv.status === "") && (
                  <button
                    type="button"
                    onClick={() =>
                      cancelLeave.mutate(lv.id, {
                        onSuccess: () => toast.success("Leave application cancelled."),
                      })
                    }
                    className="h-8 px-3 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <XCircle className="size-3.5" /> Cancel
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {showApply && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 text-xs">
              <h2 className="text-base font-black text-slate-900">Apply for Leave</h2>
              <form onSubmit={handleSubmit} className="space-y-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Leave Type</label>
                  <select
                    value={form.subject}
                    onChange={(e) => setForm({ ...form, subject: e.target.value })}
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="Annual Leave">Annual Leave</option>
                    <option value="Sick Leave">Sick Leave</option>
                    <option value="Compassionate Leave">Compassionate Leave</option>
                    <option value="Study / Official Leave">Study / Official Leave</option>
                    <option value="Unpaid Leave">Unpaid Leave</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Start Date *</label>
                    <input
                      type="date"
                      required
                      value={form.date_from}
                      onChange={(e) => setForm({ ...form, date_from: e.target.value })}
                      className="w-full h-9 px-3 rounded-xl border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">End Date *</label>
                    <input
                      type="date"
                      required
                      value={form.end_date}
                      onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                      className="w-full h-9 px-3 rounded-xl border border-slate-200"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Reason / Handover Notes</label>
                  <textarea
                    rows={3}
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="Reason for leave and handover colleague..."
                    className="w-full p-3 rounded-xl border border-slate-200"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowApply(false)}
                    className="h-9 px-4 rounded-xl border border-slate-200 font-bold text-slate-600 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={applyLeave.isPending}
                    className="h-9 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer"
                  >
                    {applyLeave.isPending ? "Submitting..." : "Submit Application"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
