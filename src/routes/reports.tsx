import { useState, useMemo, useEffect } from "react";
import { flushSync } from "react-dom";
import { createFileRoute } from "@tanstack/react-router";
import { 
  BarChart3, 
  TrendingUp, 
  Package, 
  AlertTriangle, 
  Download, 
  FileSpreadsheet,
  FileText,
  Loader2,
  PieChart,
  ArrowRight,
  CheckCircle2,
  Calendar,
  Hourglass,
  RefreshCw,
  ShoppingBag,
  Trash2,
  GitBranch,
  ShieldAlert,
  Coins,
  Percent,
  ClipboardCheck,
  Activity,
  Sliders,
  Shuffle,
  Activity as ForecastIcon
} from "lucide-react";
import { useReports, useBranches, useCompany, useUserProfile } from "@/lib/api-hooks";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
 
export const Route = createFileRoute("/reports")({
  head: () => ({
    meta: [
      { title: "Intelligence & Reports — Fahari Nexus" },
      { name: "description", content: "Business analytics, dynamic inventory valuation, and audits." },
    ],
  }),
  component: ReportsPage,
});

const REPORT_SECTIONS = [
  {
    group: "B2B Sales & Pipeline",
    items: [
      { id: "lead_pipeline", label: "Leads & Follow-ups", icon: TrendingUp, desc: "Lead funnel, follow-up activity & conversion rate" },
      { id: "quotations_pipeline", label: "Quotations & Win Rate", icon: FileText, desc: "Quoted pipeline value, conversions & expiries" },
      { id: "customer_lpo_report", label: "Customer LPOs & Fulfillment", icon: ClipboardCheck, desc: "Received LPOs, projects & invoicing status" },
      { id: "invoice_collections_aging", label: "Invoicing & A/R Aging", icon: Coins, desc: "Collections, balances due & aging buckets" },
      { id: "etims_tax_register", label: "KRA eTIMS & VAT Register", icon: ShieldAlert, desc: "Fiscalized invoices, CUINs & output VAT" },
      { id: "delivery_pod_audit", label: "Delivery Notes & POD", icon: Package, desc: "Dispatches, delivery notes & recipient signatures" },
    ]
  },
  {
    group: "Sales & Financials",
    items: [
      { id: "sales_summary", label: "Sales Summary", icon: BarChart3, desc: "Daily volume and revenue insights" },
      { id: "stock_valuation", label: "Costing Valuation (BOM/FIFO/LIFO)", icon: PieChart, desc: "Inventory assets balance sheets" },
      { id: "void_comp", label: "Voids & Complimentary Audits", icon: ShieldAlert, desc: "Cancellations, comps & non-revenue events" },
    ]
  },
  {
    group: "Stock Position & Alerts",
    items: [
      { id: "current_stock", label: "Current Stock Position", icon: Package, desc: "Real-time SKU stock levels" },
      { id: "stock_aging", label: "Stock Aging & Expiry", icon: Hourglass, desc: "Shelf life & perishable tracking" },
      { id: "low_stock", label: "Low Stock Alerts", icon: AlertTriangle, desc: "Depleting item tracking" },
      { id: "reorder_report", label: "Reorder & Supplier Forecast", icon: Calendar, desc: "Procurement volume recommendations" },
      { id: "dead_stock", label: "Dead Stock Recovery", icon: ShieldAlert, desc: "Unsold sluggish asset liquidation" },
    ]
  },
  {
    group: "Food Costing & Margin Control",
    items: [
      { id: "food_cost_percentage", label: "Food Cost % Report", icon: Percent, desc: "BOM ingredient cost to price ratio" },
      { id: "gross_profit_per_dish", label: "Gross Profit per Dish", icon: Coins, desc: "Portion profit and margin analysis" },
      { id: "cogs_report", label: "Cost of Goods Sold (COGS)", icon: FileSpreadsheet, desc: "Material consumption vs revenue P&L" },
      { id: "menu_engineering", label: "Menu Engineering Matrix", icon: TrendingUp, desc: "Stars, Plowhorses, Puzzles & Dogs quadrants" },
    ]
  },
  {
    group: "Purchase & Receiving",
    items: [
      { id: "purchase_order", label: "Purchase Order Performance", icon: ShoppingBag, desc: "Ordered vs received items tracking" },
      { id: "grn_report", label: "Goods Received Note Registry", icon: FileText, desc: "Supplier delivery and inspection logs" },
      { id: "supplier_performance", label: "Supplier Performance Scorecards", icon: TrendingUp, desc: "Delivery accuracy, lead times & rejections" },
      { id: "purchase_vs_budget", label: "Purchase Spend vs Budget", icon: BarChart3, desc: "Category spend against monthly targets" },
    ]
  },
  {
    group: "Consumption & Usage",
    items: [
      { id: "daily_consumption", label: "Daily Kitchen Consumption", icon: Calendar, desc: "Daily raw material usage deductions" },
      { id: "theoretical_vs_actual", label: "Theoretical vs Actual Usage", icon: RefreshCw, desc: "Ingredient yield variances & portion shrinkage" },
      { id: "consumption_rate", label: "Consumption Velocity & Rate", icon: Hourglass, desc: "Average daily usage & inventory velocity" },
      { id: "recipe_breakdown", label: "Dish-Level Cost Breakdowns", icon: Package, desc: "Dishes sold mapped to consumed ingredients" },
      { id: "wastage_report", label: "Wastage & Spoilage Audit", icon: Trash2, desc: "Spoilage, spills, prep waste & damaged logs" },
    ]
  },
  {
    group: "Movements & Departmental Transfers",
    items: [
      { id: "stock_movement", label: "Stock Movement Ledger", icon: Activity, desc: "Audit trail of every single stock transaction" },
      { id: "inter_department_transfer", label: "Inter-Department Transfers", icon: Shuffle, desc: "Internal stock moves between outlets" },
      { id: "stock_adjustment", label: "Stock Adjustments Audit", icon: Sliders, desc: "Manual quantity corrections & audit reasons" },
    ]
  },
  {
    group: "Forecasting & Demand Projections",
    items: [
      { id: "consumption_forecast", label: "Consumption Projections", icon: ForecastIcon, desc: "7/14/30 day ingredient demand forecasts" },
      { id: "reorder_quantity_suggestion", label: "Smart Order Suggestions", icon: CheckCircle2, desc: "Formula-based auto PO quantities" },
      { id: "seasonal_trend", label: "Seasonal & Weekend Spikes", icon: Calendar, desc: "Weekday vs weekend average consumption rates" },
    ]
  },
  {
    group: "Audit & Regulatory Compliance",
    items: [
      { id: "physical_vs_system", label: "Physical Count vs System", icon: ClipboardCheck, desc: "Stocktake gap & variance reconciliation" },
      { id: "high_value_tracking", label: "High-Value Item Tracking", icon: ShieldAlert, desc: "Premium spirit & premium meat gram audit logs" },
      { id: "inventory_turnover", label: "Inventory Turnover Index", icon: RefreshCw, desc: "Stock velocity cycles & COGS turnover ratios" },
    ]
  }
];

