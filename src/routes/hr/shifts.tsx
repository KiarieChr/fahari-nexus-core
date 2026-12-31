import React, { useState, useMemo, useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useShifts, useCreateShift } from "@/lib/api-hooks";
import { useProjects } from "@/lib/api-field-service";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  CalendarClock,
  Plus,
  Loader2,
  Copy,
  CheckSquare,
  Square,
  Link2,
  MapPin,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  X,
  ClipboardList,
} from "lucide-react";

export const Route = createFileRoute("/hr/shifts")({
  head: () => ({
    meta: [{ title: "Shifts, Duty Rota & Task Scheduling — Fahari Nexus" }],
  }),
  component: ShiftsManagementPage,
});

function getCurrentIsoWeek(): string {
  const now = new Date();
  const d = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

function shiftIsoWeek(isoWeekStr: string, delta: number): string {
  const [yStr, wStr] = isoWeekStr.split("-W");
  const y = Number(yStr);
  const w = Number(wStr);
  const simple = new Date(Date.UTC(y, 0, 4));
  const dayOfWeek = simple.getUTCDay() || 7;
  const mon = new Date(simple.getTime() + ((w - 1) * 7 - (dayOfWeek - 1)) * 86400000);
  mon.setUTCDate(mon.getUTCDate() + delta * 7);
  const d = new Date(Date.UTC(mon.getUTCFullYear(), mon.getUTCMonth(), mon.getUTCDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const newW = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(newW).padStart(2, "0")}`;
}

const WEEKDAYS = [
  { id: 0, label: "Mon" },
  { id: 1, label: "Tue" },
  { id: 2, label: "Wed" },
  { id: 3, label: "Thu" },
  { id: 4, label: "Fri" },
  { id: 5, label: "Sat" },
  { id: 6, label: "Sun" },
];

function ShiftsManagementPage() {
  const qc = useQueryClient();
  const { data: shifts = [], isLoading: loadingShifts } = useShifts();
  const createShift = useCreateShift();
  const { data: projects = [] } = useProjects();

  const [mode, setMode] = useState<"daily" | "weekly" | "monthly">("weekly");
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [selectedIsoWeek, setSelectedIsoWeek] = useState(() => getCurrentIsoWeek());
  const [selectedMonth, setSelectedMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [locationFilter, setLocationFilter] = useState("");
  const [enableTaskLinking, setEnableTaskLinking] = useState(true);

  // Sync default cadence from HRSettings once
  const { data: hrSettings } = useQuery({
    queryKey: ["hr-settings-current"],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/hr/settings/current/");
      return data;
    },
  });

  useEffect(() => {
    if (hrSettings?.default_rota_cadence && ["daily", "weekly", "monthly"].includes(hrSettings.default_rota_cadence)) {
      setMode(hrSettings.default_rota_cadence);
    }
    if (typeof hrSettings?.enable_shift_task_linking === "boolean") {
      setEnableTaskLinking(hrSettings.enable_shift_task_linking);
    }
  }, [hrSettings]);

  const { data: board, isLoading: loadingBoard } = useQuery({
    queryKey: ["hr-rota-board", mode, selectedDate, selectedIsoWeek, selectedMonth, locationFilter],
    queryFn: async () => {
      const params = new URLSearchParams({ mode });
      if (mode === "daily") params.set("date", selectedDate);
      if (mode === "weekly") params.set("iso_week", selectedIsoWeek);
      if (mode === "monthly") params.set("month", selectedMonth);
      if (locationFilter) params.set("location", locationFilter);
      const { data } = await api.get(`/api/v1/hr/shift-assignments/rota-board/?${params.toString()}`);
      return data;
    },
  });

  const shiftList: any[] = Array.isArray(shifts) ? shifts : (shifts as any)?.results || [];
  const projectList: any[] = Array.isArray(projects) ? projects : (projects as any)?.results || [];
  const dates: any[] = board?.dates || [];
  const employees: any[] = board?.employees || [];
  const assignments: any[] = board?.assignments || [];
  const availableTasks: any[] = board?.available_tasks || [];

  const assignmentByEmpDate = useMemo(() => {
    const map: Record<string, any> = {};
    assignments.forEach((a) => {
      map[`${a.employee}-${a.date}`] = a;
    });
    return map;
  }, [assignments]);

  const uniqueLocations = useMemo(() => {
    const s = new Set<string>();
    employees.forEach((e) => {
      if (e.work_location) s.add(e.work_location);
    });
    return Array.from(s);
  }, [employees]);

  // Modals
  const [isShiftModalOpen, setIsShiftModalOpen] = useState(false);
  const [shiftForm, setShiftForm] = useState({
    name: "",
    start_time: "08:00:00",
    end_time: "17:00:00",
    color_code: "#2563eb",
  });

  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [bulkForm, setBulkForm] = useState({
    shift: "",
    employee_ids: [] as number[],
    weekdays: [0, 1, 2, 3, 4] as number[],
    work_location: "",
    project: "",
    linked_tasks: [] as number[],
    notes: "",
  });

  // Cell Editor Modal (assign/edit shift + optional tasks for one employee & date)
  const [cellEditor, setCellEditor] = useState<{
    employee: any;
    date: string;
    existing: any | null;
  } | null>(null);
  const [cellShiftId, setCellShiftId] = useState("");
  const [cellLocation, setCellLocation] = useState("");
  const [cellProject, setCellProject] = useState("");
  const [cellNotes, setCellNotes] = useState("");
  const [cellTaskIds, setCellTaskIds] = useState<number[]>([]);

  const openCellEditor = (emp: any, dateStr: string, existing: any | null) => {
    setCellEditor({ employee: emp, date: dateStr, existing });
    setCellShiftId(existing?.shift ? String(existing.shift) : shiftList[0]?.id ? String(shiftList[0].id) : "");
    setCellLocation(existing?.work_location || emp.work_location || "");
    setCellProject(existing?.project ? String(existing.project) : "");
    setCellNotes(existing?.notes || "");
    setCellTaskIds(Array.isArray(existing?.linked_tasks) ? existing.linked_tasks : []);
  };

  const handleCreateShift = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createShift.mutateAsync(shiftForm);
      toast.success("Work shift created.");
      setIsShiftModalOpen(false);
      setShiftForm({ name: "", start_time: "08:00:00", end_time: "17:00:00", color_code: "#2563eb" });
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Failed to create shift.");
    }
  };

  const saveCellMutation = useMutation({
    mutationFn: async () => {
      if (!cellEditor || !cellShiftId) throw new Error("Select a shift.");
      const { data } = await api.post("/api/v1/hr/shift-assignments/bulk-assign/", {
        mode: "daily",
        dates: [cellEditor.date],
        employee_ids: [cellEditor.employee.id],
        shift: Number(cellShiftId),
        work_location: cellLocation.trim(),
        project: cellProject ? Number(cellProject) : null,
        linked_tasks: enableTaskLinking ? cellTaskIds : [],
        notes: cellNotes.trim(),
      });
      return data;
    },
    onSuccess: () => {
      toast.success("Shift & task assignment saved.");
      setCellEditor(null);
      qc.invalidateQueries({ queryKey: ["hr-rota-board"] });
    },
    onError: (err: any) => toast.error(err?.response?.data?.error || err?.message || "Failed to save."),
  });

  const bulkAssignMutation = useMutation({
    mutationFn: async () => {
      const payload: any = {
        mode,
        shift: Number(bulkForm.shift),
        employee_ids: bulkForm.employee_ids,
        weekdays: mode === "daily" ? undefined : bulkForm.weekdays,
        work_location: bulkForm.work_location.trim(),
        project: bulkForm.project ? Number(bulkForm.project) : null,
        linked_tasks: enableTaskLinking ? bulkForm.linked_tasks : [],
        notes: bulkForm.notes.trim(),
      };
      if (mode === "daily") payload.date = selectedDate;
      if (mode === "weekly") payload.iso_week = selectedIsoWeek;
      if (mode === "monthly") payload.month = selectedMonth;

      const { data } = await api.post("/api/v1/hr/shift-assignments/bulk-assign/", payload);
      return data;
    },
    onSuccess: (data) => {
      toast.success(`Assigned ${data.assigned_count} shift slot(s) across ${data.dates_count} day(s).`);
      setIsBulkModalOpen(false);
      qc.invalidateQueries({ queryKey: ["hr-rota-board"] });
    },
    onError: (err: any) => toast.error(err?.response?.data?.error || "Bulk assignment failed."),
  });

  const copyPrevWeekMutation = useMutation({
    mutationFn: async () => {
      const { data } = await api.post("/api/v1/hr/shift-assignments/copy-previous-week/", {
        iso_week: selectedIsoWeek,
        include_tasks: enableTaskLinking,
      });
      return data;
    },
    onSuccess: (data) => {
      toast.success(`Copied ${data.copied_count} assignment(s) into ${data.target_iso_week}.`);
      qc.invalidateQueries({ queryKey: ["hr-rota-board"] });
    },
    onError: () => toast.error("Failed to copy previous week."),
  });

  return (
    <div className="min-h-screen bg-[#f8fafc] p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-sm flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-200">
            <CalendarClock className="size-3" /> HR Shifts • Duty Rota &amp; Task Scheduling
          </span>
          <h1 className="text-2xl font-black text-slate-900 mt-2">Shifts, Duty Rotas &amp; Task Assignments</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Schedule shifts Daily, Weekly (ISO Week), or Monthly — and optionally link project/field tasks directly to each shift.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Optional Task Linking toggle */}
          <button
            type="button"
            onClick={() => setEnableTaskLinking((v) => !v)}
            className={cn(
              "inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition",
              enableTaskLinking
                ? "bg-indigo-50 text-indigo-700 border-indigo-200"
                : "bg-slate-50 text-slate-500 border-slate-200"
            )}
            title="Management option: toggle whether shifts include linked task assignments"
          >
            <Link2 className="size-3.5" />
            {enableTaskLinking ? "Task Linking: ON" : "Shift-Only Mode"}
          </button>

          <button
            type="button"
            onClick={() => setIsShiftModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <Plus className="size-3.5" /> New Shift
          </button>

          <button
            type="button"
            onClick={() => {
              setBulkForm((prev) => ({
                ...prev,
                shift: prev.shift || (shiftList[0]?.id ? String(shiftList[0].id) : ""),
              }));
              setIsBulkModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 shadow-sm"
          >
            <CalendarDays className="size-3.5" /> Bulk Assign ({mode === "weekly" ? "ISO Week" : mode})
          </button>
        </div>
      </div>

      {/* Controls Bar: Cadence Switcher + Period Picker + Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex bg-slate-100 p-1 rounded-xl">
            {(
              [
                { id: "daily", label: "Daily" },
                { id: "weekly", label: "Weekly (ISO)" },
                { id: "monthly", label: "Monthly" },
              ] as const
            ).map((c) => (
              <button
                key={c.id}
                onClick={() => setMode(c.id)}
                className={cn(
                  "px-3.5 py-1.5 rounded-lg text-xs font-bold transition",
                  mode === c.id ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"
                )}
              >
                {c.label}
              </button>
            ))}
          </div>

          {mode === "daily" && (
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold"
            />
          )}

          {mode === "weekly" && (
            <div className="inline-flex items-center gap-1.5">
              <button
                onClick={() => setSelectedIsoWeek((w) => shiftIsoWeek(w, -1))}
                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50"
                title="Previous ISO Week"
              >
                <ChevronLeft className="size-4" />
              </button>
              <input
                type="week"
                value={selectedIsoWeek}
                onChange={(e) => e.target.value && setSelectedIsoWeek(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold"
              />
              <button
                onClick={() => setSelectedIsoWeek((w) => shiftIsoWeek(w, 1))}
                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50"
                title="Next ISO Week"
              >
                <ChevronRight className="size-4" />
              </button>
              <button
                onClick={() => copyPrevWeekMutation.mutate()}
                disabled={copyPrevWeekMutation.isPending}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 ml-1"
              >
                <Copy className="size-3.5" /> Copy Prev Week
              </button>
            </div>
          )}

          {mode === "monthly" && (
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold"
            />
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
          >
            <option value="">All Sites / Places</option>
            {uniqueLocations.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>
          <span className="text-xs font-bold text-slate-500 px-2">
            Period: <span className="text-slate-900">{board?.period_label || "—"}</span>
          </span>
        </div>
      </div>

      {/* Defined Shifts Legend */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-bold uppercase text-slate-400 mr-1">Shifts:</span>
        {loadingShifts ? (
          <Loader2 className="size-3.5 animate-spin text-slate-400" />
        ) : shiftList.length === 0 ? (
          <span className="text-xs text-slate-400">No shifts defined yet — click "+ New Shift".</span>
        ) : (
          shiftList.map((s: any) => (
            <span
              key={s.id}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-slate-200 text-xs font-bold text-slate-700"
            >
              <span className="size-2.5 rounded-full" style={{ backgroundColor: s.color_code || "#2563eb" }} />
              {s.name} ({String(s.start_time || "").slice(0, 5)}–{String(s.end_time || "").slice(0, 5)})
            </span>
          ))
        )}
      </div>

      {/* ROTA BOARD */}
      {loadingBoard ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-16 text-center text-slate-400">
          <Loader2 className="size-6 animate-spin mx-auto mb-2" /> Loading rota board...
        </div>
      ) : mode === "daily" ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm divide-y divide-slate-100">
          {employees.length === 0 ? (
            <div className="p-12 text-center text-xs text-slate-400">No active employees found.</div>
          ) : (
            employees.map((emp: any) => {
              const a = assignmentByEmpDate[`${emp.id}-${selectedDate}`] || null;
              const leaveSubject = emp.leaves?.[selectedDate];
              return (
                <div
                  key={emp.id}
                  onClick={() => openCellEditor(emp, selectedDate, a)}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/80 cursor-pointer"
                >
                  <div>
                    <div className="font-bold text-sm text-slate-900">{emp.full_name}</div>
                    <div className="text-xs text-slate-500">
                      {emp.designation || "Staff"} {emp.work_location ? `• ${emp.work_location}` : ""}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {leaveSubject && (
                      <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[11px] font-bold">
                        On Leave: {leaveSubject}
                      </span>
                    )}
                    {a ? (
                      <>
                        <span
                          className="px-3 py-1 rounded-full text-xs font-bold text-white"
                          style={{ backgroundColor: a.shift_details?.color_code || "#2563eb" }}
                        >
                          {a.shift_details?.name} ({String(a.shift_details?.start_time || "").slice(0, 5)}–
                          {String(a.shift_details?.end_time || "").slice(0, 5)})
                        </span>
                        {a.work_location && (
                          <span className="inline-flex items-center gap-1 text-xs text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg">
                            <MapPin className="size-3" /> {a.work_location}
                          </span>
                        )}
                        {enableTaskLinking && a.linked_task_details?.length > 0 && (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-lg">
                            <ClipboardList className="size-3" /> {a.linked_task_details.length} Task(s)
                          </span>
                        )}
                      </>
                    ) : (
                      <span className="text-xs text-slate-400 italic">Click to assign shift</span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : (
        /* WEEKLY (ISO) & MONTHLY MATRIX */
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold uppercase text-slate-500">
                <th className="py-3 px-4 sticky left-0 bg-slate-50 z-10 min-w-[180px] border-r border-slate-200">
                  Employee
                </th>
                {dates.map((d: any) => (
                  <th key={d.date} className="py-2.5 px-2 text-center min-w-[96px] border-r border-slate-100">
                    <div>{d.day_name}</div>
                    <div className="text-slate-900 font-black">
                      {mode === "monthly" ? d.day_num : d.date.slice(5)}
                    </div>
                    {mode === "monthly" && d.day_name === "Mon" && (
                      <div className="text-[9px] text-blue-600">{d.iso_week_label}</div>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {employees.map((emp: any) => (
                <tr key={emp.id} className="hover:bg-slate-50/50">
                  <td className="py-2.5 px-4 sticky left-0 bg-white z-10 border-r border-slate-200">
                    <div className="font-bold text-slate-900">{emp.full_name}</div>
                    <div className="text-[11px] text-slate-400">
                      {emp.designation || emp.employment_type}
                      {emp.work_location ? ` • ${emp.work_location}` : ""}
                    </div>
                  </td>
                  {dates.map((d: any) => {
                    const a = assignmentByEmpDate[`${emp.id}-${d.date}`] || null;
                    const leaveSubject = emp.leaves?.[d.date];
                    return (
                      <td
                        key={d.date}
                        onClick={() => openCellEditor(emp, d.date, a)}
                        className="p-1.5 text-center border-r border-slate-100 cursor-pointer hover:bg-blue-50/50 align-top"
                      >
                        {leaveSubject ? (
                          <div className="px-1.5 py-1 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold">
                            Leave
                          </div>
                        ) : a ? (
                          <div className="space-y-1">
                            <div
                              className="px-1.5 py-1 rounded-lg text-white text-[10px] font-bold truncate"
                              style={{ backgroundColor: a.shift_details?.color_code || "#2563eb" }}
                              title={`${a.shift_details?.name}${a.work_location ? ` @ ${a.work_location}` : ""}`}
                            >
                              {a.shift_details?.name}
                            </div>
                            {enableTaskLinking && a.linked_task_details?.length > 0 && (
                              <div className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[10px] font-bold">
                                {a.linked_task_details.length} task(s)
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="py-2 text-slate-300 text-[10px]">+</div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* CELL EDITOR MODAL (Single Day Shift + Optional Task Linking) */}
      {cellEditor && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-slate-900">{cellEditor.employee.full_name}</h3>
                <p className="text-xs text-slate-500">Duty &amp; Tasks for {cellEditor.date}</p>
              </div>
              <button onClick={() => setCellEditor(null)} className="text-slate-400 hover:text-slate-700">
                <X className="size-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-bold uppercase text-slate-500">Shift *</label>
                <select
                  value={cellShiftId}
                  onChange={(e) => setCellShiftId(e.target.value)}
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                >
                  <option value="">Select shift...</option>
                  {shiftList.map((s: any) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({String(s.start_time || "").slice(0, 5)}–{String(s.end_time || "").slice(0, 5)})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase text-slate-500">Place / Site</label>
                <input
                  type="text"
                  value={cellLocation}
                  onChange={(e) => setCellLocation(e.target.value)}
                  placeholder="e.g. Nakuru Site A"
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[11px] font-bold uppercase text-slate-500">Project (Optional)</label>
                <select
                  value={cellProject}
                  onChange={(e) => setCellProject(e.target.value)}
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-xs"
                >
                  <option value="">None / General Operations</option>
                  {projectList.map((p: any) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
            </div>

            {enableTaskLinking && (
              <div>
                <label className="text-[11px] font-bold uppercase text-slate-500">
                  Link Tasks (Optional — Management Choice)
                </label>
                <div className="mt-1 max-h-40 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
                  {availableTasks.length === 0 ? (
                    <div className="p-3 text-xs text-slate-400">No active tasks available.</div>
                  ) : (
                    availableTasks.map((t: any) => {
                      const checked = cellTaskIds.includes(t.id);
                      return (
                        <button
                          type="button"
                          key={t.id}
                          onClick={() =>
                            setCellTaskIds((prev) =>
                              prev.includes(t.id) ? prev.filter((x) => x !== t.id) : [...prev, t.id]
                            )
                          }
                          className="w-full px-3 py-2 flex items-center gap-2.5 text-left text-xs hover:bg-slate-50"
                        >
                          {checked ? (
                            <CheckSquare className="size-4 text-indigo-600 shrink-0" />
                          ) : (
                            <Square className="size-4 text-slate-300 shrink-0" />
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="font-bold text-slate-800 truncate">{t.title}</div>
                            <div className="text-[10px] text-slate-400">
                              {t.project_name || "General"} {t.iso_week_label ? `• ${t.iso_week_label}` : ""}
                            </div>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            <div>
              <label className="text-[11px] font-bold uppercase text-slate-500">Notes</label>
              <input
                type="text"
                value={cellNotes}
                onChange={(e) => setCellNotes(e.target.value)}
                placeholder="Optional handover or duty instructions"
                className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setCellEditor(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600"
              >
                Cancel
              </button>
              <button
                onClick={() => saveCellMutation.mutate()}
                disabled={saveCellMutation.isPending}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800"
              >
                {saveCellMutation.isPending && <Loader2 className="size-3.5 animate-spin" />}
                Save Assignment
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BULK ASSIGN MODAL (Daily / ISO Weekly / Monthly) */}
      {isBulkModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-xl w-full p-6 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-slate-900">
                  Bulk Assign Shifts ({mode === "weekly" ? `ISO Week ${selectedIsoWeek}` : mode === "monthly" ? selectedMonth : selectedDate})
                </h3>
                <p className="text-xs text-slate-500">
                  Assign multiple employees to a shift across the selected period, with optional task linking.
                </p>
              </div>
              <button onClick={() => setIsBulkModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="size-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-bold uppercase text-slate-500">Shift *</label>
                <select
                  value={bulkForm.shift}
                  onChange={(e) => setBulkForm({ ...bulkForm, shift: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                >
                  <option value="">Select shift...</option>
                  {shiftList.map((s: any) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase text-slate-500">Place / Site</label>
                <input
                  type="text"
                  value={bulkForm.work_location}
                  onChange={(e) => setBulkForm({ ...bulkForm, work_location: e.target.value })}
                  placeholder="Optional site/station"
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
            </div>

            {mode !== "daily" && (
              <div>
                <label className="text-[11px] font-bold uppercase text-slate-500">Days of Week</label>
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {WEEKDAYS.map((wd) => {
                    const active = bulkForm.weekdays.includes(wd.id);
                    return (
                      <button
                        type="button"
                        key={wd.id}
                        onClick={() =>
                          setBulkForm((prev) => ({
                            ...prev,
                            weekdays: active ? prev.weekdays.filter((x) => x !== wd.id) : [...prev.weekdays, wd.id],
                          }))
                        }
                        className={cn(
                          "px-2.5 py-1 rounded-lg text-xs font-bold border",
                          active ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-600 border-slate-200"
                        )}
                      >
                        {wd.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-bold uppercase text-slate-500">Employees *</label>
                <button
                  type="button"
                  onClick={() =>
                    setBulkForm((prev) => ({
                      ...prev,
                      employee_ids:
                        prev.employee_ids.length === employees.length ? [] : employees.map((e) => e.id),
                    }))
                  }
                  className="text-[11px] font-bold text-blue-600 hover:underline"
                >
                  {bulkForm.employee_ids.length === employees.length ? "Clear All" : "Select All"}
                </button>
              </div>
              <div className="mt-1 max-h-36 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
                {employees.map((e: any) => {
                  const checked = bulkForm.employee_ids.includes(e.id);
                  return (
                    <button
                      type="button"
                      key={e.id}
                      onClick={() =>
                        setBulkForm((prev) => ({
                          ...prev,
                          employee_ids: checked
                            ? prev.employee_ids.filter((x) => x !== e.id)
                            : [...prev.employee_ids, e.id],
                        }))
                      }
                      className="w-full px-3 py-2 flex items-center gap-2 text-left text-xs hover:bg-slate-50"
                    >
                      {checked ? <CheckSquare className="size-4 text-blue-600" /> : <Square className="size-4 text-slate-300" />}
                      <span className="font-bold text-slate-800">{e.full_name}</span>
                      <span className="text-slate-400 ml-auto">{e.work_location || e.designation}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {enableTaskLinking && (
              <div>
                <label className="text-[11px] font-bold uppercase text-slate-500">
                  Optional Linked Tasks ({bulkForm.linked_tasks.length} selected)
                </label>
                <div className="mt-1 max-h-32 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
                  {availableTasks.map((t: any) => {
                    const checked = bulkForm.linked_tasks.includes(t.id);
                    return (
                      <button
                        type="button"
                        key={t.id}
                        onClick={() =>
                          setBulkForm((prev) => ({
                            ...prev,
                            linked_tasks: checked
                              ? prev.linked_tasks.filter((x) => x !== t.id)
                              : [...prev.linked_tasks, t.id],
                          }))
                        }
                        className="w-full px-3 py-1.5 flex items-center gap-2 text-left text-xs hover:bg-slate-50"
                      >
                        {checked ? <CheckSquare className="size-3.5 text-indigo-600" /> : <Square className="size-3.5 text-slate-300" />}
                        <span className="font-semibold text-slate-800 truncate">{t.title}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setIsBulkModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600"
              >
                Cancel
              </button>
              <button
                onClick={() => bulkAssignMutation.mutate()}
                disabled={bulkAssignMutation.isPending}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800"
              >
                {bulkAssignMutation.isPending && <Loader2 className="size-3.5 animate-spin" />}
                Apply Bulk Rota
              </button>
            </div>
          </div>
        </div>
      )}

      {/* NEW SHIFT MODAL */}
      {isShiftModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateShift}
            className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-slate-900">Define Work Shift</h3>
              <button type="button" onClick={() => setIsShiftModalOpen(false)} className="text-slate-400">
                <X className="size-5" />
              </button>
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase text-slate-500">Shift Name *</label>
              <input
                required
                value={shiftForm.name}
                onChange={(e) => setShiftForm({ ...shiftForm, name: e.target.value })}
                placeholder="e.g. Morning Shift"
                className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-bold uppercase text-slate-500">Start Time *</label>
                <input
                  type="time"
                  required
                  value={shiftForm.start_time}
                  onChange={(e) => setShiftForm({ ...shiftForm, start_time: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase text-slate-500">End Time *</label>
                <input
                  type="time"
                  required
                  value={shiftForm.end_time}
                  onChange={(e) => setShiftForm({ ...shiftForm, end_time: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase text-slate-500">Badge Color</label>
              <input
                type="color"
                value={shiftForm.color_code}
                onChange={(e) => setShiftForm({ ...shiftForm, color_code: e.target.value })}
                className="mt-1 h-9 w-20 rounded-lg border border-slate-200 cursor-pointer"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsShiftModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createShift.isPending}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800"
              >
                Create Shift
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
