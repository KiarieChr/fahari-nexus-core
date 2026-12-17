import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  ArrowRightLeft,
  Search,
  Filter,
  Truck,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Plus,
  MoreVertical,
  ChevronRight,
  MapPin,
  Package,
  ArrowUpRight,
  ArrowDownLeft,
  Calendar,
  History,
  FileText,
  TrendingUp,
  AlertTriangle,
  Zap,
  BarChart3,
  Boxes,
} from "lucide-react";
import { useTransfers, useMovements, useDispatchTransfer, useMovementAnalytics } from "@/lib/api-hooks";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { StockTransferRequestDialog } from "@/components/inventory/StockTransferRequestDialog";

export const Route = createFileRoute("/inventory/transfers")({
  component: StockTransfersPage,
});

function StockTransfersPage() {
  const [activeTab, setActiveTab] = useState("transfers");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { data: transfersData, isLoading: transfersLoading } = useTransfers();
  const { data: movementsData, isLoading: movementsLoading } = useMovements();
  const { data: analyticsData } = useMovementAnalytics();
  const dispatchMutation = useDispatchTransfer();

  const transfers = useMemo(() => {
    if (!transfersData) return [];
    if (Array.isArray(transfersData)) return transfersData;
    return transfersData.results || [];
  }, [transfersData]);

  const movements = useMemo(() => {
    if (!movementsData) return [];
    if (Array.isArray(movementsData)) return movementsData;
    return movementsData.results || [];
  }, [movementsData]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "COMPLETED":
        return "text-emerald-700 bg-emerald-50 border-emerald-200";
      case "IN_TRANSIT":
        return "text-blue-700 bg-blue-50 border-blue-200";
      case "PENDING":
        return "text-amber-800 bg-amber-50 border-amber-200";
      case "CANCELLED":
        return "text-rose-700 bg-rose-50 border-rose-200";
      default:
        return "text-slate-700 bg-slate-100 border-slate-200";
    }
  };

  const handleDispatch = async (id: number) => {
    try {
      await dispatchMutation.mutateAsync(id);
      toast.success("Stock dispatched successfully!");
    } catch (error: any) {
      toast.error(error.response?.data?.error || "Failed to dispatch stock.");
    }
  };

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6 bg-[#f1f5f9] min-h-screen font-sans">
      {/* Header Area */}
      <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Stock Logistics &amp; Transfers
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Inter-Branch Logistics
            </span>
          </div>
          <p className="text-xs text-slate-500 font-medium mt-1">
            Dispatch, receive, and track inventory movements across your branch network.
          </p>
        </div>

        <Button
          className="bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs h-10 px-4 rounded-xl shadow-2xs transition-all cursor-pointer flex items-center gap-2"
          onClick={() => setIsDialogOpen(true)}
        >
          <Plus className="size-4" />
          <span>Initiate Transfer</span>
        </Button>
      </div>

      <StockTransferRequestDialog open={isDialogOpen} onOpenChange={setIsDialogOpen} />

      {/* Tabs Navigation */}
      <Tabs defaultValue="transfers" className="space-y-6" onValueChange={setActiveTab}>
        <div className="flex bg-white border border-slate-200/90 p-1 rounded-2xl shadow-2xs w-fit">
          <TabsList className="bg-transparent gap-1 p-0 h-auto">
            <TabsTrigger
              value="transfers"
              className="rounded-xl data-[state=active]:bg-slate-900 data-[state=active]:text-white text-xs font-bold px-4 py-2 text-slate-600 transition-all cursor-pointer"
            >
              Active Transfers ({transfers.length})
            </TabsTrigger>
            <TabsTrigger
              value="ledger"
              className="rounded-xl data-[state=active]:bg-slate-900 data-[state=active]:text-white text-xs font-bold px-4 py-2 text-slate-600 transition-all cursor-pointer"
            >
              Movement Ledger
            </TabsTrigger>
            <TabsTrigger
              value="insights"
              className="rounded-xl data-[state=active]:bg-slate-900 data-[state=active]:text-white text-xs font-bold px-4 py-2 text-slate-600 transition-all cursor-pointer"
            >
              Logistics Insights
            </TabsTrigger>
          </TabsList>
        </div>

        {/* Tab 1: Active Transfers */}
        <TabsContent value="transfers" className="space-y-6 mt-0">
          <div className="grid gap-3.5 md:grid-cols-3">
            {[
              {
                label: "Pending Approvals",
                value: transfers.filter((t: any) => t.status === "PENDING").length,
                icon: Clock,
                color: "text-amber-600 bg-amber-50 border-amber-200",
              },
              {
                label: "In Transit on Road",
                value: transfers.filter((t: any) => t.status === "IN_TRANSIT").length,
                icon: Truck,
                color: "text-blue-600 bg-blue-50 border-blue-200",
              },
              {
                label: "Completed Deliveries",
                value: transfers.filter((t: any) => t.status === "COMPLETED").length,
                icon: CheckCircle2,
                color: "text-emerald-600 bg-emerald-50 border-emerald-200",
              },
            ].map((stat, i) => (
              <div
                key={i}
                className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex items-center gap-3.5"
              >
                <div
                  className={cn(
                    "size-10 rounded-xl flex items-center justify-center border shrink-0",
                    stat.color
                  )}
                >
                  <stat.icon className="size-5" />
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    {stat.label}
                  </span>
                  <div className="text-xl font-black text-slate-900 mt-0.5">{stat.value}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-3.5 px-4 sm:px-6">Transfer Ref</th>
                    <th className="py-3.5 px-4">Logistics Route</th>
                    <th className="py-3.5 px-4">Volume</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 sm:px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {transfersLoading ? (
                    Array.from({ length: 3 }).map((_, i) => (
                      <tr key={i}>
                        <td colSpan={5} className="py-6 px-6">
                          <div className="animate-pulse h-6 bg-slate-100 rounded-lg w-full" />
                        </td>
                      </tr>
                    ))
                  ) : transfers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-16 text-center text-slate-400">
                        <ArrowRightLeft className="size-8 mx-auto mb-2 opacity-30" />
                        <span>No stock transfers recorded</span>
                      </td>
                    </tr>
                  ) : (
                    transfers.map((transfer: any) => (
                      <tr key={transfer.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-4 sm:px-6">
                          <div>
                            <span className="font-mono text-indigo-600 font-bold text-xs block">
                              {transfer.transfer_number}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {new Date(transfer.transfer_date).toLocaleDateString()}
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-slate-800">{transfer.from_branch_name}</span>
                            <ArrowRight className="size-3 text-slate-400" />
                            <span className="font-semibold text-slate-800">{transfer.to_branch_name}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div>
                            <span className="font-bold text-slate-900 block">{transfer.total_quantity} Units</span>
                            <span className="text-[10px] text-slate-400">{transfer.total_items} Items</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={cn(
                              "inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-bold border",
                              getStatusColor(transfer.status)
                            )}
                          >
                            {transfer.status_display || transfer.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 sm:px-6 text-right">
                          {transfer.status === "APPROVED" ? (
                            <button
                              onClick={() => handleDispatch(transfer.id)}
                              disabled={dispatchMutation.isPending}
                              className="px-3 py-1 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition-all shadow-2xs cursor-pointer"
                            >
                              Dispatch
                            </button>
                          ) : (
                            <button className="p-1 text-slate-400 hover:text-slate-600">
                              <MoreVertical className="size-4" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>

        {/* Tab 2: Movement Ledger */}
        <TabsContent value="ledger" className="space-y-6 mt-0">
          <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-3.5 px-4 sm:px-6">Movement ID</th>
                    <th className="py-3.5 px-4">Product &amp; Batch</th>
                    <th className="py-3.5 px-4">Branch</th>
                    <th className="py-3.5 px-4">Movement Type</th>
                    <th className="py-3.5 px-4 sm:px-6 text-right">Qty Delta</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {movementsLoading ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <tr key={i}>
                        <td colSpan={5} className="py-6 px-6">
                          <div className="animate-pulse h-6 bg-slate-100 rounded-lg w-full" />
                        </td>
                      </tr>
                    ))
                  ) : movements.map((mov: any) => (
                    <tr key={mov.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 sm:px-6">
                        <span className="font-mono text-indigo-600 font-semibold">{mov.movement_number}</span>
                      </td>
                      <td className="py-3.5 px-4">
                        <div>
                          <span className="font-bold text-slate-800 block">{mov.product_name}</span>
                          <span className="text-[10px] text-slate-400 font-mono">
                            BATCH: {mov.batch_number || "N/A"}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="flex items-center gap-1 text-slate-600">
                          <MapPin className="size-3 text-slate-400" />
                          {mov.branch_name}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="text-slate-700 font-semibold text-[11px]">
                          {mov.movement_type_display || mov.movement_type}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 sm:px-6 text-right">
                        <span
                          className={cn(
                            "font-mono font-bold text-xs",
                            mov.movement_type?.includes("IN") || mov.movement_type === "PURCHASE"
                              ? "text-emerald-600"
                              : "text-rose-600"
                          )}
                        >
                          {mov.movement_type?.includes("IN") || mov.movement_type === "PURCHASE" ? "+" : "-"}
                          {mov.quantity}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>

        {/* Tab 3: Logistics Insights */}
        <TabsContent value="insights" className="space-y-6 mt-0">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-2 mb-4">
                <TrendingUp className="size-4 text-indigo-600" />
                Movement Velocity
              </h3>
              <div className="space-y-3">
                {analyticsData?.top_velocity_products?.map((p: any, i: number) => (
                  <div key={i} className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800 truncate max-w-[180px]">{p.product__name}</span>
                    <span className="font-bold text-slate-900 tabular-nums">{p.total_moved} Units</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs">
              <h3 className="text-xs font-black uppercase tracking-wider text-rose-700 flex items-center gap-2 mb-4">
                <AlertTriangle className="size-4 text-rose-600" />
                Adjustment Risks
              </h3>
              <div className="space-y-3">
                {analyticsData?.adjustment_risks?.map((adj: any, i: number) => (
                  <div key={i} className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800 truncate">{adj.movement_type}</span>
                    <span className="font-bold text-rose-600 tabular-nums">-{adj.total_qty} Units</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-2 mb-4">
                <BarChart3 className="size-4 text-emerald-600" />
                Volume By Movement (30D)
              </h3>
              <div className="space-y-3">
                {analyticsData?.volume_by_type?.slice(0, 5).map((vol: any, i: number) => (
                  <div key={i} className="space-y-1">
                    <div className="flex justify-between text-[11px] font-bold text-slate-700">
                      <span>{vol.movement_type}</span>
                      <span className="text-slate-400 font-medium">{vol.count} Trans.</span>
                    </div>
                    <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                      <div
                        className="bg-indigo-600 h-full rounded-full"
                        style={{ width: `${Math.min(100, (vol.total_qty / 1000) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
