import React, { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { FolderKanban, Building2, UserCheck, Calendar, ScanText, ListChecks, Search } from "lucide-react";
import { useMyProjectsList, useMyWorkPlans } from "@/lib/api-my-workspace";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/my-workspace/projects")({
  head: () => ({ meta: [{ title: "My Projects — My Workspace" }] }),
  component: MyProjectsPage,
});

function MyProjectsPage() {
  const { data: projects = [], isLoading } = useMyProjectsList();
  const { data: workPlans = [] } = useMyWorkPlans();
  const [search, setSearch] = useState("");

  const filtered = (projects as any[]).filter((p) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return `${p.name || ""} ${p.slug || ""} ${p.client_name || ""} ${p.team_lead_name || ""}`.toLowerCase().includes(q);
  });

  return (
    <div className="p-4 sm:p-6 md:p-8 bg-[#f1f5f9] min-h-screen font-sans">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-sky-700 bg-sky-50 px-2.5 py-1 rounded-lg border border-sky-200 inline-flex items-center gap-1.5">
              <FolderKanban className="size-3.5" /> My Workspace
            </span>
            <h1 className="text-2xl font-black text-slate-900 mt-2">My Assigned Projects</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Projects you are assigned to, including milestones, work plans, and field updates.
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="size-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search my projects..."
              className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 text-xs bg-slate-50"
            />
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Skeleton className="h-44 w-full rounded-2xl" />
            <Skeleton className="h-44 w-full rounded-2xl" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white border border-dashed border-slate-200 rounded-2xl p-12 text-center text-xs text-slate-400">
            No projects are currently assigned to you.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filtered.map((p: any) => {
              const prog = p.milestone_progress || { completed: 0, total: 0, percent: 0 };
              const projPlans = (workPlans as any[]).filter((w) => w.project === p.id);
              return (
                <div key={p.id} className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-4 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-mono font-bold text-slate-400 uppercase">
                        {p.slug || `PRJ-${p.id}`}
                      </span>
                      <h2 className="text-base font-black text-slate-900 mt-0.5">{p.name}</h2>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-bold uppercase">
                      {String(p.status || "").replace("_", " ")}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500">
                    {p.client_name && (
                      <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                        <Building2 className="size-3.5 text-slate-400" /> {p.client_name}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <UserCheck className="size-3.5 text-slate-400" /> PM: {p.team_lead_name || "Unassigned"}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="size-3.5 text-slate-400" /> {p.start_date || "TBD"} → {p.end_date || "TBD"}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-[11px] font-semibold text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <ListChecks className="size-3.5 text-indigo-600" /> Milestones ({prog.completed}/{prog.total})
                      </span>
                      <span>{prog.percent}%</span>
                    </div>
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div className={cn("h-full bg-indigo-600 rounded-full")} style={{ width: `${prog.percent}%` }} />
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-[11px] text-slate-500">
                      {(p.tasks || []).length} task(s) · {projPlans.length} work plan(s)
                    </span>
                    <div className="flex items-center gap-2">
                      <Link
                        to="/projects/$projectId/updates"
                        params={{ projectId: p.slug || String(p.id) }}
                        className="h-8 px-3 rounded-xl border border-teal-200 bg-teal-50 text-teal-800 font-bold inline-flex items-center gap-1"
                      >
                        <ScanText className="size-3" /> Post Update
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
