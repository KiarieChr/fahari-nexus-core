import React, { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Clock, LogIn, LogOut, MapPin, Loader2, CheckCircle2 } from "lucide-react";
import {
  useMyAttendanceStatus,
  useAttendanceLogs,
  useClockIn,
  useClockOut,
} from "@/lib/api-field-service";
import { toast } from "sonner";

export const Route = createFileRoute("/hr/attendance")({
  head: () => ({ meta: [{ title: "Clock-In & Attendance — Fahari Nexus" }] }),
  component: AttendancePage,
});

function AttendancePage() {
  const { data: myStatus, isLoading: loadingStatus } = useMyAttendanceStatus();
  const { data: logs = [], isLoading: loadingLogs } = useAttendanceLogs();
  const clockIn = useClockIn();
  const clockOut = useClockOut();

  const [locationNote, setLocationNote] = useState("Office / Field Dispatch");

  return (
    <div className="min-h-screen bg-[#f1f5f9] p-4 sm:p-6 lg:p-8 font-sans text-slate-800">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-6 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="size-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center shrink-0">
              <Clock className="size-6 text-emerald-400" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900">HR Clock-In &amp; Clock-Out</h1>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Track daily staff and field technician check-ins, site notes, and departure times.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="relative">
              <MapPin className="size-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={locationNote}
                onChange={(e) => setLocationNote(e.target.value)}
                placeholder="Location / Site note..."
                className="h-10 pl-8 pr-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold"
              />
            </div>
            {loadingStatus ? (
              <Loader2 className="size-5 animate-spin text-indigo-600" />
            ) : myStatus?.is_clocked_in ? (
              <button
                type="button"
                disabled={clockOut.isPending}
                onClick={async () => {
                  await clockOut.mutateAsync(locationNote);
                  toast.success("Clocked out successfully");
                }}
                className="h-10 px-5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <LogOut className="size-4" /> Clock Out
              </button>
            ) : (
              <button
                type="button"
                disabled={clockIn.isPending}
                onClick={async () => {
                  await clockIn.mutateAsync(locationNote);
                  toast.success("Clocked in successfully");
                }}
                className="h-10 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <LogIn className="size-4" /> Clock In
              </button>
            )}
          </div>
        </div>

        {myStatus && (
          <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex flex-wrap items-center justify-between gap-4 text-xs">
            <div className="flex items-center gap-2 font-bold text-slate-900">
              <CheckCircle2 className={myStatus.is_clocked_in ? "size-4 text-emerald-600" : "size-4 text-slate-400"} />
              <span>{myStatus.employee_name}</span>
              <span className="text-slate-400">({myStatus.date})</span>
            </div>
            <div className="flex items-center gap-4 font-mono">
              <span>In: <strong>{myStatus.clock_in_time ? myStatus.clock_in_time.slice(0, 8) : "—"}</strong></span>
              <span>Out: <strong>{myStatus.clock_out_time ? myStatus.clock_out_time.slice(0, 8) : "—"}</strong></span>
            </div>
          </div>
        )}

        <div className="bg-white border border-slate-200/90 rounded-2xl shadow-2xs overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase text-slate-400">
              <tr>
                <th className="py-3 px-4">Employee</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Clock In</th>
                <th className="py-3 px-4">Clock Out</th>
                <th className="py-3 px-4">Location / Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loadingLogs ? (
                <tr><td colSpan={5} className="py-10 text-center"><Loader2 className="size-5 animate-spin mx-auto text-indigo-600" /></td></tr>
              ) : logs.length === 0 ? (
                <tr><td colSpan={5} className="py-10 text-center text-slate-400">No attendance logs recorded yet.</td></tr>
              ) : (
                logs.map((l: any) => (
                  <tr key={l.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-bold text-slate-900">{l.employee_name}</td>
                    <td className="py-3 px-4 font-mono">{l.enterance_date}</td>
                    <td className="py-3 px-4 font-mono text-emerald-700 font-bold">{l.enterance_time ? String(l.enterance_time).slice(0, 8) : "—"}</td>
                    <td className="py-3 px-4 font-mono text-rose-700 font-bold">{l.deperature_time ? String(l.deperature_time).slice(0, 8) : "Active"}</td>
                    <td className="py-3 px-4 text-slate-500">{l.comments || "—"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
