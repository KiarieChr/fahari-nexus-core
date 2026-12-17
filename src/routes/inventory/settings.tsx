import { useState, useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Save,
  Loader2,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Zap,
  ShieldCheck,
  Boxes,
  Store,
  Wine,
  Utensils,
  Volume2,
} from "lucide-react";
import { toast } from "sonner";
import {
  useInventorySettings,
  useUpdateInventorySettings,
  useCompany,
  useUpdateCompany,
} from "@/lib/api-hooks";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { playAlertSound } from "@/lib/utils";

export const Route = createFileRoute("/inventory/settings")({
  head: () => ({
    meta: [
      { title: "Inventory Settings — Fahari Nexus" },
      { name: "description", content: "Configure stock control, thresholds and automation." },
    ],
  }),
  component: InventorySettingsPage,
});

function InventorySettingsPage() {
  const { data: settings, isLoading } = useInventorySettings();
  const updateSettings = useUpdateInventorySettings();
  const { data: company } = useCompany();
  const updateCompany = useUpdateCompany();

  const [form, setForm] = useState<any>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (settings) {
      setForm(settings);
    }
  }, [settings]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateSettings.mutateAsync(form);
      toast.success("Inventory settings updated successfully!");
      setIsSuccess(true);
      setTimeout(() => setIsSuccess(false), 3000);
    } catch (err: any) {
      const msg = err.response?.data?.error || "Failed to update settings";
      toast.error(msg);
      setErrorMsg(msg);
      setTimeout(() => setErrorMsg(null), 5000);
    }
  };

  if (isLoading || !form) {
    return (
      <div className="min-h-screen bg-[#f1f5f9] flex flex-col items-center justify-center gap-3 text-slate-400 font-sans">
        <Loader2 className="size-8 animate-spin text-indigo-600" />
        <p className="text-xs font-semibold">Loading inventory configuration...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f1f5f9] p-4 sm:p-6 md:p-8 font-sans animate-in fade-in duration-300">
      <div className="max-w-6xl mx-auto space-y-6 pb-16">
        {/* Header Card */}
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="size-12 rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center shrink-0">
              <Boxes className="size-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100">
                  Configuration · Control
                </span>
                <span className="text-xs text-slate-400 font-semibold">• Stock &amp; Terminals</span>
              </div>
              <h1 className="text-2xl font-black text-slate-900 tracking-tight mt-0.5">
                Inventory Settings
              </h1>
              <p className="text-xs text-slate-500 font-medium">
                Tailor stock management automation, POS section modes, and alert thresholds.
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {isSuccess && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center gap-3 animate-in fade-in slide-in-from-top-2">
              <CheckCircle2 className="size-5 shrink-0" />
              <p className="text-xs font-bold">Inventory settings updated successfully!</p>
            </div>
          )}

          {errorMsg && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 flex items-center gap-3 animate-in fade-in slide-in-from-top-2">
              <XCircle className="size-5 shrink-0" />
              <p className="text-xs font-bold">{errorMsg}</p>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Automation & Logic */}
            <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-6 shadow-2xs space-y-5">
              <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                <div className="size-9 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center">
                  <RefreshCw className="size-4" />
                </div>
                <div>
                  <h2 className="text-sm font-black text-slate-900">Automation &amp; Logic</h2>
                  <p className="text-[11px] text-slate-400 font-medium">
                    Configure how the system handles stock movements automatically
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="space-y-0.5">
                    <Label className="text-xs font-bold text-slate-800">Auto-Update on Sale</Label>
                    <p className="text-[11px] text-slate-400">
                      Deduct stock immediately when a POS sale is finalized
                    </p>
                  </div>
                  <Switch
                    checked={form.auto_update_stock_on_sale}
                    onCheckedChange={(v) => setForm({ ...form, auto_update_stock_on_sale: v })}
                  />
                </div>
                <Separator className="bg-slate-100" />

                <div className="flex items-center justify-between gap-4">
                  <div className="space-y-0.5">
                    <Label className="text-xs font-bold text-slate-800">Auto-Update on Purchase</Label>
                    <p className="text-[11px] text-slate-400">
                      Increase stock automatically when purchase orders are marked received
                    </p>
                  </div>
                  <Switch
                    checked={form.auto_update_stock_on_purchase}
                    onCheckedChange={(v) => setForm({ ...form, auto_update_stock_on_purchase: v })}
                  />
                </div>
                <Separator className="bg-slate-100" />

                <div className="flex items-center justify-between gap-4">
                  <div className="space-y-0.5">
                    <Label className="text-xs font-bold text-emerald-700">Simplified Stock-In</Label>
                    <p className="text-[11px] text-slate-400">
                      Allow quick stock entry bypassing the full GRN/Inspection workflow
                    </p>
                  </div>
                  <Switch
                    checked={form.enable_simple_stockin}
                    onCheckedChange={(v) => setForm({ ...form, enable_simple_stockin: v })}
                  />
                </div>
                <Separator className="bg-slate-100" />

                <div className="flex items-center justify-between gap-4">
                  <div className="space-y-0.5">
                    <Label className="text-xs font-bold text-rose-600">Allow Negative Inventory</Label>
                    <p className="text-[11px] text-slate-400">
                      Permit sales even if the system records 0 stock (Not Recommended)
                    </p>
                  </div>
                  <Switch
                    checked={form.allow_negative_inventory}
                    onCheckedChange={(v) => setForm({ ...form, allow_negative_inventory: v })}
                  />
                </div>
              </div>
            </div>

            {/* POS Section Access */}
            <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-6 shadow-2xs space-y-5">
              <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                <div className="size-9 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center">
                  <Store className="size-4" />
                </div>
                <div>
                  <h2 className="text-sm font-black text-slate-900">POS Section Access</h2>
                  <p className="text-[11px] text-slate-400 font-medium">
                    Enable or disable specialized POS terminals
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="space-y-0.5">
                    <Label className="text-xs font-bold text-slate-800 flex items-center gap-2">
                      <Store className="size-3.5 text-emerald-600" />
                      Retail &amp; POS Mode
                    </Label>
                    <p className="text-[11px] text-slate-400">
                      Enable standard shop B2C checkout and barcode terminal
                    </p>
                  </div>
                  <Switch
                    checked={company?.enable_retail_mode}
                    onCheckedChange={async (v) => {
                      await updateCompany.mutateAsync({ ...company, enable_retail_mode: v });
                    }}
                  />
                </div>
                <Separator className="bg-slate-100" />

                <div className="flex items-center justify-between gap-4">
                  <div className="space-y-0.5">
                    <Label className="text-xs font-bold text-slate-800 flex items-center gap-2">
                      <ShieldCheck className="size-3.5 text-blue-600" />
                      Wholesale &amp; B2B Mode
                    </Label>
                    <p className="text-[11px] text-slate-400">
                      Enable bulk sales, tier pricing, and customer credit ledger
                    </p>
                  </div>
                  <Switch
                    checked={company?.enable_wholesale_mode}
                    onCheckedChange={async (v) => {
                      await updateCompany.mutateAsync({ ...company, enable_wholesale_mode: v });
                    }}
                  />
                </div>
                <Separator className="bg-slate-100" />

                <div className="flex items-center justify-between gap-4">
                  <div className="space-y-0.5">
                    <Label className="text-xs font-bold text-slate-800 flex items-center gap-2">
                      <Utensils className="size-3.5 text-amber-600" />
                      Restaurant Mode
                    </Label>
                    <p className="text-[11px] text-slate-400">
                      Enable kitchen tickets, table management, and dining sessions
                    </p>
                  </div>
                  <Switch
                    checked={company?.enable_restaurant_mode}
                    onCheckedChange={async (v) => {
                      await updateCompany.mutateAsync({ ...company, enable_restaurant_mode: v });
                    }}
                  />
                </div>
                <Separator className="bg-slate-100" />

                <div className="flex items-center justify-between gap-4">
                  <div className="space-y-0.5">
                    <Label className="text-xs font-bold text-slate-800 flex items-center gap-2">
                      <Wine className="size-3.5 text-purple-600" />
                      Bar &amp; Drinks Mode
                    </Label>
                    <p className="text-[11px] text-slate-400">
                      Enable beverage-specific menus and counter service terminal
                    </p>
                  </div>
                  <Switch
                    checked={company?.enable_bar_mode}
                    onCheckedChange={async (v) => {
                      await updateCompany.mutateAsync({ ...company, enable_bar_mode: v });
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Alerts & Thresholds */}
            <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-6 shadow-2xs space-y-5">
              <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                <div className="size-9 rounded-xl bg-amber-50 text-amber-600 border border-amber-100 flex items-center justify-center">
                  <AlertTriangle className="size-4" />
                </div>
                <div>
                  <h2 className="text-sm font-black text-slate-900">Alerts &amp; Thresholds</h2>
                  <p className="text-[11px] text-slate-400 font-medium">
                    Define limits for low stock and expiry notifications
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                      Default Reorder Point
                    </Label>
                    <Input
                      type="number"
                      value={form.default_reorder_point}
                      onChange={(e) =>
                        setForm({ ...form, default_reorder_point: Number(e.target.value) })
                      }
                      className="bg-slate-50 border-slate-200 rounded-xl h-10 text-xs font-bold text-slate-900"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                      Default Reorder Qty
                    </Label>
                    <Input
                      type="number"
                      value={form.default_reorder_quantity}
                      onChange={(e) =>
                        setForm({ ...form, default_reorder_quantity: Number(e.target.value) })
                      }
                      className="bg-slate-50 border-slate-200 rounded-xl h-10 text-xs font-bold text-slate-900"
                    />
                  </div>
                </div>

                <Separator className="bg-slate-100" />

                <div className="space-y-1.5">
                  <Label className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                    Expiry Alert Threshold (Days)
                  </Label>
                  <div className="flex items-center gap-3">
                    <Input
                      type="number"
                      value={form.expiry_alert_days}
                      onChange={(e) =>
                        setForm({ ...form, expiry_alert_days: Number(e.target.value) })
                      }
                      className="bg-slate-50 border-slate-200 rounded-xl h-10 w-24 text-xs font-bold text-slate-900"
                    />
                    <p className="text-[11px] text-slate-400 leading-tight">
                      Notify when items are within this many days of expiring
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[10px] font-black uppercase tracking-wider text-rose-600">
                    Critical Expiry Warning (Days)
                  </Label>
                  <div className="flex items-center gap-3">
                    <Input
                      type="number"
                      value={form.critical_expiry_days}
                      onChange={(e) =>
                        setForm({ ...form, critical_expiry_days: Number(e.target.value) })
                      }
                      className="bg-rose-50 border-rose-200 rounded-xl h-10 w-24 text-xs font-bold text-rose-700"
                    />
                    <p className="text-[11px] text-slate-400 leading-tight">
                      High-priority alerts for imminent expiration
                    </p>
                  </div>
                </div>

                <Separator className="bg-slate-100" />

                <div className="space-y-1.5">
                  <Label className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                    Notification Sound Effect
                  </Label>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <Select
                      value={form.alert_sound || "chime"}
                      onValueChange={(v) => {
                        setForm({ ...form, alert_sound: v });
                        playAlertSound(v);
                      }}
                    >
                      <SelectTrigger className="bg-slate-50 border-slate-200 w-48 h-10 rounded-xl text-xs font-semibold text-slate-900">
                        <SelectValue placeholder="Select Sound" />
                      </SelectTrigger>
                      <SelectContent className="bg-white border-slate-200 text-slate-900 shadow-xl rounded-xl">
                        <SelectItem value="off">Mute / None</SelectItem>
                        <SelectItem value="chime">Classic Chime</SelectItem>
                        <SelectItem value="bell">Reception Bell</SelectItem>
                        <SelectItem value="beep">Digital Beep</SelectItem>
                        <SelectItem value="ping">Modern Ping</SelectItem>
                        <SelectItem value="swoosh">Subtle Swoosh</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() => playAlertSound(form.alert_sound || "chime")}
                      disabled={!form.alert_sound || form.alert_sound === "off"}
                      className="h-10 w-10 rounded-xl border-slate-200 bg-white hover:bg-slate-50 text-indigo-600 cursor-pointer"
                      title="Preview sound"
                    >
                      <Volume2 className="size-4" />
                    </Button>
                    <p className="text-[11px] text-slate-400 leading-tight">
                      Audio cue on stock &amp; expiry warnings
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Batch & Audit */}
            <div className="space-y-6">
              {/* Batch & Tracking */}
              <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-6 shadow-2xs space-y-5">
                <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                  <div className="size-9 rounded-xl bg-purple-50 text-purple-600 border border-purple-100 flex items-center justify-center">
                    <Zap className="size-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-black text-slate-900">Batch &amp; Tracking</h2>
                    <p className="text-[11px] text-slate-400 font-medium">
                      Advanced lot tracking and serialization configuration
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <div className="space-y-0.5">
                      <Label className="text-xs font-bold text-slate-800">Auto-Generate Batches</Label>
                      <p className="text-[11px] text-slate-400">
                        Automatically create batch IDs for incoming stock
                      </p>
                    </div>
                    <Switch
                      checked={form.auto_generate_batch_numbers}
                      onCheckedChange={(v) =>
                        setForm({ ...form, auto_generate_batch_numbers: v })
                      }
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                      Batch Format
                    </Label>
                    <Input
                      value={form.batch_number_format}
                      onChange={(e) => setForm({ ...form, batch_number_format: e.target.value })}
                      className="bg-slate-50 border-slate-200 rounded-xl h-10 font-mono text-xs font-semibold text-slate-900"
                    />
                    <p className="text-[10px] text-slate-400 font-mono">
                      Tokens: {"{product}, {date}, {seq}, {random}"}
                    </p>
                  </div>

                  <Separator className="bg-slate-100" />

                  <div className="flex items-center justify-between gap-4">
                    <div className="space-y-0.5">
                      <Label className="text-xs font-bold text-slate-800">Strict Expiry Tracking</Label>
                      <p className="text-[11px] text-slate-400">
                        Require batch IDs for all products with expiry monitoring enabled
                      </p>
                    </div>
                    <Switch
                      checked={form.require_batch_for_expiry_items}
                      onCheckedChange={(v) =>
                        setForm({ ...form, require_batch_for_expiry_items: v })
                      }
                    />
                  </div>
                </div>
              </div>

              {/* Audit & Compliance */}
              <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-6 shadow-2xs space-y-5">
                <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                  <div className="size-9 rounded-xl bg-blue-50 text-blue-600 border border-blue-100 flex items-center justify-center">
                    <ShieldCheck className="size-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-black text-slate-900">Audit &amp; Compliance</h2>
                    <p className="text-[11px] text-slate-400 font-medium">
                      Security and financial controls for inventory integrity
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                      Inventory Costing Method
                    </Label>
                    <Select
                      value={form.costing_method}
                      onValueChange={(v) => setForm({ ...form, costing_method: v })}
                    >
                      <SelectTrigger className="bg-slate-50 border-slate-200 h-10 rounded-xl text-xs font-semibold text-slate-900">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-white border-slate-200 text-slate-900 shadow-xl rounded-xl">
                        <SelectItem value="AVERAGE">Weighted Average Cost (WAC)</SelectItem>
                        <SelectItem value="FIFO">First In, First Out (FIFO)</SelectItem>
                        <SelectItem value="LIFO">Last In, First Out (LIFO)</SelectItem>
                        <SelectItem value="STANDARD">Standard Costing</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <Separator className="bg-slate-100" />

                  <div className="flex items-center justify-between gap-4">
                    <div className="space-y-0.5">
                      <Label className="text-xs font-bold text-slate-800">Stock Take Approval</Label>
                      <p className="text-[11px] text-slate-400">
                        Require manager approval for all physical count adjustments
                      </p>
                    </div>
                    <Switch
                      checked={form.require_stock_take_approval}
                      onCheckedChange={(v) =>
                        setForm({ ...form, require_stock_take_approval: v })
                      }
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                      Variance Warning Threshold (%)
                    </Label>
                    <div className="flex items-center gap-3">
                      <Input
                        type="number"
                        value={form.stock_take_variance_threshold}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            stock_take_variance_threshold: Number(e.target.value),
                          })
                        }
                        className="bg-slate-50 border-slate-200 rounded-xl h-10 w-24 text-xs font-bold text-slate-900"
                      />
                      <p className="text-[11px] text-slate-400 leading-tight">
                        Flag adjustments that exceed this percentage of total stock
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <Button
              type="submit"
              disabled={updateSettings.isPending}
              className="h-11 px-8 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-2 shadow-2xs cursor-pointer"
            >
              {updateSettings.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Save className="size-4" />
              )}
              Deploy Configuration
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
