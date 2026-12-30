import React, { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Clock, CheckCircle2, LogIn, LogOut } from "lucide-react";
import { useMyAttendanceStatus, useClockIn, useClockOut } from "@/lib/api-field-service";
import { useMyAttendanceLogs } from "@/lib/api-my-workspace";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";

export const Route = createFileRoute("/my-workspace/attendance")({
  head: () => ({ meta: [{ title: "My Attendance — My Workspace" }] }),
  component: MyAttendancePage,
});

function MyAttendancePage() {
  const { data: status, isLoading: loadingStatus } = useMyAttendanceStatus();
  const { data: logs = [], isLoading: loadingLogs } = useMyAttendanceLogs();
  const clockIn = useClockIn();
  const clockOut = useClockOut();
  const [note, setNote] = useState("");

  const handleClockIn = async () => {
    try {
      await clockIn.mutateAsync(note || "Checked in from My Workspace");
      toast.success("Clocked in successfully.");
      setNote("");
    } catch {
      toast.error("Failed to clock in.");
    }
  };

  const handleClockOut = async () => {
    try {
      await clockOut.mutateAsync(note || "Checked out from My Workspace");
      toast.success("Clocked out successfully.");
      setNote("");
    } catch {
      toast.error("Failed to clock out.");
    }
  };

  return (
    <div className="p-4 sm:p-6 md:p-8 bg-[#f1f5f9] min-h-screen font-sans">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-6 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-100 inline-flex items-center gap-1.5">
              <Clock className="size-3.5" /> My Workspace
            </span>
            <h1 className="text-2xl font-black text-slate-900 mt-2">Attendance</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Record your daily clock-in and clock-out and review your attendance history.
            </p>
          </div>
          {loadingStatus ? (
            <Skeleton className="h-10 w-44 rounded-xl" />
          ) : (
            <div className="flex items-center gap-2 flex-wrap">
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Optional site / shift note..."
                className="h-10 px-3 rounded-xl border border-slate-200 text-xs w-52"
              />
              {status?.is_clocked_in ? (
                <button
                  type="button"
                  onClick={handleClockOut}
                  disabled={clockOut.isPending}
                  className="h-10 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
                >
                  <LogOut className="size-4" /> Clock Out (In @ {status.clock_in_time})
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleClockIn}
                  disabled={clockIn.isPending}
                  className="h-10 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
                >
                  <LogIn className="size-4" /> Clock In Now
                </button>
              )}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl shadow-2xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <CheckCircle2 className="size-4 text-emerald-600" /> Attendance History
            </h2>
            <span className="text-xs font-bold text-slate-500">{(logs as any[]).length} record(s)</span>
          </div>
          {loadingLogs ? (
            <div className="p-6 space-y-2">
              <Skeleton className="h-10 w-full rounded-xl" />
              <Skeleton className="h-10 w-full rounded-xl" />
            </div>
          ) : (logs as any[]).length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-400">No attendance logs recorded yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase text-slate-400">
                  <tr>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Clock In</th>
                    <th className="py-3 px-4">Clock Out</th>
                    <th className="py-3 px-4">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(logs as any[]).map((log: any) => (
                    <tr key={log.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-bold text-slate-900">{log.enterance_date}</td>
                      <td className="py-3 px-4 font-mono text-emerald-700">{log.enterance_time || "—"}</td>
                      <td className="py-3 px-4 font-mono text-rose-600">{log.deperature_time || "Active"}</td>
                      <td className="py-3 px-4 text-slate-500">{log.comments || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
