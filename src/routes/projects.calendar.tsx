import React, { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, ArrowLeft } from "lucide-react";
import { useProjects, useServiceTasks } from "@/lib/api-field-service";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/projects/calendar")({
  head: () => ({ meta: [{ title: "Calendar — Project Management" }] }),
  component: ProjectCalendarPage,
});

function ProjectCalendarPage() {
  const { data: projects = [] } = useProjects();
  const { data: tasks = [] } = useServiceTasks();
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const projectList: any[] = Array.isArray(projects) ? projects : (projects as any)?.results || [];
  const taskList: any[] = Array.isArray(tasks) ? tasks : (tasks as any)?.results || [];

  const eventsByDate = useMemo(() => {
    const map: Record<string, { id: string; title: string; color: string; to?: string }[]> = {};
    const add = (d: string | null | undefined, item: { id: string; title: string; color: string; to?: string }) => {
      if (!d) return;
      const key = String(d).slice(0, 10);
      if (!map[key]) map[key] = [];
      map[key].push(item);
    };
    for (const p of projectList) {
      add(p.start_date, { id: `ps-${p.id}`, title: `Start: ${p.name}`, color: "bg-blue-50 text-blue-700 border-blue-200", to: p.slug || String(p.id) });
      add(p.end_date, { id: `pe-${p.id}`, title: `Due: ${p.name}`, color: "bg-rose-50 text-rose-700 border-rose-200", to: p.slug || String(p.id) });
      for (const m of p.milestones || []) {
        add(m.due_date, { id: `m-${m.id}`, title: `Milestone: ${m.title}`, color: "bg-indigo-50 text-indigo-700 border-indigo-200", to: p.slug || String(p.id) });
      }
    }
    for (const t of taskList) {
      add(t.start_date, { id: `t-${t.id}`, title: `Task: ${t.title}`, color: "bg-amber-50 text-amber-800 border-amber-200" });
    }
    return map;
  }, [projectList, taskList]);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = Array.from({ length: firstDay + daysInMonth }, (_, i) =>
    i < firstDay ? null : new Date(year, month, i - firstDay + 1)
  );

  return (
    <div className="p-4 sm:p-6 md:p-8 bg-[#f8fafc] min-h-screen font-sans">
      <div className="max-w-7xl mx-auto space-y-5">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Link to="/projects" className="text-xs font-bold text-slate-500 hover:text-slate-900 inline-flex items-center gap-1">
              <ArrowLeft className="size-3.5" /> PM Dashboard
            </Link>
            <h1 className="text-2xl font-black text-slate-900 mt-1 flex items-center gap-2">
              <CalendarIcon className="size-6 text-blue-600" /> Project &amp; Milestone Calendar
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCursor(new Date(year, month - 1, 1))}
              className="h-9 w-9 rounded-xl border border-slate-200 flex items-center justify-center hover:bg-slate-50 cursor-pointer"
            >
              <ChevronLeft className="size-4" />
            </button>
            <span className="text-sm font-black text-slate-900 min-w-[140px] text-center">
              {cursor.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
            </span>
            <button
              type="button"
              onClick={() => setCursor(new Date(year, month + 1, 1))}
              className="h-9 w-9 rounded-xl border border-slate-200 flex items-center justify-center hover:bg-slate-50 cursor-pointer"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl shadow-2xs overflow-hidden">
          <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50 text-center text-[10px] font-black uppercase text-slate-500 py-2.5">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 divide-x divide-y divide-slate-100">
            {cells.map((dateObj, idx) => {
              if (!dateObj) return <div key={`empty-${idx}`} className="min-h-[110px] bg-slate-50/40" />;
              const iso = dateObj.toISOString().slice(0, 10);
              const dayItems = eventsByDate[iso] || [];
              const isToday = iso === new Date().toISOString().slice(0, 10);
              return (
                <div key={iso} className="min-h-[110px] p-2 space-y-1">
                  <div className={cn("text-xs font-bold tabular-nums", isToday ? "text-blue-600 font-black" : "text-slate-700")}>
                    {dateObj.getDate()}
                  </div>
                  <div className="space-y-1">
                    {dayItems.slice(0, 3).map((ev) =>
                      ev.to ? (
                        <Link
                          key={ev.id}
                          to="/projects/$projectId"
                          params={{ projectId: ev.to }}
                          className={cn("block px-1.5 py-0.5 rounded border text-[10px] font-semibold truncate", ev.color)}
                        >
                          {ev.title}
                        </Link>
                      ) : (
                        <div key={ev.id} className={cn("px-1.5 py-0.5 rounded border text-[10px] font-semibold truncate", ev.color)}>
                          {ev.title}
                        </div>
                      )
                    )}
                    {dayItems.length > 3 && (
                      <div className="text-[10px] font-bold text-slate-400">+{dayItems.length - 3} more</div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
