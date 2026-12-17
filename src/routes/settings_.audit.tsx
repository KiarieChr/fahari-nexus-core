import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  ShieldAlert,
  Search,
  Filter,
  History,
  User as UserIcon,
  Activity,
  Database,
  ChevronLeft,
  ChevronRight,
  Clock,
} from "lucide-react";
import { useAuditTrail } from "@/lib/api-hooks";
import { cn } from "@/lib/utils";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { format } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/settings_/audit")({
  component: AuditTrailPage,
});

function AuditTrailPage() {
  const [page, setPage] = useState(1);
  const [pageSize] = useState(25);
  const [actionFilter, setActionFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const { data, isLoading } = useAuditTrail({
    page,
    page_size: pageSize,
    action: actionFilter || undefined,
    model_name: searchQuery || undefined,
  });

  const logs = data?.results || [];
  const totalCount = data?.count || 0;
  const totalPages = Math.ceil(totalCount / pageSize);

  const getActionColor = (action: string) => {
    const a = (action || "").toUpperCase();
    if (a.includes("CREATE") || a.includes("ACTIVATE")) return "text-emerald-700 bg-emerald-50 border-emerald-200";
    if (a.includes("UPDATE") || a.includes("RESET")) return "text-blue-700 bg-blue-50 border-blue-200";
    if (a.includes("DELETE") || a.includes("DEACTIVATE") || a.includes("VOID")) return "text-rose-700 bg-rose-50 border-rose-200";
    if (a.includes("LOGIN") || a.includes("LOGOUT"))
      return "text-amber-700 bg-amber-50 border-amber-200";
    return "text-slate-700 bg-slate-100 border-slate-200";
  };

  return (
    <div className="min-h-screen bg-[#f1f5f9] p-4 sm:p-6 md:p-8 font-sans animate-in fade-in duration-300">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Executive Header */}
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="size-12 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shrink-0">
              <ShieldAlert className="size-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100">
                  Security · Compliance
                </span>
                <span className="text-xs text-slate-400 font-semibold">• Immutable Activity Log</span>
              </div>
              <h1 className="text-2xl font-black text-slate-900 tracking-tight mt-0.5">
                Audit Trails
              </h1>
              <p className="text-xs text-slate-500 font-medium">
                System security events, record mutations, and user session logs.
              </p>
            </div>
          </div>
        </div>

        {/* 4 KPI Cards */}
        <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
          {[
            {
              label: "Total Logs",
              value: totalCount.toLocaleString(),
              icon: History,
              style: "bg-indigo-50 text-indigo-600 border-indigo-100",
            },
            {
              label: "Page Entries",
              value: logs.length.toString(),
              icon: Activity,
              style: "bg-emerald-50 text-emerald-600 border-emerald-100",
            },
            {
              label: "System Events",
              value: logs.filter((l: any) => l.action?.toUpperCase().includes("UPDATE")).length.toString(),
              icon: Database,
              style: "bg-blue-50 text-blue-600 border-blue-100",
            },
            {
              label: "Active Actors",
              value: new Set(logs.map((l: any) => l.user).filter(Boolean)).size.toString(),
              icon: UserIcon,
              style: "bg-amber-50 text-amber-600 border-amber-100",
            },
          ].map((stat, i) => (
            <div
              key={i}
              className="rounded-2xl sm:rounded-3xl border border-slate-200/90 bg-white p-5 shadow-2xs flex items-center gap-4"
            >
              <div
                className={cn(
                  "size-11 rounded-2xl flex items-center justify-center border shrink-0",
                  stat.style
                )}
              >
                <stat.icon className="size-5" />
              </div>
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                  {stat.label}
                </p>
                <h3 className="text-2xl font-black text-slate-900 tabular-nums">{stat.value}</h3>
              </div>
            </div>
          ))}
        </div>

        {/* Main Table Card */}
        <div className="rounded-2xl sm:rounded-3xl border border-slate-200/90 bg-white overflow-hidden shadow-2xs flex flex-col">
          {/* Toolbar */}
          <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 bg-slate-50/50">
            <div className="flex items-center gap-3 flex-1 min-w-[260px] max-w-2xl">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                <Input
                  placeholder="Search by model name (e.g. Sale, Product, User)..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPage(1);
                  }}
                  className="pl-10 bg-white border-slate-200 h-10 rounded-xl text-xs font-medium text-slate-900"
                />
              </div>

              <select
                value={actionFilter}
                onChange={(e) => {
                  setActionFilter(e.target.value);
                  setPage(1);
                }}
                className="h-10 px-3.5 rounded-xl bg-white border border-slate-200 text-slate-800 text-xs font-semibold outline-none focus:border-indigo-500 cursor-pointer"
              >
                <option value="">All Actions</option>
                <option value="CREATE">Create</option>
                <option value="UPDATE">Update</option>
                <option value="DELETE">Delete</option>
                <option value="LOGIN">Login</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400">
              <Filter className="size-3.5" />
              <span>{totalCount.toLocaleString()} records</span>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto min-h-[380px]">
            <Table>
              <TableHeader className="bg-slate-50/80">
                <TableRow className="border-slate-100 hover:bg-transparent">
                  <TableHead className="text-[10px] uppercase font-black tracking-wider text-slate-400 pl-6 w-[200px]">
                    Timestamp
                  </TableHead>
                  <TableHead className="text-[10px] uppercase font-black tracking-wider text-slate-400">
                    User
                  </TableHead>
                  <TableHead className="text-[10px] uppercase font-black tracking-wider text-slate-400">
                    Action
                  </TableHead>
                  <TableHead className="text-[10px] uppercase font-black tracking-wider text-slate-400">
                    Model &amp; ID
                  </TableHead>
                  <TableHead className="text-[10px] uppercase font-black tracking-wider text-slate-400 pr-6">
                    Description
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-slate-100">
                {isLoading ? (
                  Array.from({ length: 8 }).map((_, i) => (
                    <TableRow key={i} className="border-slate-100">
                      <TableCell className="pl-6">
                        <Skeleton className="h-4 w-32 bg-slate-100" />
                      </TableCell>
                      <TableCell>
                        <Skeleton className="h-4 w-24 bg-slate-100" />
                      </TableCell>
                      <TableCell>
                        <Skeleton className="h-6 w-20 rounded-full bg-slate-100" />
                      </TableCell>
                      <TableCell>
                        <Skeleton className="h-4 w-32 bg-slate-100" />
                      </TableCell>
                      <TableCell>
                        <Skeleton className="h-4 w-full max-w-md bg-slate-100" />
                      </TableCell>
                    </TableRow>
                  ))
                ) : logs.length === 0 ? (
                  <TableRow className="border-slate-100">
                    <TableCell colSpan={5} className="h-[280px] text-center">
                      <div className="flex flex-col items-center justify-center text-slate-400">
                        <ShieldAlert className="size-10 mb-3 text-slate-300" />
                        <p className="text-sm font-bold text-slate-700 mb-0.5">No audit logs found</p>
                        <p className="text-xs text-slate-400">
                          Adjust your filters or search query to see more results.
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  logs.map((log: any, i: number) => {
                    const userName = log.user || "System";
                    const initials = userName.slice(0, 2).toUpperCase();
                    return (
                      <TableRow
                        key={`${log.source}-${log.id}-${i}`}
                        className="border-slate-100 hover:bg-slate-50/70 transition-colors"
                      >
                        <TableCell className="pl-6 py-3.5">
                          <div className="flex items-center gap-2 text-xs text-slate-500 font-medium whitespace-nowrap">
                            <Clock className="size-3.5 text-slate-400" />
                            {format(new Date(log.timestamp), "MMM d, yyyy HH:mm:ss")}
                          </div>
                        </TableCell>
                        <TableCell className="py-3.5">
                          <div className="flex items-center gap-2.5">
                            <div className="size-7 rounded-lg bg-indigo-50 border border-indigo-100 text-indigo-700 text-[10px] font-black flex items-center justify-center shrink-0">
                              {initials}
                            </div>
                            <span className="text-xs font-bold text-slate-900">{userName}</span>
                          </div>
                        </TableCell>
                        <TableCell className="py-3.5">
                          <span
                            className={cn(
                              "inline-flex items-center text-[10px] font-extrabold px-2.5 py-0.5 rounded-lg border uppercase tracking-wider",
                              getActionColor(log.action)
                            )}
                          >
                            {log.action}
                          </span>
                        </TableCell>
                        <TableCell className="py-3.5">
                          <div className="flex flex-col">
                            <span className="text-xs font-bold text-slate-800 truncate max-w-[160px]">
                              {log.model_name || "Unknown"}
                            </span>
                            {log.object_id && (
                              <span className="text-[10px] text-slate-400 font-mono">
                                ID: {log.object_id}
                              </span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="py-3.5 pr-6">
                          <div className="space-y-1">
                            <p
                              className="text-xs text-slate-700 max-w-xl font-medium"
                              title={log.description}
                            >
                              {log.description || "—"}
                            </p>
                            <div className="flex items-center gap-2 flex-wrap">
                              {log.ip_address && (
                                <span className="text-[10px] font-mono text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                                  IP: {log.ip_address}
                                </span>
                              )}
                              {log.metadata && typeof log.metadata === "object" && Object.keys(log.metadata).length > 0 && (
                                <span className="text-[10px] font-mono text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-100 truncate max-w-md">
                                  {Object.entries(log.metadata)
                                    .filter(([, v]) => v !== null && v !== undefined && !(Array.isArray(v) && v.length === 0))
                                    .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : String(v)}`)
                                    .join(" | ")}
                                </span>
                              )}
                            </div>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          <div className="px-5 py-3.5 border-t border-slate-100 flex items-center justify-between bg-slate-50/50">
            <p className="text-xs font-semibold text-slate-500">
              Page <span className="font-bold text-slate-900">{page}</span> of{" "}
              <span className="font-bold text-slate-900">{totalPages || 1}</span>
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1 || isLoading}
                className="h-8 px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-all flex items-center gap-1 cursor-pointer"
              >
                <ChevronLeft className="size-3.5" /> Prev
              </button>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages || isLoading}
                className="h-8 px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-all flex items-center gap-1 cursor-pointer"
              >
                Next <ChevronRight className="size-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
