import { useState, useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Package,
  Search,
  Plus,
  ArrowDownRight,
  ArrowUpRight,
  RefreshCw,
  Loader2,
  Calendar,
  SlidersHorizontal,
} from "lucide-react";
import { useMovements, useCreateMovement, useProducts, useBranches } from "@/lib/api-hooks";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";

export const Route = createFileRoute("/inventory/adjustments")({
  head: () => ({
    meta: [
      { title: "Stock Adjustments — Fahari Nexus" },
      { name: "description", content: "Audit-friendly stock movements and adjustments." },
    ],
  }),
  component: AdjustmentsPage,
});

function AdjustmentsPage() {
  const [search, setSearch] = useState("");
  const [movementType, setMovementType] = useState<string>("all");

  // Form State
  const [formProduct, setFormProduct] = useState("");
  const [formType, setFormType] = useState("ADJUSTMENT");
  const [formQty, setFormQty] = useState("");
  const [formBranch, setFormBranch] = useState("");
  const [formNotes, setFormNotes] = useState("");

  const { data: movementsData, isLoading: loadingMovements } = useMovements();
  const { data: productsData } = useProducts();
  const { data: branchesData } = useBranches();
  const createMovement = useCreateMovement();

  const movements = useMemo(() => {
    if (!movementsData) return [];
    if (Array.isArray(movementsData)) return movementsData;
    return movementsData.results || [];
  }, [movementsData]);

  const products = useMemo(() => {
    if (!productsData) return [];
    if (Array.isArray(productsData)) return productsData;
    return productsData.results || [];
  }, [productsData]);

  const branches = useMemo(() => {
    if (!branchesData) return [];
    if (Array.isArray(branchesData)) return branchesData;
    return branchesData.results || [];
  }, [branchesData]);

  const filteredMovements = useMemo(() => {
    return movements.filter((m: any) => {
      const matchSearch =
        m.product_name?.toLowerCase().includes(search.toLowerCase()) ||
        m.movement_number?.toLowerCase().includes(search.toLowerCase());
      const matchType = movementType === "all" || m.movement_type === movementType;
      return matchSearch && matchType;
    });
  }, [movements, search, movementType]);

  const stats = useMemo(() => {
    const today = new Date().toISOString().split("T")[0];
    const todayMovements = movements.filter((m: any) => m.created_at?.startsWith(today));

    return {
      todayCount: todayMovements.length,
      inbound: movements.filter((m: any) => ["PURCHASE", "TRANSFER_IN", "RETURN"].includes(m.movement_type)).length,
      outbound: movements.filter((m: any) => ["SALE", "TRANSFER_OUT", "DAMAGE", "LOSS"].includes(m.movement_type)).length,
      adjustments: movements.filter((m: any) => m.movement_type === "ADJUSTMENT").length,
    };
  }, [movements]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formProduct || !formQty || !formType) {
      toast.error("Please fill in all required fields");
      return;
    }

    try {
      await createMovement.mutateAsync({
        product: Number(formProduct),
        movement_type: formType,
        quantity: Number(formQty),
        branch: formBranch ? Number(formBranch) : undefined,
        notes: formNotes,
        reference_number: `ADJ-${Date.now().toString().slice(-6)}`,
      });
      toast.success("Stock adjustment recorded successfully");
      setFormProduct("");
      setFormQty("");
      setFormNotes("");
    } catch (err: any) {
      toast.error(err.response?.data?.error || "Failed to record adjustment");
    }
  };

  const getTypeStyle = (type: string) => {
    if (["PURCHASE", "TRANSFER_IN", "RETURN"].includes(type))
      return "text-emerald-700 bg-emerald-50 border-emerald-200";
    if (["SALE", "TRANSFER_OUT", "DAMAGE", "LOSS", "EXPIRED"].includes(type))
      return "text-rose-700 bg-rose-50 border-rose-200";
    return "text-amber-700 bg-amber-50 border-amber-200";
  };

  const getTypeIcon = (type: string) => {
    if (["PURCHASE", "TRANSFER_IN", "RETURN"].includes(type)) return <ArrowDownRight className="size-3.5" />;
    if (["SALE", "TRANSFER_OUT", "DAMAGE", "LOSS", "EXPIRED"].includes(type)) return <ArrowUpRight className="size-3.5" />;
    return <RefreshCw className="size-3.5" />;
  };

  return (
    <div className="min-h-screen bg-[#f1f5f9] p-4 sm:p-6 md:p-8 font-sans animate-in fade-in duration-300">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header Card */}
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-md border border-indigo-100">
                Inventory · Movement
              </span>
              <span className="text-xs text-slate-400 font-semibold">• Audit Ledger</span>
            </div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight mt-1">
              Stock Adjustments &amp; Logs
            </h1>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Track and audit every inventory movement, write-off, and manual correction across branches.
            </p>
          </div>
        </div>

        {/* 4 KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 shadow-2xs flex items-center gap-4">
            <div className="size-11 rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center shrink-0">
              <Calendar className="size-5" />
            </div>
            <div>
              <div className="text-2xl font-black text-slate-900 tabular-nums">{stats.todayCount}</div>
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                Today&apos;s Movements
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 shadow-2xs flex items-center gap-4">
            <div className="size-11 rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center shrink-0">
              <ArrowDownRight className="size-5" />
            </div>
            <div>
              <div className="text-2xl font-black text-slate-900 tabular-nums">{stats.inbound}</div>
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                Total Inbound
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 shadow-2xs flex items-center gap-4">
            <div className="size-11 rounded-2xl bg-rose-50 text-rose-600 border border-rose-100 flex items-center justify-center shrink-0">
              <ArrowUpRight className="size-5" />
            </div>
            <div>
              <div className="text-2xl font-black text-slate-900 tabular-nums">{stats.outbound}</div>
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                Total Outbound
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 shadow-2xs flex items-center gap-4">
            <div className="size-11 rounded-2xl bg-amber-50 text-amber-600 border border-amber-100 flex items-center justify-center shrink-0">
              <RefreshCw className="size-5" />
            </div>
            <div>
              <div className="text-2xl font-black text-slate-900 tabular-nums">{stats.adjustments}</div>
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                Manual Adjustments
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6 items-start">
          {/* Main Log Table */}
          <div className="space-y-4">
            {/* Filter Toolbar */}
            <div className="bg-white border border-slate-200/90 rounded-2xl p-3 shadow-2xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                <Input
                  placeholder="Search by product or reference..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10 h-10 bg-slate-50 border-slate-200/80 rounded-xl text-xs font-medium focus:bg-white focus:border-indigo-500"
                />
              </div>
              <div className="flex items-center gap-2">
                <Select value={movementType} onValueChange={setMovementType}>
                  <SelectTrigger className="w-full sm:w-[190px] h-10 bg-slate-50 border-slate-200/80 rounded-xl text-xs font-semibold text-slate-800">
                    <SelectValue placeholder="Filter Type" />
                  </SelectTrigger>
                  <SelectContent className="bg-white border-slate-200 text-slate-900 shadow-xl rounded-xl">
                    <SelectItem value="all">All Movements</SelectItem>
                    <SelectItem value="PURCHASE">Purchases (IN)</SelectItem>
                    <SelectItem value="SALE">Sales (OUT)</SelectItem>
                    <SelectItem value="ADJUSTMENT">Adjustments</SelectItem>
                    <SelectItem value="DAMAGE">Damages (OUT)</SelectItem>
                    <SelectItem value="LOSS">Loss (OUT)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Table Card */}
            <div className="rounded-2xl sm:rounded-3xl border border-slate-200/90 bg-white overflow-hidden shadow-2xs">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader className="bg-slate-50/80">
                    <TableRow className="border-slate-100 hover:bg-transparent">
                      <TableHead className="text-[10px] uppercase tracking-wider font-black text-slate-400 py-3.5 px-5">
                        Reference
                      </TableHead>
                      <TableHead className="text-[10px] uppercase tracking-wider font-black text-slate-400 py-3.5 px-4">
                        Product
                      </TableHead>
                      <TableHead className="text-[10px] uppercase tracking-wider font-black text-slate-400 py-3.5 px-4">
                        Movement Type
                      </TableHead>
                      <TableHead className="text-[10px] uppercase tracking-wider font-black text-slate-400 py-3.5 px-4 text-right">
                        Quantity
                      </TableHead>
                      <TableHead className="text-[10px] uppercase tracking-wider font-black text-slate-400 py-3.5 px-5 text-right">
                        Date
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody className="divide-y divide-slate-100">
                    {loadingMovements ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-12">
                          <Loader2 className="size-6 animate-spin mx-auto text-indigo-600" />
                        </TableCell>
                      </TableRow>
                    ) : filteredMovements.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-12 text-xs font-medium text-slate-400">
                          No stock movements found.
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredMovements.map((m: any) => {
                        const isOutbound = ["SALE", "TRANSFER_OUT", "DAMAGE", "LOSS", "EXPIRED"].includes(
                          m.movement_type
                        );
                        return (
                          <TableRow key={m.id} className="border-slate-100 hover:bg-slate-50/60 transition-colors">
                            <TableCell className="py-3.5 px-5">
                              <span className="text-xs font-mono font-bold text-slate-600">
                                {m.movement_number}
                              </span>
                            </TableCell>
                            <TableCell className="py-3.5 px-4">
                              <div className="flex items-center gap-3">
                                <div className="size-8 rounded-xl bg-slate-100 border border-slate-200/70 flex items-center justify-center shrink-0">
                                  <Package className="size-4 text-slate-500" />
                                </div>
                                <div>
                                  <div className="text-xs font-bold text-slate-900">{m.product_name}</div>
                                  <div className="text-[10px] text-slate-400 font-semibold uppercase">
                                    {m.branch_name || "Main Warehouse"}
                                  </div>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell className="py-3.5 px-4">
                              <span
                                className={cn(
                                  "inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold border",
                                  getTypeStyle(m.movement_type)
                                )}
                              >
                                {getTypeIcon(m.movement_type)}
                                {m.movement_type_display || m.movement_type}
                              </span>
                            </TableCell>
                            <TableCell className="py-3.5 px-4 text-right">
                              <span
                                className={cn(
                                  "text-xs font-black tabular-nums",
                                  isOutbound ? "text-rose-600" : "text-emerald-600"
                                )}
                              >
                                {isOutbound ? "-" : "+"}
                                {m.quantity}
                              </span>
                            </TableCell>
                            <TableCell className="py-3.5 px-5 text-right">
                              <span className="text-[11px] font-medium text-slate-500 whitespace-nowrap">
                                {new Date(m.created_at).toLocaleString("en-GB", {
                                  dateStyle: "short",
                                  timeStyle: "short",
                                })}
                              </span>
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

          {/* Adjustment Form Panel */}
          <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl shadow-2xs overflow-hidden sticky top-20">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/60 flex items-center gap-2.5">
              <div className="size-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-2xs">
                <SlidersHorizontal className="size-4" />
              </div>
              <div>
                <h2 className="text-sm font-black text-slate-900">New Adjustment</h2>
                <p className="text-[11px] text-slate-400 font-medium">Log manual correction or write-off</p>
              </div>
            </div>

            <div className="p-6">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                    Product
                  </label>
                  <Select value={formProduct} onValueChange={setFormProduct}>
                    <SelectTrigger className="w-full bg-slate-50 border-slate-200 h-10 rounded-xl text-xs font-semibold text-slate-900">
                      <SelectValue placeholder="Select product..." />
                    </SelectTrigger>
                    <SelectContent className="bg-white border-slate-200 text-slate-900 shadow-xl rounded-xl max-h-64">
                      {products.map((p: any) => (
                        <SelectItem key={p.id} value={p.id.toString()}>
                          {p.name} ({p.sku})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                      Type
                    </label>
                    <Select value={formType} onValueChange={setFormType}>
                      <SelectTrigger className="w-full bg-slate-50 border-slate-200 h-10 rounded-xl text-xs font-semibold text-slate-900">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-white border-slate-200 text-slate-900 shadow-xl rounded-xl">
                        <SelectItem value="ADJUSTMENT">Correction</SelectItem>
                        <SelectItem value="DAMAGE">Damage</SelectItem>
                        <SelectItem value="LOSS">Loss</SelectItem>
                        <SelectItem value="EXPIRED">Expired</SelectItem>
                        <SelectItem value="RETURN">Return (IN)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                      Quantity
                    </label>
                    <Input
                      type="number"
                      value={formQty}
                      onChange={(e) => setFormQty(e.target.value)}
                      className="bg-slate-50 border-slate-200 h-10 rounded-xl text-xs font-bold text-slate-900"
                      placeholder="e.g. 5"
                      min="1"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                    Branch (Optional)
                  </label>
                  <Select value={formBranch} onValueChange={setFormBranch}>
                    <SelectTrigger className="w-full bg-slate-50 border-slate-200 h-10 rounded-xl text-xs font-semibold text-slate-900">
                      <SelectValue placeholder="All Branches" />
                    </SelectTrigger>
                    <SelectContent className="bg-white border-slate-200 text-slate-900 shadow-xl rounded-xl">
                      {branches.map((b: any) => (
                        <SelectItem key={b.id} value={b.id.toString()}>
                          {b.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                    Reason / Notes
                  </label>
                  <Textarea
                    value={formNotes}
                    onChange={(e) => setFormNotes(e.target.value)}
                    className="bg-slate-50 border-slate-200 rounded-xl resize-none h-20 text-xs font-medium text-slate-900"
                    placeholder="Provide justification for audit..."
                  />
                </div>

                <Button
                  type="submit"
                  disabled={createMovement.isPending}
                  className="w-full h-11 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-2xs cursor-pointer"
                >
                  {createMovement.isPending ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <>
                      <Plus className="size-4 mr-1.5" />
                      Record Adjustment
                    </>
                  )}
                </Button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
