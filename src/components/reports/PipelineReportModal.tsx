import { useState, useEffect } from "react";
import {
  FileDown,
  FileSpreadsheet,
  Loader2,
  X,
  BarChart3,
  Calendar,
} from "lucide-react";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export type PipelineReportType =
  | "lead_pipeline"
  | "quotations_pipeline"
  | "customer_lpo_report"
  | "invoice_collections_aging"
  | "etims_tax_register"
  | "delivery_pod_audit"
  | "project_portfolio";

interface PipelineReportModalProps {
  open: boolean;
  onClose: () => void;
  reportType: PipelineReportType;
  title?: string;
}

const MONEY_HINTS = [
  "value",
  "invoiced",
  "collected",
  "outstanding",
  "vat",
  "taxable",
  "gross",
  "due",
  "days_",
  "subtotal",
  "tax_amount",
  "total",
  "amount_paid",
  "balance_due",
];

const RATE_HINTS = ["rate", "percent", "pct"];

function formatSummaryValue(key: string, val: unknown): string {
  if (typeof val !== "number") return String(val ?? "-");
  const kl = key.toLowerCase();
  if (RATE_HINTS.some((h) => kl.includes(h))) {
    return `${val.toLocaleString("en-KE", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
  }
  if (MONEY_HINTS.some((h) => kl.includes(h)) && !kl.includes("days_overdue")) {
    return `KES ${val.toLocaleString("en-KE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  return val.toLocaleString("en-KE");
}

function formatCellValue(key: string, val: unknown): string {
  if (typeof val !== "number") return String(val ?? "-");
  const kl = key.toLowerCase();
  if (
    ["value", "subtotal", "tax_amount", "total", "amount_paid", "balance_due"].some((h) =>
      kl.includes(h)
    )
  ) {
    return `KES ${val.toLocaleString("en-KE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  return val.toLocaleString("en-KE");
}

export function PipelineReportModal({
  open,
  onClose,
  reportType,
  title,
}: PipelineReportModalProps) {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [loading, setLoading] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [downloadingExcel, setDownloadingExcel] = useState(false);
  const [reportData, setReportData] = useState<{
    report_name?: string;
    data?: Record<string, unknown>[];
    summary?: Record<string, unknown>;
  } | null>(null);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoading(true);
    api
      .get("/api/v1/reports/", {
        params: {
          type: reportType,
          ...(startDate ? { start_date: startDate } : {}),
          ...(endDate ? { end_date: endDate } : {}),
        },
      })
      .then((res) => {
        if (active) setReportData(res.data);
      })
      .catch(() => {
        if (active) toast.error("Failed to load report data");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open, reportType, startDate, endDate]);

  if (!open) return null;

  const handleDownload = async (format: "pdf" | "excel") => {
    const setBusy = format === "pdf" ? setDownloadingPdf : setDownloadingExcel;
    setBusy(true);
    try {
      const response = await api.get("/api/v1/reports/", {
        params: {
          type: reportType,
          ...(startDate ? { start_date: startDate } : {}),
          ...(endDate ? { end_date: endDate } : {}),
          export: "true",
          format,
        },
        responseType: "blob",
      });
      const ext = format === "pdf" ? "pdf" : "xlsx";
      const contentType =
        (response.headers["content-type"] as string) ||
        (format === "pdf"
          ? "application/pdf"
          : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      const blob = new Blob([response.data], { type: contentType });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `${reportType}_report.${ext}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success(
        format === "pdf" ? "Branded PDF report downloaded" : "Excel report downloaded"
      );
    } catch {
      toast.error(`Failed to download ${format.toUpperCase()} report`);
    } finally {
      setBusy(false);
    }
  };

  const rows = reportData?.data || [];
  const summaryEntries = Object.entries(reportData?.summary || {});
  const columns = rows.length > 0 ? Object.keys(rows[0]) : [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-6xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-slate-200 bg-slate-50/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-600/10 text-teal-700 flex items-center justify-center">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {title || reportData?.report_name || "Pipeline Report"}
              </h2>
              <p className="text-xs text-slate-500">
                Live summary &amp; Document Studio–branded PDF export
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="outline-none text-slate-700 bg-transparent"
                aria-label="Start date"
              />
              <span className="text-slate-400">–</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="outline-none text-slate-700 bg-transparent"
                aria-label="End date"
              />
            </div>

            <button
              onClick={() => handleDownload("excel")}
              disabled={downloadingExcel || loading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors disabled:opacity-50"
            >
              {downloadingExcel ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              )}
              Excel
            </button>

            <button
              onClick={() => handleDownload("pdf")}
              disabled={downloadingPdf || loading}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold shadow-xs transition-colors disabled:opacity-50"
            >
              {downloadingPdf ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FileDown className="w-3.5 h-3.5" />
              )}
              {downloadingPdf ? "Generating PDF..." : "Download Branded PDF"}
            </button>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 text-slate-500 gap-3">
              <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
              <span className="text-sm font-medium">Compiling report metrics...</span>
            </div>
          ) : (
            <>
              {summaryEntries.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  {summaryEntries.map(([k, v]) => (
                    <div
                      key={k}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
                    >
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        {k.replace(/_/g, " ")}
                      </div>
                      <div className="text-lg font-bold text-slate-900 mt-1 tabular-nums">
                        {formatSummaryValue(k, v)}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {rows.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 p-12 text-center text-sm text-slate-500">
                  No records matched the selected date range.
                </div>
              ) : (
                <div className="rounded-xl border border-slate-200 overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-100/80 border-b border-slate-200">
                        {columns.map((col) => (
                          <th
                            key={col}
                            className="px-3.5 py-2.5 text-[11px] font-bold uppercase tracking-wider text-slate-600 whitespace-nowrap"
                          >
                            {col.replace(/_/g, " ")}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {rows.map((row, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/80">
                          {columns.map((col) => {
                            const val = row[col];
                            const isNum = typeof val === "number";
                            return (
                              <td
                                key={col}
                                className={cn(
                                  "px-3.5 py-2.5 text-xs text-slate-700 whitespace-nowrap",
                                  isNum && "text-right font-mono font-semibold tabular-nums"
                                )}
                              >
                                {formatCellValue(col, val)}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
