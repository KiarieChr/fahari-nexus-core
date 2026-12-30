import { useState, useMemo, useEffect, useRef } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { 
  Users, 
  Search, 
  Plus, 
  CreditCard, 
  Coins, 
  History, 
  MoreHorizontal, 
  Phone, 
  Mail,
  ArrowUpRight,
  Loader2,
  DollarSign,
  Upload,
  Download,
  FileSpreadsheet,
  AlertCircle,
  Shield,
  X,
  RefreshCw,
  Calendar,
  ArrowDownRight,
  Link2,
} from "lucide-react";
import { 
  useCustomers, 
  useDebtPayments, 
  useLoyaltyTransactions, 
  useRecordDebtPayment,
  useCreateCustomer,
  useUpdateCustomer,
  useDeleteCustomer,
  useCompany,
} from "@/lib/api-hooks";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogFooter,
  DialogDescription
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/customers")({
  head: () => ({
    meta: [
      { title: "Customer Management — Fahari Nexus" },
    ],
  }),
  component: CustomersDashboard,
});

function CustomersDashboard() {
  const [searchTerm, setSearchTerm] = useState("");
  const [segmentFilter, setSegmentFilter] = useState<"all" | "debt" | "loyalty">("all");
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);
  const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false);
  const [isHistorySheetOpen, setIsHistorySheetOpen] = useState(false);
  const [isFormDialogOpen, setIsFormDialogOpen] = useState(false);
  const [customerToEdit, setCustomerToEdit] = useState<any>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [customerToDelete, setCustomerToDelete] = useState<any>(null);
  const [isSyncingClients, setIsSyncingClients] = useState(false);
  const queryClient = useQueryClient();
  const { data: company } = useCompany();
  const isServiceSetup = Boolean(
    company &&
      !company.enable_retail_mode &&
      !company.enable_wholesale_mode &&
      !company.enable_restaurant_mode &&
      !company.enable_bar_mode
  );
  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false);

  const { data: customersData, isLoading } = useCustomers({ search: searchTerm });
  const customers = customersData?.results || [];

  const filteredCustomers = useMemo(() => {
    if (segmentFilter === "debt") {
      return customers.filter((c: any) => Number(c.outstanding_debt) > 0);
    }
    if (segmentFilter === "loyalty") {
      return customers.filter((c: any) => Number(c.loyalty_points) > 0);
    }
    return customers;
  }, [customers, segmentFilter]);

  const metrics = useMemo(() => {
    const totalDebt = customers.reduce((acc: number, c: any) => acc + Number(c.outstanding_debt || 0), 0);
    const debtCount = customers.filter((c: any) => Number(c.outstanding_debt || 0) > 0).length;
    const totalPoints = customers.reduce((acc: number, c: any) => acc + Number(c.loyalty_points || 0), 0);
    const loyaltyCount = customers.filter((c: any) => Number(c.loyalty_points || 0) > 0).length;
    const topCustomer = [...customers].sort(
      (a: any, b: any) => Number(b.total_purchases || 0) - Number(a.total_purchases || 0)
    )[0];
    return { totalDebt, debtCount, totalPoints, loyaltyCount, topCustomer };
  }, [customers]);

  const handleOpenPayment = (customer: any) => {
    setSelectedCustomer(customer);
    setIsPaymentDialogOpen(true);
  };

  const handleOpenHistory = (customer: any) => {
    setSelectedCustomer(customer);
    setIsHistorySheetOpen(true);
  };

  const handleSyncWithClients = async () => {
    setIsSyncingClients(true);
    try {
      const { data } = await api.post("/api/v1/customers/sync-clients/");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["customers"] }),
        queryClient.invalidateQueries({ queryKey: ["clients"] }),
        queryClient.invalidateQueries({ queryKey: ["clients-directory"] }),
      ]);
      toast.success(
        `Sync complete: ${data.clients_created ?? 0} client(s) & ${data.customers_created ?? 0} customer(s) created, ${data.linked_existing ?? 0} linked.`
      );
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Failed to sync customers and clients.");
    } finally {
      setIsSyncingClients(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f1f5f9] p-4 sm:p-6 md:p-8 font-sans animate-in fade-in duration-300">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Executive Header */}
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-md border border-indigo-100">
                CRM · Relationships
              </span>
              <span className="text-xs text-slate-400 font-semibold">• Credit &amp; Loyalty</span>
            </div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight mt-1">
              Customer Directory
            </h1>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Manage customer profiles, credit limits, debt collections, and loyalty points.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <Button
              variant="outline"
              onClick={handleSyncWithClients}
              disabled={isSyncingClients}
              className="h-10 px-4 rounded-xl border-teal-200 bg-teal-50/60 hover:bg-teal-100/70 text-teal-800 font-bold text-xs flex items-center gap-2 shadow-2xs cursor-pointer"
            >
              <RefreshCw className={cn("size-3.5 text-teal-700", isSyncingClients && "animate-spin")} />
              <span>{isSyncingClients ? "Syncing..." : "Sync Clients ↔ Customers"}</span>
            </Button>
            <Button
              variant="outline"
              onClick={() => setIsImportDialogOpen(true)}
              className="h-10 px-4 rounded-xl border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-2 shadow-2xs cursor-pointer"
            >
              <Upload className="size-3.5 text-indigo-600" />
              <span>Import Excel</span>
            </Button>
            <Button
              onClick={() => {
                setCustomerToEdit(null);
                setIsFormDialogOpen(true);
              }}
              className="h-10 px-5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-2 shadow-2xs cursor-pointer"
            >
              <Plus className="size-4" />
              <span>New Customer</span>
            </Button>
          </div>
        </div>

        {/* 4 Compact KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KPICard
            title="Total Customers"
            value={customers.length.toString()}
            icon={Users}
            trend={`${customers.length} registered profiles`}
            color="indigo"
          />
          <KPICard
            title="Active Credit"
            value={`KES ${metrics.totalDebt.toLocaleString()}`}
            icon={CreditCard}
            trend={`${metrics.debtCount} customers with balance`}
            color="rose"
          />
          <KPICard
            title="Total Loyalty Pts"
            value={metrics.totalPoints.toLocaleString()}
            icon={Coins}
            trend={`${metrics.loyaltyCount} active members`}
            color="amber"
          />
          <KPICard
            title="Top Customer"
            value={metrics.topCustomer?.name || "N/A"}
            icon={ArrowUpRight}
            trend={
              metrics.topCustomer
                ? `KES ${Number(metrics.topCustomer.total_purchases || 0).toLocaleString()} lifetime`
                : "No purchases yet"
            }
            color="emerald"
          />
        </div>

        {/* Search & Segment Filter Toolbar */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-3 shadow-2xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
            <input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by name, phone or email..."
              className="w-full h-10 pl-10 pr-4 rounded-xl bg-slate-50 border border-slate-200/80 text-xs font-medium text-slate-900 focus:bg-white focus:border-indigo-500 outline-none transition-all placeholder:text-slate-400"
            />
          </div>

          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200/80">
            {[
              { id: "all", label: "All" },
              { id: "debt", label: `With Debt (${metrics.debtCount})` },
              { id: "loyalty", label: `Loyalty (${metrics.loyaltyCount})` },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setSegmentFilter(tab.id as any)}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap",
                  segmentFilter === tab.id
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-500 hover:text-slate-800"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Table Section */}
        <div className="rounded-2xl sm:rounded-3xl border border-slate-200/90 bg-white shadow-2xs overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50/80 hover:bg-slate-50/80 border-slate-100">
                <TableHead className="w-[280px] text-[10px] font-black uppercase tracking-wider text-slate-400 px-6 py-3.5">
                  Customer Details
                </TableHead>
                <TableHead className="text-[10px] font-black uppercase tracking-wider text-slate-400 py-3.5">
                  Contact Information
                </TableHead>
                <TableHead className="text-[10px] font-black uppercase tracking-wider text-slate-400 py-3.5">
                  {isServiceSetup ? "Assigned Staff" : "Loyalty Points"}
                </TableHead>
                <TableHead className="text-[10px] font-black uppercase tracking-wider text-slate-400 py-3.5">
                  {isServiceSetup ? "Linked Project & Status" : "Outstanding Debt"}
                </TableHead>
                <TableHead className="text-[10px] font-black uppercase tracking-wider text-slate-400 py-3.5">
                  Total Spent
                </TableHead>
                <TableHead className="text-right text-[10px] font-black uppercase tracking-wider text-slate-400 px-6 py-3.5">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-slate-100">
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-56 text-center">
                    <div className="flex flex-col items-center gap-3 text-slate-400 text-xs font-semibold">
                      <Loader2 className="size-7 animate-spin text-indigo-600" />
                      Syncing customer database...
                    </div>
                  </TableCell>
                </TableRow>
              ) : filteredCustomers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-56 text-center text-xs text-slate-400 font-medium">
                    No customers found matching your criteria.
                  </TableCell>
                </TableRow>
              ) : (
                filteredCustomers.map((customer: any) => (
                  <TableRow key={customer.id} className="group border-slate-100 hover:bg-slate-50/70 transition-colors">
                    <TableCell className="px-6 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="size-9 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-100 flex items-center justify-center font-black text-xs shrink-0">
                          {(customer.name || "C").charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-xs text-slate-900">{customer.name}</span>
                            {customer.linked_client_id ? (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-teal-50 text-teal-700 border border-teal-200 text-[9px] font-bold">
                                <Link2 className="size-2.5" /> Client Synced
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 border border-slate-200 text-[9px] font-semibold">
                                Unlinked
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono">
                            ID: {customer.id.toString().padStart(4, "0")}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="py-3.5">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5 text-xs text-slate-600 font-medium">
                          <Phone className="size-3 text-slate-400" />
                          {customer.phone || "---"}
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                          <Mail className="size-3 text-slate-400" />
                          {customer.email || "---"}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="py-3.5">
                      {isServiceSetup ? (
                        <div className="flex flex-wrap gap-1">
                          {(customer.assigned_staff || []).length === 0 ? (
                            <span className="text-xs text-slate-400">Unassigned</span>
                          ) : (
                            customer.assigned_staff.map((staffName: string) => (
                              <span
                                key={staffName}
                                className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-bold"
                              >
                                {staffName}
                              </span>
                            ))
                          )}
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold tabular-nums">
                          <Coins className="size-3.5 text-amber-600" />
                          {Number(customer.loyalty_points || 0).toLocaleString()}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="py-3.5">
                      {isServiceSetup ? (
                        <div className="space-y-1">
                          {(customer.assigned_projects || []).length === 0 ? (
                            <span className="text-xs text-slate-400">No project linked</span>
                          ) : (
                            customer.assigned_projects.map((p: any) => (
                              <div key={p.id} className="flex items-center gap-1.5 flex-wrap">
                                <Link
                                  to="/projects/$projectId"
                                  params={{ projectId: p.slug || String(p.id) }}
                                  className="text-xs font-bold text-indigo-700 hover:underline"
                                >
                                  {p.name}
                                </Link>
                                <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[9px] font-bold uppercase">
                                  {String(p.status || "").replace("_", " ")}
                                </span>
                              </div>
                            ))
                          )}
                        </div>
                      ) : (
                        <>
                          <div
                            className={cn(
                              "font-black text-xs tabular-nums",
                              Number(customer.outstanding_debt) > 0 ? "text-rose-600" : "text-emerald-600"
                            )}
                          >
                            KES {Number(customer.outstanding_debt || 0).toLocaleString()}
                          </div>
                          {Number(customer.credit_limit) > 0 && (
                            <div className="text-[10px] text-slate-400">
                              Limit: KES {Number(customer.credit_limit).toLocaleString()}
                            </div>
                          )}
                        </>
                      )}
                    </TableCell>
                    <TableCell className="py-3.5">
                      <div className="font-black text-xs tabular-nums text-slate-900">
                        KES {Number(customer.total_purchases || 0).toLocaleString()}
                      </div>
                    </TableCell>
                    <TableCell className="text-right px-6 py-3.5">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="size-8 p-0 rounded-xl hover:bg-slate-100 cursor-pointer">
                            <MoreHorizontal className="size-4 text-slate-500" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                          align="end"
                          className="w-48 rounded-xl bg-white text-slate-900 border border-slate-200 shadow-xl p-1"
                        >
                          <DropdownMenuLabel className="text-[10px] font-black uppercase tracking-wider text-slate-400 px-2.5 py-1.5">
                            Manage Customer
                          </DropdownMenuLabel>
                          <DropdownMenuItem
                            className="gap-2 cursor-pointer text-xs font-semibold rounded-lg px-2.5 py-2 focus:bg-slate-100"
                            onClick={() => handleOpenHistory(customer)}
                          >
                            <History className="size-3.5 text-slate-500" />
                            Full History
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="gap-2 cursor-pointer text-xs font-semibold rounded-lg px-2.5 py-2 focus:bg-slate-100"
                            onClick={() => handleOpenPayment(customer)}
                          >
                            <DollarSign className="size-3.5 text-emerald-600" />
                            Record Payment
                          </DropdownMenuItem>
                          <DropdownMenuSeparator className="bg-slate-100" />
                          <DropdownMenuItem
                            className="gap-2 cursor-pointer text-xs font-semibold rounded-lg px-2.5 py-2 focus:bg-slate-100"
                            onClick={() => {
                              setCustomerToEdit(customer);
                              setIsFormDialogOpen(true);
                            }}
                          >
                            Edit Profile
                          </DropdownMenuItem>
                          <DropdownMenuSeparator className="bg-slate-100" />
                          <DropdownMenuItem
                            className="gap-2 cursor-pointer text-xs font-semibold text-rose-600 focus:text-rose-700 focus:bg-rose-50 rounded-lg px-2.5 py-2"
                            onClick={() => {
                              setCustomerToDelete(customer);
                              setIsDeleteDialogOpen(true);
                            }}
                          >
                            Delete Customer
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Payment Dialog */}
        <DebtPaymentDialog
          isOpen={isPaymentDialogOpen}
          setIsOpen={setIsPaymentDialogOpen}
          customer={selectedCustomer}
        />

        {/* History Sheet */}
        <CustomerHistorySheet
          isOpen={isHistorySheetOpen}
          setIsOpen={setIsHistorySheetOpen}
          customer={selectedCustomer}
        />

        {/* Customer Form (Create / Edit) Dialog */}
        <CustomerFormDialog
          isOpen={isFormDialogOpen}
          setIsOpen={setIsFormDialogOpen}
          customer={customerToEdit}
        />

        {/* Customer Delete Dialog */}
        <CustomerDeleteDialog
          isOpen={isDeleteDialogOpen}
          setIsOpen={setIsDeleteDialogOpen}
          customer={customerToDelete}
        />

        {/* Customer Excel Import Modal */}
        <CustomerImportDialog
          isOpen={isImportDialogOpen}
          onClose={() => setIsImportDialogOpen(false)}
        />
      </div>
    </div>
  );
}

function KPICard({ title, value, icon: Icon, trend, color }: any) {
  const colors: any = {
    indigo: "bg-indigo-50 text-indigo-600 border-indigo-100",
    rose: "bg-rose-50 text-rose-600 border-rose-100",
    amber: "bg-amber-50 text-amber-600 border-amber-100",
    emerald: "bg-emerald-50 text-emerald-600 border-emerald-100",
  };

  return (
    <div className="p-5 rounded-2xl sm:rounded-3xl border border-slate-200/90 bg-white shadow-2xs hover:shadow-sm transition-all">
      <div className="flex justify-between items-start gap-3">
        <div className={cn("size-10 rounded-xl flex items-center justify-center border shrink-0", colors[color])}>
          <Icon className="size-5" />
        </div>
        <div className="text-right min-w-0">
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">{title}</p>
          <p className="text-xl font-black text-slate-900 mt-0.5 tabular-nums truncate">{value}</p>
        </div>
      </div>
      <div className="pt-3 mt-3 border-t border-slate-100 flex items-center gap-1.5">
        <span className="text-[11px] font-medium text-slate-400 truncate">{trend}</span>
      </div>
    </div>
  );
}

function CustomerImportDialog({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [result, setResult] = useState<{
    created_count: number;
    updated_count: number;
    failed_count: number;
    errors: { row: number; name: string; error: string }[];
    message: string;
  } | null>(null);

  if (!isOpen) return null;

  const handleDownloadTemplate = async () => {
    try {
      setIsDownloading(true);
      const response = await api.get("/api/v1/customers/import_template/", {
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "customers_import_template.xlsx");
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success("Customer Excel template downloaded");
    } catch {
      toast.error("Failed to download template");
    } finally {
      setIsDownloading(false);
    }
  };

  const handleUpload = async () => {
    if (!file) {
      toast.error("Please select an Excel or CSV file");
      return;
    }
    const formData = new FormData();
    formData.append("file", file);
    try {
      setIsImporting(true);
      setResult(null);
      const { data } = await api.post("/api/v1/customers/bulk_import/", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setResult(data);
      if (data.created_count > 0 || data.updated_count > 0) {
        toast.success(data.message || "Customers imported");
        queryClient.invalidateQueries({ queryKey: ["customers"] });
      } else if (data.failed_count > 0) {
        toast.warning("Some rows failed validation");
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Import failed");
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
      <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="size-9 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center">
              <FileSpreadsheet className="size-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900">Import Customers (Excel / CSV)</h2>
              <p className="text-[11px] text-slate-400 font-medium">
                Bulk upload customer profiles using the standard template
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-200/70 text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                <Shield className="size-3.5 text-indigo-600" />
                Template Schema
              </span>
              <button
                type="button"
                onClick={handleDownloadTemplate}
                disabled={isDownloading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-[11px] font-bold text-indigo-600 shadow-2xs cursor-pointer"
              >
                {isDownloading ? <Loader2 className="size-3.5 animate-spin" /> : <Download className="size-3.5" />}
                <span>Download Excel Template</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="flex items-center gap-2 text-[11px] bg-white px-2.5 py-1.5 rounded-lg border border-slate-200/70">
                <span className="size-1.5 rounded-full bg-rose-500" />
                <code className="font-mono font-bold text-slate-800">name</code>
                <span className="text-slate-400">— Mandatory</span>
              </div>
              <div className="flex items-center gap-2 text-[11px] bg-white px-2.5 py-1.5 rounded-lg border border-slate-200/70">
                <span className="size-1.5 rounded-full bg-rose-500" />
                <code className="font-mono font-bold text-slate-800">phone</code>
                <span className="text-slate-400">— Mandatory</span>
              </div>
            </div>
            <p className="text-[11px] text-slate-500">
              Optional columns: <code className="font-mono">email</code>,{" "}
              <code className="font-mono">tax_id</code>, <code className="font-mono">credit_limit</code>,{" "}
              <code className="font-mono">address</code>, <code className="font-mono">city</code>,{" "}
              <code className="font-mono">country</code>, <code className="font-mono">notes</code>.
            </p>
          </div>

          <div
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-slate-300 hover:border-indigo-400 rounded-2xl p-6 text-center bg-slate-50/50 hover:bg-indigo-50/30 transition-all cursor-pointer"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={(e) => {
                setFile(e.target.files?.[0] || null);
                setResult(null);
              }}
            />
            <Upload className="size-8 text-indigo-500 mx-auto mb-2" />
            {file ? (
              <div>
                <p className="text-xs font-black text-slate-900">{file.name}</p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {(file.size / 1024).toFixed(1)} KB • Click to change file
                </p>
              </div>
            ) : (
              <div>
                <p className="text-xs font-bold text-slate-700">
                  Click to choose an Excel (.xlsx / .xls) or CSV file
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Existing customers with matching phone numbers will be updated
                </p>
              </div>
            )}
          </div>

          {result && (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-center">
                  <div className="text-lg font-black text-emerald-700 tabular-nums">{result.created_count}</div>
                  <div className="text-[10px] font-bold uppercase text-emerald-600">Created</div>
                </div>
                <div className="p-3 rounded-2xl bg-blue-50 border border-blue-200 text-center">
                  <div className="text-lg font-black text-blue-700 tabular-nums">{result.updated_count}</div>
                  <div className="text-[10px] font-bold uppercase text-blue-600">Updated</div>
                </div>
                <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-center">
                  <div className="text-lg font-black text-rose-700 tabular-nums">{result.failed_count}</div>
                  <div className="text-[10px] font-bold uppercase text-rose-600">Failed</div>
                </div>
              </div>

              {result.errors && result.errors.length > 0 && (
                <div className="max-h-36 overflow-y-auto rounded-2xl border border-rose-200 bg-rose-50/50 p-3 space-y-1.5">
                  {result.errors.map((err, i) => (
                    <div key={i} className="flex items-start gap-2 text-[11px] text-rose-700">
                      <AlertCircle className="size-3.5 shrink-0 mt-0.5" />
                      <span>
                        <strong>Row {err.row} ({err.name}):</strong> {err.error}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/70 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-600 cursor-pointer"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handleUpload}
            disabled={!file || isImporting}
            className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-2 shadow-2xs cursor-pointer disabled:opacity-50"
          >
            {isImporting ? (
              <>
                <Loader2 className="size-3.5 animate-spin" />
                <span>Importing...</span>
              </>
            ) : (
              <>
                <Upload className="size-3.5" />
                <span>Upload &amp; Import</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

function TrendingUpIcon(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
      <polyline points="17 6 23 6 23 12" />
    </svg>
  );
}

function DebtPaymentDialog({ isOpen, setIsOpen, customer }: any) {
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("cash");
  const [notes, setNotes] = useState("");
  const recordPayment = useRecordDebtPayment();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || Number(amount) <= 0) return;

    try {
      await recordPayment.mutateAsync({
        customer: customer.id,
        amount: Number(amount),
        payment_method: method,
        notes
      });
      toast.success(`Payment of KES ${amount} recorded for ${customer.name}`);
      setIsOpen(false);
      setAmount("");
      setNotes("");
    } catch (err: any) {
      toast.error(err.response?.data?.error || "Failed to record payment");
    }
  };

  if (!customer) return null;

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="rounded-2xl border-border max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">Record Debt Payment</DialogTitle>
          <DialogDescription className="italic font-serif">
            Recording payment for {customer.name}. Current balance: KES {Number(customer.outstanding_debt).toLocaleString()}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-6 py-4">
          <div className="space-y-2">
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Payment Amount</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground">KES</span>
              <Input 
                type="number" 
                value={amount} 
                onChange={(e) => setAmount(e.target.value)}
                className="pl-12 h-11 rounded-lg bg-muted/20 border-border focus:border-brass/60 focus:ring-0"
                placeholder="0.00"
                max={customer.outstanding_debt}
              />
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Payment Method</label>
            <select 
              value={method} 
              onChange={(e) => setMethod(e.target.value)}
              className="w-full h-11 px-3 rounded-lg bg-muted/20 border border-border text-sm focus:border-brass/60 outline-none"
            >
              <option value="cash">Cash</option>
              <option value="mobile">Mobile Money</option>
              <option value="bank_transfer">Bank Transfer</option>
              <option value="cheque">Cheque</option>
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Notes (Optional)</label>
            <textarea 
              value={notes} 
              onChange={(e) => setNotes(e.target.value)}
              className="w-full p-3 rounded-lg bg-muted/20 border border-border text-sm focus:border-brass/60 outline-none resize-none h-20"
              placeholder="e.g. Reference number or reason"
            />
          </div>
          <DialogFooter>
            <Button 
              type="submit" 
              className="w-full h-12 rounded-xl bg-navy text-brass-light font-bold uppercase tracking-widest text-xs shadow-lg"
              disabled={recordPayment.isPending}
            >
              {recordPayment.isPending ? <Loader2 className="size-4 animate-spin mr-2" /> : <DollarSign className="size-4 mr-2" />}
              Confirm Payment
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function CustomerHistorySheet({ isOpen, setIsOpen, customer }: any) {
  if (!customer) return null;

  const { data: debtData, isLoading: loadingDebt } = useDebtPayments(customer.id);
  const { data: loyaltyData, isLoading: loadingLoyalty } = useLoyaltyTransactions(customer.id);

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetContent className="w-[450px] sm:w-[540px] border-l border-border bg-card p-0">
        <SheetHeader className="p-8 border-b border-border bg-muted/20">
          <SheetTitle className="font-display text-2xl flex items-center gap-3">
            <History className="size-6 text-brass" />
            Transaction History
          </SheetTitle>
          <SheetDescription className="italic font-serif">
            Chronological log for {customer.name}
          </SheetDescription>
        </SheetHeader>
        
        <Tabs defaultValue="debt" className="w-full">
          <div className="px-8 pt-6">
            <TabsList className="grid w-full grid-cols-2 rounded-xl h-11 bg-muted p-1">
              <TabsTrigger value="debt" className="rounded-lg text-[10px] font-bold uppercase tracking-widest data-[state=active]:bg-card data-[state=active]:shadow-sm">Debt Payments</TabsTrigger>
              <TabsTrigger value="loyalty" className="rounded-lg text-[10px] font-bold uppercase tracking-widest data-[state=active]:bg-card data-[state=active]:shadow-sm">Loyalty Points</TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="debt" className="p-8 h-[calc(100vh-250px)] overflow-y-auto">
            <div className="space-y-6">
              {loadingDebt ? (
                <div className="flex justify-center py-12"><Loader2 className="size-8 animate-spin text-brass" /></div>
              ) : debtData?.results.length === 0 ? (
                <p className="text-center text-muted-foreground italic font-serif py-12">No debt payment history found.</p>
              ) : (
                debtData?.results.map((tx: any) => (
                  <div key={tx.id} className="relative pl-6 pb-6 border-l border-border last:pb-0">
                    <div className="absolute left-[-5px] top-0 size-2.5 rounded-full bg-rose-500 border-2 border-card shadow-sm" />
                    <div className="flex justify-between items-start mb-1">
                      <div className="text-sm font-bold text-foreground">
                        Payment Received
                      </div>
                      <div className="text-sm font-bold text-rose-500">
                        KES {Number(tx.amount).toLocaleString()}
                      </div>
                    </div>
                    <div className="flex items-center gap-4 text-[10px] text-muted-foreground uppercase tracking-widest font-medium">
                      <div className="flex items-center gap-1"><Calendar className="size-3" /> {new Date(tx.date).toLocaleDateString()}</div>
                      <div className="flex items-center gap-1 capitalize"><CreditCard className="size-3" /> {tx.payment_method}</div>
                    </div>
                    {tx.notes && <p className="mt-2 text-xs italic text-muted-foreground bg-muted/30 p-2 rounded-lg border border-border/50">{tx.notes}</p>}
                  </div>
                ))
              )}
            </div>
          </TabsContent>

          <TabsContent value="loyalty" className="p-8 h-[calc(100vh-250px)] overflow-y-auto">
             <div className="space-y-6">
              {loadingLoyalty ? (
                <div className="flex justify-center py-12"><Loader2 className="size-8 animate-spin text-brass" /></div>
              ) : loyaltyData?.results.length === 0 ? (
                <p className="text-center text-muted-foreground italic font-serif py-12">No loyalty transaction history found.</p>
              ) : (
                loyaltyData?.results.map((tx: any) => (
                  <div key={tx.id} className="relative pl-6 pb-6 border-l border-border last:pb-0">
                    <div className={cn(
                      "absolute left-[-5px] top-0 size-2.5 rounded-full border-2 border-card shadow-sm",
                      tx.transaction_type === 'EARN' ? "bg-emerald-500" : "bg-amber-500"
                    )} />
                    <div className="flex justify-between items-start mb-1">
                      <div className="text-sm font-bold text-foreground">
                        {tx.transaction_type === 'EARN' ? 'Points Earned' : 'Points Redeemed'}
                      </div>
                      <div className={cn(
                        "text-sm font-bold",
                        tx.transaction_type === 'EARN' ? "text-emerald-500" : "text-amber-500"
                      )}>
                        {tx.transaction_type === 'EARN' ? '+' : '-'}{tx.points} pts
                      </div>
                    </div>
                    <div className="flex items-center gap-4 text-[10px] text-muted-foreground uppercase tracking-widest font-medium">
                      <div className="flex items-center gap-1"><Calendar className="size-3" /> {new Date(tx.date).toLocaleDateString()}</div>
                      <div className="flex items-center gap-1 capitalize"><ArrowDownRight className="size-3" /> {tx.notes || 'Transaction'}</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </TabsContent>
        </Tabs>
      </SheetContent>
    </Sheet>
  );
}

function CustomerFormDialog({ isOpen, setIsOpen, customer }: { isOpen: boolean; setIsOpen: (open: boolean) => void; customer?: any }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [creditLimit, setCreditLimit] = useState("");
  const [taxId, setTaxId] = useState("");
  const [notes, setNotes] = useState("");

  const createCustomer = useCreateCustomer();
  const updateCustomer = useUpdateCustomer();

  useEffect(() => {
    if (customer) {
      setName(customer.name || "");
      setEmail(customer.email || "");
      setPhone(customer.phone || "");
      setAddress(customer.address || "");
      setCreditLimit(customer.credit_limit || "0.00");
      setTaxId(customer.tax_id || "");
      setNotes(customer.notes || "");
    } else {
      setName("");
      setEmail("");
      setPhone("");
      setAddress("");
      setCreditLimit("0.00");
      setTaxId("");
      setNotes("");
    }
  }, [customer, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !phone) {
      toast.error("Name and Phone Number are required");
      return;
    }

    const payload = {
      name,
      email: email || null,
      phone,
      address: address || null,
      credit_limit: parseFloat(creditLimit) || 0,
      tax_id: taxId || null,
      notes: notes || null,
    };

    try {
      if (customer) {
        await updateCustomer.mutateAsync({ id: customer.id, data: payload });
        toast.success(`Customer "${name}" successfully updated`);
      } else {
        await createCustomer.mutateAsync(payload);
        toast.success(`Customer "${name}" successfully registered`);
      }
      setIsOpen(false);
    } catch (err: any) {
      toast.error(err.response?.data?.error || err.response?.data?.phone?.[0] || "Failed to save customer");
    }
  };

  const isPending = createCustomer.isPending || updateCustomer.isPending;

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="rounded-2xl border-border max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">{customer ? "Edit Customer Profile" : "Register New Customer"}</DialogTitle>
          <DialogDescription className="italic font-serif">
            {customer ? `Modifying profile details for ${customer.name}` : "Create a new profile in the CRM database"}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Full Name *</label>
              <Input 
                value={name} 
                onChange={(e) => setName(e.target.value)}
                className="h-11 rounded-lg bg-muted/20 border-border focus:border-brass/60 focus:ring-0"
                placeholder="e.g. John Doe"
                required
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Phone Number *</label>
              <Input 
                value={phone} 
                onChange={(e) => setPhone(e.target.value)}
                className="h-11 rounded-lg bg-muted/20 border-border focus:border-brass/60 focus:ring-0"
                placeholder="e.g. +254 700 000 000"
                required
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Email Address</label>
              <Input 
                type="email"
                value={email} 
                onChange={(e) => setEmail(e.target.value)}
                className="h-11 rounded-lg bg-muted/20 border-border focus:border-brass/60 focus:ring-0"
                placeholder="e.g. name@domain.com"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Credit Limit</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground">KES</span>
                <Input 
                  type="number"
                  value={creditLimit} 
                  onChange={(e) => setCreditLimit(e.target.value)}
                  className="pl-12 h-11 rounded-lg bg-muted/20 border-border focus:border-brass/60 focus:ring-0"
                  placeholder="0.00"
                />
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2 col-span-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">eTIMS Buyer PIN / Tax ID</label>
              <Input 
                value={taxId} 
                onChange={(e) => setTaxId(e.target.value)}
                className="h-11 rounded-lg bg-muted/20 border-border focus:border-brass/60 focus:ring-0"
                placeholder="e.g. A001234567Z"
              />
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Physical Address</label>
            <Input 
              value={address} 
              onChange={(e) => setAddress(e.target.value)}
              className="h-11 rounded-lg bg-muted/20 border-border focus:border-brass/60 focus:ring-0"
              placeholder="e.g. Suite 4B, Plaza One, Nairobi"
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Internal Notes (Optional)</label>
            <textarea 
              value={notes} 
              onChange={(e) => setNotes(e.target.value)}
              className="w-full p-3 rounded-lg bg-muted/20 border border-border text-sm focus:border-brass/60 outline-none resize-none h-20"
              placeholder="Important information, preferences, or terms"
            />
          </div>
          <DialogFooter>
            <Button 
              type="submit" 
              className="w-full h-12 rounded-xl bg-navy text-brass-light font-bold uppercase tracking-widest text-xs shadow-lg"
              disabled={isPending}
            >
              {isPending ? <Loader2 className="size-4 animate-spin mr-2" /> : <Plus className="size-4 mr-2" />}
              {customer ? "Save Changes" : "Register Customer"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function CustomerDeleteDialog({ isOpen, setIsOpen, customer }: { isOpen: boolean; setIsOpen: (open: boolean) => void; customer?: any }) {
  const deleteCustomer = useDeleteCustomer();

  const handleDelete = async () => {
    if (!customer) return;
    try {
      await deleteCustomer.mutateAsync(customer.id);
      toast.success(`Customer "${customer.name}" deleted successfully`);
      setIsOpen(false);
    } catch (err: any) {
      toast.error(err.response?.data?.error || "Failed to delete customer");
    }
  };

  if (!customer) return null;

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="rounded-2xl border-border max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-xl text-rose-500">Delete Customer Profile</DialogTitle>
          <DialogDescription className="italic font-serif">
            This action cannot be undone. All outstanding debt history for {customer.name} will be permanently archived.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4 text-sm text-muted-foreground">
          Are you sure you want to delete <strong>{customer.name}</strong> from the system?
        </div>
        <DialogFooter className="gap-2">
          <Button variant="ghost" onClick={() => setIsOpen(false)} className="rounded-xl border border-border h-11 px-4">
            Cancel
          </Button>
          <Button 
            onClick={handleDelete} 
            className="h-11 px-6 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold uppercase tracking-widest text-xs"
            disabled={deleteCustomer.isPending}
          >
            {deleteCustomer.isPending ? <Loader2 className="size-4 animate-spin mr-2" /> : "Delete"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
