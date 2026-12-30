import React, { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CalendarOff, CheckCircle2, XCircle } from "lucide-react";
import { useMyLeaves, useApproveLeave, useRejectLeave } from "@/lib/api-my-workspace";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/hr/leave")({
  head: () => ({ meta: [{ title: "Leave Administration — Fahari Nexus" }] }),
  component: HRLeaveAdminPage,
});

function HRLeaveAdminPage() {
  const { data: leaves = [], isLoading } = useMyLeaves(false);
  const approveLeave = useApproveLeave();
  const rejectLeave = useRejectLeave();
  const [filter, setFilter] = useState<"all" | "pending" | "approve" | "reject">("all");

  const filtered = (leaves as any[]).filter((lv) => {
    if (filter === "all") return true;
    if (filter === "pending") return !lv.status || lv.status === "";
    return lv.status === filter;
  });

  return (
    <div className="p-4 sm:p-6 md:p-8 bg-[#f1f5f9] min-h-screen font-sans">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-100 inline-flex items-center gap-1.5">
              <CalendarOff className="size-3.5" /> Human Resources
            </span>
            <h1 className="text-2xl font-black text-slate-900 mt-2">Leave &amp; Absence Administration</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Review, approve, or reject employee leave applications across the organization.
            </p>
          </div>
          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
            {(["all", "pending", "approve", "reject"] as const).map((st) => (
              <button
                key={st}
                onClick={() => setFilter(st)}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-bold capitalize cursor-pointer",
                  filter === st ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500"
                )}
              >
                {st === "approve" ? "Approved" : st === "reject" ? "Rejected" : st}
              </button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-20 w-full rounded-2xl" />
            <Skeleton className="h-20 w-full rounded-2xl" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white border border-dashed border-slate-200 rounded-2xl p-12 text-center text-xs text-slate-400">
            No leave applications match this filter.
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((lv: any) => (
              <div key={lv.id} className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-black text-sm text-slate-900">{lv.employee_name || "Employee"}</span>
                    <span className="font-bold text-indigo-700">{lv.subject}</span>
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold uppercase">
                      {lv.status_label}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {lv.date_from} → {lv.end_date} ({lv.days_requested || 1} day(s))
                  </div>
                  {lv.description && <p className="text-slate-600">{lv.description}</p>}
                </div>

                {(!lv.status || lv.status === "") && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        approveLeave.mutate(
                          { id: lv.id },
                          {
                            onSuccess: () => toast.success("Leave approved."),
                            onError: (e: any) => toast.error(e?.response?.data?.error || "Permission denied."),
                          }
                        )
                      }
                      className="h-8 px-3 rounded-lg bg-emerald-600 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCircle2 className="size-3.5" /> Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const reason = window.prompt("Rejection reason (optional):") ?? "";
                        rejectLeave.mutate(
                          { id: lv.id, comments: reason },
                          {
                            onSuccess: () => toast.success("Leave rejected."),
                            onError: (e: any) => toast.error(e?.response?.data?.error || "Permission denied."),
                          }
                        );
                      }}
                      className="h-8 px-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <XCircle className="size-3.5" /> Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
