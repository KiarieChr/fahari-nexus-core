import { useState, useMemo } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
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
import { SupplierFormSheet } from "@/components/purchases/SupplierFormSheet";
import {
  Search,
  Plus,
  MoreHorizontal,
  Edit,
  Trash2,
  Mail,
  Phone,
  ExternalLink,
  Truck,
  CheckCircle2,
  ShieldCheck,
  Building2,
} from "lucide-react";
import { useDeleteSupplier } from "@/lib/api-hooks";
import { toast } from "sonner";
import { useConfirm } from "@/components/confirm-dialog";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/purchases/suppliers")({
  component: SuppliersDashboard,
});

function SuppliersDashboard() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState<any>(null);

  const confirm = useConfirm();
  const deleteSupplier = useDeleteSupplier();

  const { data: suppliers = [], isLoading } = useQuery({
    queryKey: ["suppliers", searchTerm],
    queryFn: async () => {
      const res = await api.get("/api/v1/suppliers/", {
        params: { search: searchTerm },
      });
      return res.data.results || res.data;
    },
  });

  const filteredSuppliers = useMemo(() => {
    const list = Array.isArray(suppliers) ? suppliers : [];
    return list.filter((s: any) => {
      if (statusFilter === "active") return !!s.is_active;
      if (statusFilter === "inactive") return !s.is_active;
      return true;
    });
  }, [suppliers, statusFilter]);

  const stats = useMemo(() => {
    const list = Array.isArray(suppliers) ? suppliers : [];
    return {
      total: list.length,
      active: list.filter((s: any) => s.is_active).length,
      taxVerified: list.filter((s: any) => !!s.tax_id).length,
    };
  }, [suppliers]);

  const handleEdit = (supplier: any) => {
    setSelectedSupplier(supplier);
    setIsSheetOpen(true);
  };

  const handleCreate = () => {
    setSelectedSupplier(null);
    setIsSheetOpen(true);
  };

  const handleDelete = async (id: number) => {
    if (await confirm({ title: "Delete Supplier?", body: "This action cannot be undone." })) {
      try {
        await deleteSupplier.mutateAsync(id);
        toast.success("Supplier deleted successfully");
      } catch (err) {
        toast.error("Failed to delete supplier");
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#f1f5f9] p-4 sm:p-6 md:p-8 font-sans animate-in fade-in duration-300">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Executive Header Card */}
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-md border border-indigo-100">
                Procurement · Vendors
              </span>
              <span className="text-xs text-slate-400 font-semibold">• Supplier Registry</span>
            </div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight mt-1">
              Suppliers Directory
            </h1>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Manage your vendors, prequalified suppliers, tax credentials, and lead times.
            </p>
          </div>

          <Button
            onClick={handleCreate}
            className="h-10 px-5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-2 shadow-2xs cursor-pointer shrink-0"
          >
            <Plus className="size-4" />
            <span>Add Supplier</span>
          </Button>
        </div>

        {/* 3 KPI Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 shadow-2xs flex items-center gap-4">
            <div className="size-11 rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center shrink-0">
              <Truck className="size-5" />
            </div>
            <div>
              <div className="text-2xl font-black text-slate-900 tabular-nums">{stats.total}</div>
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                Total Suppliers
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 shadow-2xs flex items-center gap-4">
            <div className="size-11 rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center shrink-0">
              <CheckCircle2 className="size-5" />
            </div>
            <div>
              <div className="text-2xl font-black text-slate-900 tabular-nums">{stats.active}</div>
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                Active Vendors
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 shadow-2xs flex items-center gap-4">
            <div className="size-11 rounded-2xl bg-blue-50 text-blue-600 border border-blue-100 flex items-center justify-center shrink-0">
              <ShieldCheck className="size-5" />
            </div>
            <div>
              <div className="text-2xl font-black text-slate-900 tabular-nums">{stats.taxVerified}</div>
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                Tax PIN Recorded
              </div>
            </div>
          </div>
        </div>

        {/* Search & Status Filter Toolbar */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-3 shadow-2xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              type="search"
              placeholder="Search suppliers by name, email, or phone..."
              className="pl-10 h-10 bg-slate-50 border-slate-200/80 rounded-xl text-xs font-medium focus:bg-white focus:border-indigo-500"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200/80">
            {[
              { id: "all", label: "All" },
              { id: "active", label: "Active" },
              { id: "inactive", label: "Inactive" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id as any)}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer",
                  statusFilter === tab.id
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-500 hover:text-slate-800"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Suppliers Table Card */}
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-slate-50/80">
                <TableRow className="border-slate-100 hover:bg-transparent">
                  <TableHead className="text-[10px] font-black uppercase tracking-wider text-slate-400 py-3.5 px-6">
                    Company Name
                  </TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-wider text-slate-400 py-3.5 px-4">
                    Contact Info
                  </TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-wider text-slate-400 py-3.5 px-4">
                    Type
                  </TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-wider text-slate-400 py-3.5 px-4">
                    Status
                  </TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-wider text-slate-400 py-3.5 px-6 text-right">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-slate-100">
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-28 text-center text-xs font-semibold text-slate-400">
                      Loading suppliers...
                    </TableCell>
                  </TableRow>
                ) : filteredSuppliers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-32 text-center">
                      <Building2 className="size-8 text-slate-300 mx-auto mb-2" />
                      <p className="text-xs font-bold text-slate-600">No suppliers found</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Try adjusting your search or add a new supplier.
                      </p>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredSuppliers.map((supplier: any) => {
                    const initials = (supplier.name || "SP")
                      .split(" ")
                      .slice(0, 2)
                      .map((w: string) => w[0])
                      .join("")
                      .toUpperCase();
                    return (
                      <TableRow
                        key={supplier.id}
                        className="border-slate-100 hover:bg-slate-50/70 transition-colors"
                      >
                        <TableCell className="py-3.5 px-6">
                          <div className="flex items-center gap-3">
                            <div className="size-9 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-100 flex items-center justify-center text-xs font-black shrink-0">
                              {initials}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-bold text-xs text-slate-900">
                                  {supplier.name}
                                </span>
                                {supplier.tax_id && (
                                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                                    {supplier.tax_id}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </TableCell>

                        <TableCell className="py-3.5 px-4">
                          {supplier.email || supplier.phone ? (
                            <div className="flex flex-col gap-0.5 text-xs text-slate-500 font-medium">
                              {supplier.email && (
                                <div className="flex items-center gap-1.5">
                                  <Mail className="size-3 text-slate-400" />
                                  <span>{supplier.email}</span>
                                </div>
                              )}
                              {supplier.phone && (
                                <div className="flex items-center gap-1.5">
                                  <Phone className="size-3 text-slate-400" />
                                  <span>{supplier.phone}</span>
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="text-[11px] text-slate-400 italic">No contact details</span>
                          )}
                        </TableCell>

                        <TableCell className="py-3.5 px-4">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg text-[11px] font-bold capitalize bg-slate-100 text-slate-700 border border-slate-200">
                            {supplier.sup_type || "General"}
                          </span>
                        </TableCell>

                        <TableCell className="py-3.5 px-4">
                          {supplier.is_active ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <span className="size-1.5 rounded-full bg-emerald-500" />
                              Active
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-[11px] font-bold bg-slate-100 text-slate-500 border border-slate-200">
                              Inactive
                            </span>
                          )}
                        </TableCell>

                        <TableCell className="py-3.5 px-6 text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="ghost"
                                className="h-8 w-8 p-0 rounded-xl hover:bg-slate-100 text-slate-500 cursor-pointer"
                              >
                                <span className="sr-only">Open menu</span>
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent
                              align="end"
                              className="w-48 bg-white text-slate-900 border border-slate-200 shadow-xl rounded-xl p-1"
                            >
                              <DropdownMenuLabel className="text-[10px] font-black uppercase tracking-wider text-slate-400 px-2.5 py-1.5">
                                Supplier Actions
                              </DropdownMenuLabel>
                              <DropdownMenuSeparator className="bg-slate-100" />
                              <DropdownMenuItem
                                onClick={() => handleEdit(supplier)}
                                className="text-xs font-semibold rounded-lg px-2.5 py-2 focus:bg-slate-100 focus:text-slate-900 cursor-pointer"
                              >
                                <Edit className="mr-2 h-3.5 w-3.5 text-indigo-600" />
                                Edit Details
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                asChild
                                className="text-xs font-semibold rounded-lg px-2.5 py-2 focus:bg-slate-100 focus:text-slate-900 cursor-pointer"
                              >
                                <Link to="/procurement/rfqs">
                                  <ExternalLink className="mr-2 h-3.5 w-3.5 text-slate-500" />
                                  View RFQs
                                </Link>
                              </DropdownMenuItem>
                              <DropdownMenuSeparator className="bg-slate-100" />
                              <DropdownMenuItem
                                className="text-xs font-semibold text-rose-600 focus:bg-rose-50 focus:text-rose-700 rounded-lg px-2.5 py-2 cursor-pointer"
                                onClick={() => handleDelete(supplier.id)}
                              >
                                <Trash2 className="mr-2 h-3.5 w-3.5" />
                                Delete Supplier
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>

      <SupplierFormSheet
        open={isSheetOpen}
        onOpenChange={setIsSheetOpen}
        supplier={selectedSupplier}
      />
    </div>
  );
}
