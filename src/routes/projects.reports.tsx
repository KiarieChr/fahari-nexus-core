import React, { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { BarChart3, FileText, ArrowLeft } from "lucide-react";
import { useFieldReports, useProjects } from "@/lib/api-field-service";
import { PipelineReportModal } from "@/components/reports/PipelineReportModal";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/projects/reports")({
  head: () => ({ meta: [{ title: "Reports — Project Management" }] }),
  component: ProjectReportsPage,
});

function ProjectReportsPage() {
  const { data: reports = [], isLoading } = useFieldReports();
  const { data: projects = [] } = useProjects();
  const [showPortfolioModal, setShowPortfolioModal] = useState(false);

  const projectList: any[] = Array.isArray(projects) ? projects : (projects as any)?.results || [];

  return (
    <div className="p-4 sm:p-6 md:p-8 bg-[#f8fafc] min-h-screen font-sans">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Link to="/projects" className="text-xs font-bold text-slate-500 hover:text-slate-900 inline-flex items-center gap-1">
              <ArrowLeft className="size-3.5" /> PM Dashboard
            </Link>
            <h1 className="text-2xl font-black text-slate-900 mt-1 flex items-center gap-2">
              <BarChart3 className="size-6 text-blue-600" /> Project Reports &amp; Field Logs
            </h1>
          </div>
          <button
            type="button"
            onClick={() => setShowPortfolioModal(true)}
            className="h-9 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <FileText className="size-3.5" /> Export Portfolio PDF ({projectList.length})
          </button>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-3 text-xs">
          <h2 className="text-sm font-black text-slate-900">Submitted Field Task Reports ({(reports as any[]).length})</h2>
          {isLoading ? (
            <Skeleton className="h-24 w-full rounded-xl" />
          ) : (reports as any[]).length === 0 ? (
            <div className="py-10 text-center text-slate-400">No field reports submitted yet.</div>
          ) : (
            <div className="space-y-2.5">
              {(reports as any[]).map((r: any) => (
                <div key={r.id} className="p-3.5 rounded-xl border border-slate-200 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900">{r.task_title || `Task #${r.task}`}</span>
                    <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-bold uppercase">
                      {r.status}
                    </span>
                  </div>
                  <p className="text-slate-600">{r.work_summary}</p>
                  <div className="text-[11px] text-slate-400">
                    Technician: {r.technician_name || "Staff"} · {String(r.submitted_at || "").slice(0, 16)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {showPortfolioModal && (
          <PipelineReportModal
            open={showPortfolioModal}
            onClose={() => setShowPortfolioModal(false)}
            reportType="project_portfolio"
          />
        )}
      </div>
    </div>
  );
}
