import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useLedgerReport, downloadFinancialPdf } from "@/lib/api-financials";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format } from "date-fns";
import { Download, Loader2, Printer } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/financials/ledger")({
  component: LedgerReport,
});

function LedgerReport() {
  const { data, isLoading } = useLedgerReport();
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    try {
      await downloadFinancialPdf("/api/v1/accounting/reports/ledger/", "general_ledger_report.pdf");
    } catch {
      toast.error("Failed to download Ledger Report PDF");
    } finally {
      setDownloadingPdf(false);
    }
  };

  if (isLoading) {
    return (
      <div className="p-6 max-w-5xl mx-auto space-y-6">
        <Skeleton className="h-10 w-1/3" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const results = data?.results || [];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Ledger Report</h1>
          <p className="text-muted-foreground mt-1">Detailed double-entry ledger transactions.</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={downloadingPdf}
            className="h-9 px-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs inline-flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer disabled:opacity-60"
          >
            {downloadingPdf ? <Loader2 className="size-3.5 animate-spin" /> : <Download className="size-3.5" />}
            <span>Download PDF</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="h-9 px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs inline-flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
          >
            <Printer className="size-3.5" />
            <span>Print</span>
          </button>
        </div>
      </div>
      
      <div className="bg-card border rounded-lg overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Reference</TableHead>
                <TableHead>Subject</TableHead>
                <TableHead>Account (Ledger)</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="text-right">Debit</TableHead>
                <TableHead className="text-right">Credit</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {results.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center h-24 text-muted-foreground">
                    No ledger entries found.
                  </TableCell>
                </TableRow>
              ) : (
                results.map((row: any, idx: number) => (
                  <TableRow key={idx}>
                    <TableCell className="whitespace-nowrap">
                      {row.date ? format(new Date(row.date), "dd MMM yyyy") : "-"}
                    </TableCell>
                    <TableCell className="font-medium">{row.ref_no}</TableCell>
                    <TableCell>{row.subject}</TableCell>
                    <TableCell>{row.ledger}</TableCell>
                    <TableCell>{row.description}</TableCell>
                    <TableCell className="text-right text-blue-600 font-mono">
                      {parseFloat(row.debit || 0) > 0 ? parseFloat(row.debit).toLocaleString(undefined, { minimumFractionDigits: 2 }) : "-"}
                    </TableCell>
                    <TableCell className="text-right text-green-600 font-mono">
                      {parseFloat(row.credit || 0) > 0 ? parseFloat(row.credit).toLocaleString(undefined, { minimumFractionDigits: 2 }) : "-"}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}
