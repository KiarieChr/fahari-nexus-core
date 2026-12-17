import { createFileRoute, Link } from "@tanstack/react-router";
import { usePurchases, useSuppliers } from "@/lib/api-hooks";
import { useExpenses } from "@/lib/api-financials";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PackageOpen, Receipt, Truck, PlusCircle, AlertCircle } from "lucide-react";
import { format } from "date-fns";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/purchases/stock-in")({
  component: StockInOverview,
});

function StockInOverview() {
  const { data: purchases, isLoading: loadingPurchases } = usePurchases();
  const { data: suppliers } = useSuppliers();
  const { data: expenses } = useExpenses();

  const totalStockInValue = purchases
    ?.filter((p: any) => p.status === 'received')
    ?.reduce((sum: number, p: any) => sum + parseFloat(p.total), 0) || 0;

  const openOrdersCount = purchases?.filter((p: any) => p.status !== 'received' && p.status !== 'cancelled')?.length || 0;
  
  // Calculate total additional costs (from expenses tied to purchases)
  const totalAdditionalCosts = expenses
    ?.filter((exp: any) => exp.expense_number?.startsWith("EXP-PO-") || exp.expense_number?.startsWith("EXP-QSTK-"))
    ?.reduce((sum: number, exp: any) => sum + parseFloat(exp.amount), 0) || 0;

  // Supplier metrics
  const supplierPurchaseCounts = purchases?.reduce((acc: any, p: any) => {
    if (p.supplier) {
      acc[p.supplier] = (acc[p.supplier] || 0) + 1;
    }
    return acc;
  }, {});

  const topSuppliers = suppliers?.map((s: any) => ({
    ...s,
    orderCount: supplierPurchaseCounts?.[s.id] || 0
  }))
  .sort((a: any, b: any) => b.orderCount - a.orderCount)
  .slice(0, 5);

  return (
    <div className="flex-1 space-y-4 p-4 pt-6">
      <div className="flex items-center justify-between space-y-2">
        <h2 className="text-3xl font-bold tracking-tight">Stock-In Overview</h2>
        <div className="flex items-center space-x-2">
          <Button asChild variant="outline">
            <Link to="/procurement/purchases">
              <PlusCircle className="mr-2 h-4 w-4" />
              New Purchase Order
            </Link>
          </Button>
          <Button>
            <PackageOpen className="mr-2 h-4 w-4" />
            Quick Stock-In
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Received Value</CardTitle>
            <Receipt className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">KES {totalStockInValue.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">Historically received</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Open Orders</CardTitle>
            <Truck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{openOrdersCount}</div>
            <p className="text-xs text-muted-foreground">Pending delivery</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Additional Costs</CardTitle>
            <AlertCircle className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">KES {totalAdditionalCosts.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">Transport, insurance, etc.</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Suppliers</CardTitle>
            <Truck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{suppliers?.length || 0}</div>
            <p className="text-xs text-muted-foreground">Registered vendors</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-7">
        <Card className="col-span-5">
          <CardHeader>
            <CardTitle>Recent Procurement Activity</CardTitle>
            <CardDescription>Track recent purchase orders and stock-ins.</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="recent">
              <TabsList>
                <TabsTrigger value="recent">Recent Stock-Ins</TabsTrigger>
                <TabsTrigger value="pending">Pending Orders</TabsTrigger>
              </TabsList>
              <TabsContent value="recent" className="space-y-4">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>PO Number</TableHead>
                      <TableHead>Date Received</TableHead>
                      <TableHead>Supplier</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Total Value</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loadingPurchases ? (
                      <TableRow><TableCell colSpan={5} className="text-center">Loading...</TableCell></TableRow>
                    ) : (
                      purchases?.filter((p: any) => p.status === 'received').slice(0, 5).map((p: any) => {
                        const supplier = suppliers?.find((s: any) => s.id === p.supplier);
                        return (
                          <TableRow key={p.id}>
                            <TableCell className="font-medium">{p.po_number}</TableCell>
                            <TableCell>{p.received_date ? format(new Date(p.received_date), 'MMM d, yyyy') : '-'}</TableCell>
                            <TableCell>{supplier?.name || "Unknown"}</TableCell>
                            <TableCell>
                              <span className="inline-flex items-center rounded-full px-2 py-1 text-xs font-medium bg-green-50 text-green-700 ring-1 ring-inset ring-green-600/20">
                                Received
                              </span>
                            </TableCell>
                            <TableCell className="text-right">KES {parseFloat(p.total).toLocaleString()}</TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </TabsContent>
              <TabsContent value="pending" className="space-y-4">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>PO Number</TableHead>
                      <TableHead>Order Date</TableHead>
                      <TableHead>Supplier</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Expected Value</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loadingPurchases ? (
                      <TableRow><TableCell colSpan={5} className="text-center">Loading...</TableCell></TableRow>
                    ) : (
                      purchases?.filter((p: any) => p.status !== 'received' && p.status !== 'cancelled').slice(0, 5).map((p: any) => {
                        const supplier = suppliers?.find((s: any) => s.id === p.supplier);
                        return (
                          <TableRow key={p.id}>
                            <TableCell className="font-medium">{p.po_number}</TableCell>
                            <TableCell>{p.order_date ? format(new Date(p.order_date), 'MMM d, yyyy') : '-'}</TableCell>
                            <TableCell>{supplier?.name || "Unknown"}</TableCell>
                            <TableCell>
                              <span className="inline-flex items-center rounded-full px-2 py-1 text-xs font-medium bg-yellow-50 text-yellow-800 ring-1 ring-inset ring-yellow-600/20">
                                {p.status}
                              </span>
                            </TableCell>
                            <TableCell className="text-right">KES {parseFloat(p.total).toLocaleString()}</TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        <Card className="col-span-2">
          <CardHeader>
            <CardTitle>Top Suppliers</CardTitle>
            <CardDescription>Most frequently ordered from</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {topSuppliers?.map((supplier: any) => (
                <div key={supplier.id} className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="bg-primary/10 p-2 rounded-full">
                      <Truck className="h-4 w-4 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-medium leading-none">{supplier.name}</p>
                      <p className="text-sm text-muted-foreground">{supplier.email || supplier.phone}</p>
                    </div>
                  </div>
                  <div className="font-medium">{supplier.orderCount} POs</div>
                </div>
              ))}
              {!topSuppliers?.length && (
                <p className="text-sm text-muted-foreground text-center py-4">No supplier data available.</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