function ReportsPage() {
  const [activeTab, setActiveTab] = useState("sales_summary");
  const [branchId, setBranchId] = useState("all");
  const [costingMethod, setCostingMethod] = useState("FIFO");
  const [deadDays, setDeadDays] = useState("30");
  const [exporting, setExporting] = useState<string | null>(null);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);

  const { data: branches } = useBranches();
  const { data: company } = useCompany();
  const { data: profile } = useUserProfile();

  const hasFoodBevMode = Boolean(company?.enable_restaurant_mode || company?.enable_bar_mode);
  const hasRetailOrWholesaleMode = Boolean(
    company?.enable_retail_mode || company?.enable_wholesale_mode
  );

  const visibleSections = useMemo(() => {
    const hasAnyPosMode = hasFoodBevMode || hasRetailOrWholesaleMode;
    const foodBevOnlyIds = new Set([
      "food_cost_percentage",
      "gross_profit_per_dish",
      "menu_engineering",
      "daily_consumption",
      "theoretical_vs_actual",
      "recipe_breakdown",
      "consumption_forecast",
      "high_value_tracking",
      "void_comp",
    ]);
    const retailOnlyIds = new Set(["dead_stock", "stock_valuation"]);
    const stockHeavyGroups = new Set([
      "Stock & Inventory Control",
      "Food Costing & Margin Control",
      "Consumption & Usage",
      "Movements & Departmental Transfers",
      "Forecasting & Demand Projections",
      "Audit & Regulatory Compliance",
    ]);

    return REPORT_SECTIONS.map((section) => {
      if (section.group === "Food Costing & Margin Control" && !hasFoodBevMode) {
        return { ...section, items: [] };
      }
      if (company && !hasAnyPosMode && stockHeavyGroups.has(section.group)) {
        return { ...section, items: [] };
      }

      const items = section.items.filter((item) => {
        if (!hasFoodBevMode && foodBevOnlyIds.has(item.id)) return false;
        if (company && !hasRetailOrWholesaleMode && retailOnlyIds.has(item.id)) return false;
        return true;
      });

      return { ...section, items };
    }).filter((s) => s.items.length > 0);
  }, [company, hasFoodBevMode, hasRetailOrWholesaleMode]);

  useEffect(() => {
    const allVisibleIds = visibleSections.flatMap((s) => s.items.map((i) => i.id));
    if (allVisibleIds.length > 0 && !allVisibleIds.includes(activeTab)) {
      setActiveTab(allVisibleIds[0]);
    }
  }, [visibleSections, activeTab]);
  
  // Dynamic report hooks
  const { data: reportData, isLoading: loadingReport } = useReports({
    type: activeTab,
    branch_id: branchId,
    costing_method: costingMethod,
    days: deadDays
  });

  const formatKES = (val: number) => {
    return new Intl.NumberFormat("en-KE", {
      style: "currency",
      currency: "KES",
      minimumFractionDigits: 2,
    }).format(val);
  };

  const formatReportDate = (dateStr: string) => {
    if (!dateStr) return "";
    const parts = dateStr.split("-");
    if (parts.length !== 3) return dateStr;
    
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1; // 0-indexed
    const day = parseInt(parts[2], 10);
    
    const date = new Date(year, month, day);
    if (isNaN(date.getTime())) return dateStr;

    const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

    const dayOfWeek = days[date.getDay()];
    const monthName = months[month];

    // Get ordinal suffix
    let suffix = "th";
    if (day === 1 || day === 21 || day === 31) suffix = "st";
    else if (day === 2 || day === 22) suffix = "nd";
    else if (day === 3 || day === 23) suffix = "rd";

    return `${dayOfWeek}, ${day}${suffix} ${monthName} ${year}`;
  };

  const loadHtml2Pdf = (): Promise<any> => {
    return new Promise((resolve, reject) => {
      if ((window as any).html2pdf) {
        resolve((window as any).html2pdf);
        return;
      }
      const script = document.createElement("script");
      script.src = "https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js";
      script.onload = () => {
        if ((window as any).html2pdf) {
          resolve((window as any).html2pdf);
        } else {
          reject(new Error("html2pdf failed to load"));
        }
      };
      script.onerror = () => reject(new Error("Failed to load html2pdf script"));
      document.head.appendChild(script);
    });
  };


  const handleExport = async (format: "excel" | "pdf" | "word") => {
    try {
      setExporting(format);
      
      // Client-Side High-Fidelity PDF Fallback
      if (format === "pdf") {
        try {
          // 1. Attempt backend WeasyPrint export first
          const response = await api.get("/api/v1/reports/", {
            params: {
              type: activeTab,
              branch_id: branchId,
              costing_method: costingMethod,
              days: deadDays,
              export: "true",
              format: format
            },
            responseType: "blob"
          });
          
          const rawPdfContentType = response.headers["content-type"];
          const blob = new Blob([response.data], { type: typeof rawPdfContentType === "string" ? rawPdfContentType : undefined });
          if (blob.size > 200) { // Check that we didn't get an empty or tiny error response
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            const rawPdfDisposition = response.headers["content-disposition"];
            const disposition = typeof rawPdfDisposition === "string" ? rawPdfDisposition : undefined;
            let filename = `${activeTab}_report.pdf`;
            if (disposition && disposition.indexOf("attachment") !== -1) {
              const filenameRegex = /filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/;
              const matches = filenameRegex.exec(disposition);
              if (matches != null && matches[1]) {
                filename = matches[1].replace(/['"]/g, '');
              }
            }
            link.setAttribute("download", filename);
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
            return;
          }
        } catch (err) {
          console.warn("Backend PDF generation unavailable. Using high-fidelity client-side PDF export fallback...", err);
        }
        
        // 2. Client-side fallback rendering
        
        // Scroll to top
        window.scrollTo(0, 0);
        
        flushSync(() => {
          setIsGeneratingPDF(true);
        });
        
        // Ensure the browser has painted the expanded table
        await new Promise((resolve) => setTimeout(resolve, 800));
        
        try {
          toast.info("Backend PDF unavailable. Using native browser print...");
          // We use native print because html2canvas crashes and freezes the browser 
          // when parsing Tailwind V4 oklch() colors due to catastrophic regex backtracking.
          window.print();
        } finally {
          setIsGeneratingPDF(false);
        }
        return;
      }

      // Standard Word/Excel exports
      const response = await api.get("/api/v1/reports/", {
        params: {
          type: activeTab,
          branch_id: branchId,
          costing_method: costingMethod,
          days: deadDays,
          export: "true",
          format: format
        },
        responseType: "blob"
      });
      
      const rawContentType = response.headers["content-type"];
      const blob = new Blob([response.data], { type: typeof rawContentType === "string" ? rawContentType : undefined });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      
      const rawDisposition = response.headers["content-disposition"];
      const disposition = typeof rawDisposition === "string" ? rawDisposition : undefined;
      let filename = `${activeTab}_report.${format === "excel" ? "xlsx" : "doc"}`;
      if (disposition && disposition.indexOf("attachment") !== -1) {
        const filenameRegex = /filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/;
        const matches = filenameRegex.exec(disposition);
        if (matches != null && matches[1]) {
          filename = matches[1].replace(/['"]/g, '');
        }
      }
      
      link.setAttribute("download", filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Failed exporting report", err);
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#f1f5f9] p-4 sm:p-6 md:p-8 font-sans animate-in fade-in duration-300">
      <div className="max-w-[1600px] mx-auto space-y-6">
        {/* Executive Page Header */}
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-md border border-indigo-100">
                Business Intelligence · Auditing
              </span>
              {company?.name && (
                <span className="text-xs text-slate-400 font-semibold">• {company.name}</span>
              )}
            </div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight mt-1">
              Fahari Intelligence Hub
            </h1>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Live operations auditing, dynamic costing, and multi-format financial analytics.
            </p>
          </div>

          {/* Global Multi-Branch & Export Controls */}
          <div className="flex items-center gap-2.5 flex-wrap">
            {/* Branch Select */}
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 h-10">
              <GitBranch className="size-3.5 text-indigo-600 shrink-0" />
              <select
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
                className="bg-transparent border-0 text-xs font-semibold text-slate-800 focus:outline-none cursor-pointer h-full pr-2"
              >
                <option value="all">All Branches / Warehouse</option>
                {branches?.map((b: any) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Action Export Buttons */}
            <Button
              onClick={() => handleExport("excel")}
              disabled={!!exporting}
              variant="outline"
              className="h-10 rounded-xl border-emerald-200 bg-emerald-50 text-emerald-700 text-xs font-bold hover:bg-emerald-100 transition-all gap-2 cursor-pointer"
            >
              {exporting === "excel" ? <Loader2 className="size-3.5 animate-spin" /> : <FileSpreadsheet className="size-3.5" />}
              <span>Export Excel</span>
            </Button>
            <Button
              onClick={() => handleExport("pdf")}
              disabled={!!exporting}
              variant="outline"
              className="h-10 rounded-xl border-rose-200 bg-rose-50 text-rose-700 text-xs font-bold hover:bg-rose-100 transition-all gap-2 cursor-pointer"
            >
              {exporting === "pdf" ? <Loader2 className="size-3.5 animate-spin" /> : <Download className="size-3.5" />}
              <span>Download PDF</span>
            </Button>
            <Button
              onClick={() => handleExport("word")}
              disabled={!!exporting}
              variant="outline"
              className="h-10 rounded-xl border-blue-200 bg-blue-50 text-blue-700 text-xs font-bold hover:bg-blue-100 transition-all gap-2 cursor-pointer"
            >
              {exporting === "word" ? <Loader2 className="size-3.5 animate-spin" /> : <FileText className="size-3.5" />}
              <span>Export Word</span>
            </Button>
          </div>
        </div>

        {/* Main 2-Column Auditing Dashboard Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
          {/* Left Side: Report Type Sidebar Selector */}
          <div
            className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-4 shadow-2xs space-y-5 lg:col-span-1 overflow-y-auto max-h-[calc(100vh-220px)]"
            style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
          >
            {visibleSections.map((section, idx) => (
              <div key={idx} className="space-y-1.5">
                <p className="text-[10px] uppercase tracking-wider text-slate-400 font-black px-2.5">
                  {section.group}
                </p>
                <div className="space-y-1">
                  {section.items.map((item) => {
                    const Icon = item.icon;
                    const isSelected = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => setActiveTab(item.id)}
                        className={cn(
                          "w-full flex items-start gap-2.5 p-2.5 rounded-xl text-left transition-all border cursor-pointer",
                          isSelected
                            ? "bg-indigo-50 border-indigo-200 text-indigo-700 shadow-2xs"
                            : "bg-transparent border-transparent text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                        )}
                      >
                        <Icon
                          className={cn(
                            "size-4 mt-0.5 shrink-0",
                            isSelected ? "text-indigo-600" : "text-slate-400"
                          )}
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-bold leading-snug">{item.label}</p>
                          <p className="text-[10px] text-slate-400 leading-tight mt-0.5 line-clamp-2">
                            {item.desc}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Right Side: Filters, Summaries, and Interactive Data Tables */}
          <div className="lg:col-span-3 space-y-6">
            {/* Dynamic Extra Filter Bar (Tab Specific) */}
            {(activeTab === "stock_valuation" || activeTab === "dead_stock") && (
              <div className="bg-white border border-slate-200/90 rounded-2xl p-4 flex items-center justify-between gap-4 flex-wrap shadow-2xs">
                <div className="flex items-center gap-3">
                  {activeTab === "stock_valuation" && (
                    <>
                      <span className="text-xs font-semibold text-slate-600">
                        Costing Valuation Model:
                      </span>
                      <select
                        value={costingMethod}
                        onChange={(e) => setCostingMethod(e.target.value)}
                        className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-900 focus:outline-none focus:border-indigo-500 cursor-pointer"
                      >
                        <option value="FIFO">FIFO (First-In, First-Out)</option>
                        <option value="LIFO">LIFO (Last-In, First-Out)</option>
                        <option value="AVERAGE">Weighted Average Cost</option>
                      </select>
                    </>
                  )}

                  {activeTab === "dead_stock" && (
                    <>
                      <span className="text-xs font-semibold text-slate-600">
                        Inactive Period Threshold:
                      </span>
                      <select
                        value={deadDays}
                        onChange={(e) => setDeadDays(e.target.value)}
                        className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-900 focus:outline-none focus:border-indigo-500 cursor-pointer"
                      >
                        <option value="30">More than 30 Days Inactive</option>
                        <option value="60">More than 60 Days Inactive</option>
                        <option value="90">More than 90 Days Inactive</option>
                      </select>
                    </>
                  )}
                </div>
                <span className="text-[11px] font-medium text-slate-400">
                  Valuations calculate live raw ingredients and BOM assemblies
                </span>
              </div>
            )}

            {/* Summary Cards View (Only loaded when summary aggregates exist) */}
            {!loadingReport && reportData?.summary && (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {Object.entries(reportData.summary).map(([key, val]) => {
                  if (
                    key === "item_count" ||
                    key === "loss_incident_count" ||
                    key === "variance_count" ||
                    key === "dead_item_count" ||
                    key === "reorder_item_count" ||
                    key === "low_stock_count"
                  ) {
                    return (
                      <div
                        key={key}
                        className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 shadow-2xs"
                      >
                        <p className="text-[10px] uppercase tracking-wider text-slate-400 font-black mb-1">
                          Items Tracked
                        </p>
                        <p className="text-2xl font-black text-slate-900 tabular-nums">
                          {Number(val).toLocaleString()}
                        </p>
                        <p className="text-[11px] text-slate-400 mt-1.5 font-medium">
                          Total active auditing records
                        </p>
                      </div>
                    );
                  }
                  if (
                    key.includes("value") ||
                    key.includes("sales") ||
                    key.includes("valuation") ||
                    key.includes("cost") ||
                    key.includes("capital")
                  ) {
                    return (
                      <div
                        key={key}
                        className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 shadow-2xs"
                      >
                        <p className="text-[10px] uppercase tracking-wider text-indigo-600 font-black mb-1">
                          {key.replace("total_", "").replace("_", " ").toUpperCase()}
                        </p>
                        <p className="text-2xl font-black text-slate-900 tabular-nums">
                          {formatKES(Number(val))}
                        </p>
                        <p className="text-[11px] text-slate-400 mt-1.5 font-medium">
                          Financial valuation aggregate
                        </p>
                      </div>
                    );
                  }
                  if (key === "total_quantity" || key === "total_transactions") {
                    return (
                      <div
                        key={key}
                        className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 shadow-2xs"
                      >
                        <p className="text-[10px] uppercase tracking-wider text-emerald-600 font-black mb-1">
                          {key.replace("total_", "").replace("_", " ").toUpperCase()}
                        </p>
                        <p className="text-2xl font-black text-emerald-700 tabular-nums">
                          {Number(val).toLocaleString()}
                        </p>
                        <p className="text-[11px] text-slate-400 mt-1.5 font-medium">
                          Total quantities / volume count
                        </p>
                      </div>
                    );
                  }
                  return null;
                })}
              </div>
            )}

            {/* Interactive Data Table Card */}
            <Card
              id="report-export-container"
              className={cn(
                "rounded-2xl sm:rounded-3xl overflow-hidden transition-all duration-300",
                isGeneratingPDF
                  ? "bg-white text-slate-900 border-slate-300 p-8 shadow-none"
                  : "bg-white border border-slate-200/90 shadow-2xs"
              )}
            >
              {/* Dynamic Reusable Premium Corporate Print Header */}
              <div
                className="pb-6 mb-6 border-b-2 border-slate-800 text-slate-800 space-y-4"
                style={{ display: isGeneratingPDF ? "" : "none" }}
              >
                <div className="flex items-start justify-between">
                  <div className="text-left space-y-1">
                    <h1 className="text-3xl font-extrabold uppercase tracking-widest text-slate-900 font-sans">
                      {company?.name || "LANDMARK STORES"}
                    </h1>
                    <p className="text-xs font-medium text-slate-600">
                      Operations &amp; Financial Analytics Intelligence Hub
                    </p>
                  </div>
                  <div className="text-right text-[10px] text-slate-500 font-mono space-y-0.5">
                    <p className="font-bold text-slate-700">
                      {company?.primary_address || "Headquarters"}
                    </p>
                    <p>PIN/TIN: {company?.tax_id || "—"}</p>
                    <p>Email: {company?.email || "info@faharinexus.com"}</p>
                    <p>Tel: {company?.phone_number || "—"}</p>
                  </div>
                </div>
                <div className="flex justify-between items-center text-[9px] uppercase tracking-wider text-slate-500 font-bold bg-slate-100 p-2 rounded">
                  <span>Audit Stream: {reportData?.report_name || "General Ledger Report"}</span>
                  <span>
                    Branch:{" "}
                    {branches?.find((b: any) => b.id === Number(branchId))?.name || "All Branches"}
                  </span>
                  <span>
                    Staff: {profile?.user?.first_name || "Administrator"}{" "}
                    {profile?.user?.last_name || ""}
                  </span>
                  <span>
                    Date: {new Date().toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}
                  </span>
                </div>
              </div>

              <CardHeader className="border-b border-slate-100 bg-slate-50/50 px-6 py-4">
                <CardTitle className="text-sm font-black text-slate-900">
                  {reportData?.report_name || "System Report Data"}
                </CardTitle>
                <CardDescription className="text-xs text-slate-500 font-medium">
                  Dynamic auditing spreadsheet for {activeTab.replace(/_/g, " ")}
                </CardDescription>
              </CardHeader>

              <CardContent className="p-0">
                {loadingReport ? (
                  <div className="h-96 flex flex-col items-center justify-center gap-3">
                    <Loader2 className="size-7 animate-spin text-indigo-600" />
                    <p className="text-xs text-slate-400 font-semibold">
                      Compiling multi-warehouse database records...
                    </p>
                  </div>
                ) : (
                  <div
                    className={cn(
                      "relative",
                      isGeneratingPDF
                        ? "overflow-visible"
                        : "overflow-x-auto overflow-y-auto max-h-[calc(100vh-320px)]"
                    )}
                  >
                    <Table>
                      <TableHeader className="sticky top-0 z-10 bg-slate-50/95 backdrop-blur-xs border-b border-slate-200/80">
                        <TableRow className="hover:bg-transparent border-slate-100">
                          {reportData?.data && reportData.data.length > 0 ? (
                            Object.keys(reportData.data[0]).map((key) => {
                              const isNumeric = [
                                "quantity",
                                "cost_price",
                                "selling_price",
                                "total_value",
                                "total_sales",
                                "total_cost",
                                "total_retail",
                                "unit_cost",
                                "total_valuation",
                                "calculated_unit_cost",
                                "estimated_cost",
                                "tied_capital",
                                "portions_sold",
                                "expected_usage",
                                "actual_usage",
                                "variance",
                                "variance_cost",
                                "total_loss_value",
                              ].includes(key.toLowerCase());
                              return (
                                <TableHead
                                  key={key}
                                  className={cn(
                                    "text-[10px] uppercase tracking-wider font-black h-11 text-slate-400 px-4",
                                    isNumeric ? "text-right" : "text-left"
                                  )}
                                >
                                  {key.replace(/_/g, " ")}
                                </TableHead>
                              );
                            })
                          ) : (
                            <TableHead className="text-left text-[10px] uppercase tracking-wider font-black h-11 text-slate-400 px-6">
                              Report Output
                            </TableHead>
                          )}
                        </TableRow>
                      </TableHeader>
                      <TableBody className="divide-y divide-slate-100">
                        {reportData?.data && reportData.data.length > 0 ? (
                          reportData.data.map((row: any, rIdx: number) => (
                            <TableRow
                              key={rIdx}
                              className="border-slate-100 hover:bg-slate-50/70 transition-colors"
                            >
                              {Object.entries(row).map(([key, val]: [string, any], cIdx: number) => {
                                const isNumeric = [
                                  "quantity",
                                  "cost_price",
                                  "selling_price",
                                  "total_value",
                                  "total_sales",
                                  "total_cost",
                                  "total_retail",
                                  "unit_cost",
                                  "total_valuation",
                                  "calculated_unit_cost",
                                  "estimated_cost",
                                  "estimated_value",
                                  "subtotal",
                                  "tax_amount",
                                  "total",
                                  "amount_paid",
                                  "balance_due",
                                  "days_overdue",
                                  "followups_count",
                                  "tied_capital",
                                  "portions_sold",
                                  "expected_usage",
                                  "actual_usage",
                                  "variance",
                                  "variance_cost",
                                  "total_loss_value",
                                ].includes(key.toLowerCase());

                                return (
                                  <TableCell
                                    key={cIdx}
                                    className={cn(
                                      "text-xs font-sans px-4 py-3 text-slate-800",
                                      isNumeric ? "text-right font-mono font-semibold" : "text-left"
                                    )}
                                  >
                                    {isNumeric ? (
                                      ["price", "value", "cost", "sales", "valuation", "capital", "subtotal", "tax_amount", "total", "amount_paid", "balance_due"].some(
                                        (x) => key.toLowerCase().includes(x)
                                      ) ? (
                                        <span
                                          className={cn(
                                            "font-bold tabular-nums",
                                            key.toLowerCase().includes("variance_cost") && Number(val) > 0
                                              ? "text-rose-600"
                                              : "text-emerald-700"
                                          )}
                                        >
                                          {formatKES(Number(val))}
                                        </span>
                                      ) : (
                                        Number(val).toLocaleString()
                                      )
                                    ) : key.toLowerCase() === "product_type" ? (
                                      <Badge
                                        variant="outline"
                                        className={cn(
                                          "text-[10px] font-bold px-2 py-0.5 rounded-md",
                                          val === "menu_item"
                                            ? "bg-amber-50 text-amber-700 border-amber-200"
                                            : val === "raw_material"
                                              ? "bg-sky-50 text-sky-700 border-sky-200"
                                              : val === "service"
                                                ? "bg-purple-50 text-purple-700 border-purple-200"
                                                : "bg-emerald-50 text-emerald-700 border-emerald-200"
                                        )}
                                      >
                                        {val === "menu_item"
                                          ? "Prepared"
                                          : val === "raw_material"
                                            ? "Ingredient"
                                            : val === "service"
                                              ? "Service"
                                              : "Retail"}
                                      </Badge>
                                    ) : key.toLowerCase() === "expiry_status" ? (
                                      <Badge
                                        variant="outline"
                                        className={cn(
                                          "text-[10px] font-bold px-2 py-0.5 rounded-md",
                                          val === "Expired"
                                            ? "bg-rose-50 text-rose-700 border-rose-200"
                                            : String(val).includes("Near")
                                              ? "bg-amber-50 text-amber-700 border-amber-200"
                                              : String(val).includes("Approaching")
                                                ? "bg-orange-50 text-orange-700 border-orange-200"
                                                : "bg-emerald-50 text-emerald-700 border-emerald-200"
                                        )}
                                      >
                                        {val}
                                      </Badge>
                                    ) : key.toLowerCase().includes("date") &&
                                      typeof val === "string" &&
                                      val.includes("-") ? (
                                      formatReportDate(val)
                                    ) : (
                                      String(val)
                                    )}
                                  </TableCell>
                                );
                              })}
                            </TableRow>
                          ))
                        ) : (
                          <TableRow>
                            <TableCell colSpan={10} className="text-center py-20">
                              <CheckCircle2 className="size-10 text-emerald-500/40 mx-auto mb-2.5" />
                              <p className="text-sm font-bold text-slate-700">
                                Auditing Check Completed
                              </p>
                              <p className="text-xs text-slate-400 mt-0.5">
                                No outstanding discrepancies or entries matched for this context.
                              </p>
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>

              {/* Dynamic Reusable Premium Corporate Print Footer */}
              <div
                className="pt-4 mt-6 border-t border-slate-300 text-center text-[9px] uppercase tracking-widest text-slate-400 bg-slate-50 p-3 rounded-b"
                style={{ display: isGeneratingPDF ? "" : "none" }}
              >
                This document is a system-generated official audit compiled by{" "}
                {company?.name || "FAHARI NEXUS ERP"}. Confidential &amp; Proprietary.
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
