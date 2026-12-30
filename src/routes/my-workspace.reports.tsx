import React from "react";
import { createFileRoute } from "@tanstack/react-router";
import { FileText } from "lucide-react";
import { useMyFieldReportsList, useMyWorkPlans } from "@/lib/api-my-workspace";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/my-workspace/reports")({
  head: () => ({ meta: [{ title: "My Reports — My Workspace" }] }),
  component: MyReportsPage,
});

function MyReportsPage() {
  const { data: reports = [], isLoading } = useMyFieldReportsList();
  const { data: workPlans = [] } = useMyWorkPlans();

  return (
    <div className="p-4 sm:p-6 md:p-8 bg-[#f1f5f9] min-h-screen font-sans">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-6 shadow-2xs">
          <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-100 inline-flex items-center gap-1.5">
            <FileText className="size-3.5" /> My Workspace
          </span>
          <h1 className="text-2xl font-black text-slate-900 mt-2">My Submitted Reports</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Track your field task completion reports and submitted project work plans.
          </p>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-3 text-xs">
          <h2 className="text-sm font-black text-slate-900">Task Field Reports ({(reports as any[]).length})</h2>
          {isLoading ? (
            <Skeleton className="h-24 w-full rounded-xl" />
          ) : (reports as any[]).length === 0 ? (
            <p className="text-slate-400 py-6 text-center">No task field reports submitted yet.</p>
          ) : (
            <div className="space-y-2.5">
              {(reports as any[]).map((r: any) => (
                <div key={r.id} className="p-3.5 rounded-xl border border-slate-200 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900">{r.task_title || `Task #${r.task}`}</span>
                    <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[10px] font-bold uppercase">
                      {r.status}
                    </span>
                  </div>
                  <p className="text-slate-600">{r.work_summary}</p>
                  {r.comments && <p className="text-[11px] text-amber-700">Notes/Challenges: {r.comments}</p>}
                  <div className="text-[10px] text-slate-400">{String(r.submitted_at || "").slice(0, 16)}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-3 text-xs">
          <h2 className="text-sm font-black text-slate-900">My Project Work Plans ({(workPlans as any[]).length})</h2>
          {(workPlans as any[]).length === 0 ? (
            <p className="text-slate-400 py-6 text-center">No work plans submitted yet.</p>
          ) : (
            <div className="space-y-2">
              {(workPlans as any[]).map((wp: any) => (
                <div key={wp.id} className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-slate-900">{wp.title}</div>
                    <div className="text-[11px] text-slate-500">
                      {wp.project_name} · {wp.start_date} → {wp.end_date}
                    </div>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold uppercase">
                    {wp.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
