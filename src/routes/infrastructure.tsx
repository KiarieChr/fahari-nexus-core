import React, { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Cpu,
  Wifi,
  WifiOff,
  Zap,
  Wind,
  AlertTriangle,
  Plus,
  KeyRound,
  Ban,
  Play,
  Sliders,
  History,
  CheckCircle2,
  Clock,
  X,
  Copy,
  ShieldCheck,
  Loader2,
  BarChart3,
  Activity,
  DollarSign,
  Droplets,
  TrendingUp,
  Eye,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import {
  useInfrastructureDashboard,
  useAutomationGateways,
  useCreateGateway,
  useRotateGatewaySecret,
  useRevokeGateway,
  useFacilityDevices,
  useCreateDevice,
  useSendDeviceCommand,
  useAutomationRules,
  useCreateAutomationRule,
  useToggleAutomationRule,
  useAutomationCommands,
  useAutomationLogs,
  useInfrastructureAnalytics,
  useDeviceAnalytics,
} from "@/lib/api-automation";
import { useBranches } from "@/lib/api-hooks";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/infrastructure")({
  head: () => ({ meta: [{ title: "Smart Infrastructure & Automation — Fahari Nexus" }] }),
  component: InfrastructureConsolePage,
});

function InfrastructureConsolePage() {
  const [activeTab, setActiveTab] = useState<"devices" | "analytics" | "gateways" | "rules" | "history">("devices");
  const [deviceTypeFilter, setDeviceTypeFilter] = useState("all");
  const [analyticsDays, setAnalyticsDays] = useState<number>(30);
  const [kwhRate, setKwhRate] = useState<number>(25);
  const [waterRate, setWaterRate] = useState<number>(0.15);
  const [drilldownDeviceId, setDrilldownDeviceId] = useState<number | null>(null);

  const { data: dash } = useInfrastructureDashboard();
  const { data: analyticsData, isLoading: loadingAnalytics } = useInfrastructureAnalytics({
    days: analyticsDays,
    kwh_rate: kwhRate,
    water_rate: waterRate,
  });
  const { data: deviceDrilldown, isLoading: loadingDrilldown } = useDeviceAnalytics(drilldownDeviceId, analyticsDays);
  const { data: gateways = [], isLoading: loadingGw } = useAutomationGateways();
  const { data: devices = [], isLoading: loadingDev } = useFacilityDevices();
  const { data: rules = [] } = useAutomationRules();
  const { data: commands = [] } = useAutomationCommands();
  const { data: logs = [] } = useAutomationLogs();
  const { data: branchesData } = useBranches();
  const branches = Array.isArray(branchesData) ? branchesData : branchesData?.results || [];

  const createGateway = useCreateGateway();
  const rotateSecret = useRotateGatewaySecret();
  const revokeGateway = useRevokeGateway();
  const createDevice = useCreateDevice();
  const sendCommand = useSendDeviceCommand();
  const createRule = useCreateAutomationRule();
  const toggleRule = useToggleAutomationRule();

  const [isGwModal, setIsGwModal] = useState(false);
  const [isDevModal, setIsDevModal] = useState(false);
  const [isRuleModal, setIsRuleModal] = useState(false);
  const [issuedCreds, setIssuedCreds] = useState<{ gateway_identifier: string; raw_secret: string } | null>(null);

  const [gwForm, setGwForm] = useState({ name: "", protocol: "MQTT", branch: "" });
  const [devForm, setDevForm] = useState({
    gateway: "",
    device_name: "",
    external_device_id: "",
    device_type: "hvac",
    location: "",
    capabilities: "set_temperature,turn_on,turn_off",
  });
  const [ruleForm, setRuleForm] = useState({
    name: "",
    trigger_event: "booking_check_in",
    target_device: "",
    action_type: "set_temperature",
    action_payload: '{"target_c": 22}',
    conditions: "{}",
  });

  const filteredDevices = useMemo(
    () => (deviceTypeFilter === "all" ? devices : devices.filter((d: any) => d.device_type === deviceTypeFilter)),
    [devices, deviceTypeFilter]
  );

  const summary = dash?.summary || {
    total_gateways: gateways.length,
    online_gateways: 0,
    total_devices: devices.length,
    online_devices: 0,
    active_alerts: 0,
    pending_commands: 0,
    completed_commands: 0,
  };

  const handleCreateGw = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await createGateway.mutateAsync({
        name: gwForm.name,
        protocol: gwForm.protocol,
        branch: gwForm.branch ? Number(gwForm.branch) : null,
      });
      setIssuedCreds({ gateway_identifier: res.gateway_identifier, raw_secret: res.raw_secret });
      setIsGwModal(false);
      setGwForm({ name: "", protocol: "MQTT", branch: "" });
      toast.success("Edge Gateway registered!");
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Failed to register gateway");
    }
  };

  const handleCreateDev = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const caps = devForm.capabilities
        .split(",")
        .map((c) => c.trim())
        .filter(Boolean);
      await createDevice.mutateAsync({
        gateway: Number(devForm.gateway),
        device_name: devForm.device_name,
        external_device_id: devForm.external_device_id,
        device_type: devForm.device_type,
        location: devForm.location,
        capabilities: caps,
      });
      setIsDevModal(false);
      toast.success("Facility device registered!");
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Failed to register device");
    }
  };

  const handleCreateRule = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createRule.mutateAsync({
        name: ruleForm.name,
        trigger_event: ruleForm.trigger_event,
        target_device: ruleForm.target_device ? Number(ruleForm.target_device) : null,
        action_type: ruleForm.action_type,
        action_payload: JSON.parse(ruleForm.action_payload || "{}"),
        conditions: JSON.parse(ruleForm.conditions || "{}"),
      });
      setIsRuleModal(false);
      toast.success("Automation rule created!");
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Invalid JSON or rule fields");
    }
  };

  return (
    <div className="min-h-screen bg-[#f1f5f9] p-4 sm:p-6 lg:p-8 font-sans text-slate-800">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="size-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center shadow-md shrink-0">
              <Cpu className="size-6 text-indigo-400" />
            </div>
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                Smart Infrastructure &amp; IoT
              </span>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mt-1">
                Building &amp; Facility Automation
              </h1>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Monitor HVAC, ventilation, elevators, cold-room sensors, and smart meters via Edge Gateways.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setIsGwModal(true)}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="size-3.5 text-indigo-600" /> Register Gateway
            </button>
            <button
              type="button"
              onClick={() => setIsDevModal(true)}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="size-3.5 text-emerald-600" /> Add Device
            </button>
            <button
              type="button"
              onClick={() => setIsRuleModal(true)}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Sliders className="size-3.5" /> New Rule
            </button>
          </div>
        </div>

        {/* One-time Gateway Credential Banner */}
        {issuedCreds && (
          <div className="bg-slate-900 text-white rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-indigo-500/40">
            <div>
              <div className="flex items-center gap-2 text-xs font-black text-emerald-400 uppercase tracking-wider">
                <ShieldCheck className="size-4" /> Save Edge Gateway Credentials (Shown Once)
              </div>
              <p className="text-xs text-slate-300 mt-1 font-mono">
                X-Gateway-Identifier: <strong className="text-white">{issuedCreds.gateway_identifier}</strong> • X-Gateway-Secret:{" "}
                <strong className="text-amber-300">{issuedCreds.raw_secret}</strong>
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(
                    `X-Gateway-Identifier=${issuedCreds.gateway_identifier}\nX-Gateway-Secret=${issuedCreds.raw_secret}`
                  );
                  toast.success("Copied credentials to clipboard");
                }}
                className="px-3 py-1.5 rounded-xl bg-indigo-600 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Copy className="size-3.5" /> Copy
              </button>
              <button type="button" onClick={() => setIssuedCreds(null)} className="p-1.5 rounded-xl bg-white/10 cursor-pointer">
                <X className="size-4" />
              </button>
            </div>
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex items-center gap-3.5">
            <div className="size-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center"><Wifi className="size-5" /></div>
            <div><p className="text-[10px] font-bold uppercase text-slate-400">Online Gateways</p><p className="text-xl font-black text-slate-900">{summary.online_gateways} / {summary.total_gateways}</p></div>
          </div>
          <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex items-center gap-3.5">
            <div className="size-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center"><Wind className="size-5" /></div>
            <div><p className="text-[10px] font-bold uppercase text-slate-400">Online Devices</p><p className="text-xl font-black text-slate-900">{summary.online_devices} / {summary.total_devices}</p></div>
          </div>
          <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex items-center gap-3.5">
            <div className="size-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center"><AlertTriangle className="size-5" /></div>
            <div><p className="text-[10px] font-bold uppercase text-slate-400">Maintenance Alerts</p><p className="text-xl font-black text-slate-900">{summary.active_alerts}</p></div>
          </div>
          <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex items-center gap-3.5">
            <div className="size-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center"><Zap className="size-5" /></div>
            <div><p className="text-[10px] font-bold uppercase text-slate-400">Commands Executed</p><p className="text-xl font-black text-slate-900">{summary.completed_commands} ({summary.pending_commands} queued)</p></div>
          </div>
        </div>

        {/* Tabs */}
        <div className="inline-flex bg-white border border-slate-200/90 p-1 rounded-2xl shadow-2xs gap-1 flex-wrap">
          {[
            { id: "devices", label: `Devices (${devices.length})` },
            { id: "analytics", label: "Analytics & Costs" },
            { id: "gateways", label: `Edge Gateways (${gateways.length})` },
            { id: "rules", label: `Automation Rules (${rules.length})` },
            { id: "history", label: `Command & Audit Log (${commands.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id as any)}
              className={cn(
                "px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer",
                activeTab === t.id ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        {activeTab === "devices" && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 flex-wrap">
              {["all", "hvac", "ventilation", "elevator", "cold_room_sensor", "smart_lock", "electricity_meter"].map((dt) => (
                <button
                  key={dt}
                  type="button"
                  onClick={() => setDeviceTypeFilter(dt)}
                  className={cn(
                    "px-3 py-1.5 rounded-xl text-xs font-bold border capitalize cursor-pointer",
                    deviceTypeFilter === dt ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-600 border-slate-200"
                  )}
                >
                  {dt.replace("_", " ")}
                </button>
              ))}
            </div>

            {loadingDev ? (
              <div className="p-12 text-center"><Loader2 className="size-6 animate-spin mx-auto text-indigo-600" /></div>
            ) : filteredDevices.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-xs text-slate-400">
                No facility devices registered yet. Register an Edge Gateway first, then add devices.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredDevices.map((d: any) => (
                  <div key={d.id} className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-[10px] font-bold uppercase text-slate-400">{d.device_type.replace("_", " ")}</span>
                          <h3 className="text-sm font-black text-slate-900">{d.device_name}</h3>
                          <p className="text-[11px] text-slate-500">{d.location || d.gateway_name} • <span className="font-mono">{d.external_device_id}</span></p>
                        </div>
                        <span className={cn(
                          "px-2 py-0.5 rounded-full text-[10px] font-bold border",
                          d.is_online ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-slate-100 text-slate-500 border-slate-200"
                        )}>
                          {d.is_online ? "Online" : "Offline"}
                        </span>
                      </div>

                      {d.maintenance_alert_active && (
                        <div className="mt-2 px-2.5 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-bold flex items-center gap-1.5">
                          <AlertTriangle className="size-3.5" /> Fault / Threshold Alert Active
                        </div>
                      )}

                      {d.current_state && Object.keys(d.current_state).length > 0 && (
                        <div className="mt-3 p-2.5 rounded-xl bg-slate-50 border border-slate-200/70 text-[11px] font-mono text-slate-700 flex flex-wrap gap-2">
                          {Object.entries(d.current_state).map(([k, v]) => (
                            <span key={k} className="bg-white px-2 py-0.5 rounded border border-slate-200">
                              {k}: <strong>{String(v)}</strong>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-1.5 pt-2 border-t border-slate-100">
                      <div className="flex flex-wrap gap-1.5">
                        {Array.isArray(d.capabilities) &&
                          d.capabilities.map((cap: string) => (
                            <button
                              key={cap}
                              type="button"
                              onClick={async () => {
                                try {
                                  await sendCommand.mutateAsync({ deviceId: d.id, command_type: cap });
                                  toast.success(`Queued '${cap}' for ${d.device_name}`);
                                } catch (err: any) {
                                  toast.error(err?.response?.data?.[0] || err?.response?.data?.detail || "Command rejected");
                                }
                              }}
                              className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-bold hover:bg-indigo-100 inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Play className="size-2.5" /> {cap.replace("_", " ")}
                            </button>
                          ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => setDrilldownDeviceId(d.id)}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 border border-slate-200 text-[11px] font-bold hover:bg-slate-200 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <BarChart3 className="size-3" /> Analytics
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "analytics" && (
          <div className="space-y-5">
            {/* Tariff & Period Controls */}
            <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase text-slate-400">Window:</span>
                {[7, 30, 90].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setAnalyticsDays(d)}
                    className={cn(
                      "px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer",
                      analyticsDays === d ? "bg-slate-900 text-white border-slate-900" : "bg-slate-50 text-slate-600 border-slate-200"
                    )}
                  >
                    {d} Days
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-4 flex-wrap text-xs">
                <label className="flex items-center gap-1.5 font-bold text-slate-600">
                  <span>Electricity (KES/kWh):</span>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={kwhRate}
                    onChange={(e) => setKwhRate(Number(e.target.value || 0))}
                    className="w-20 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 font-mono font-bold text-slate-900"
                  />
                </label>
                <label className="flex items-center gap-1.5 font-bold text-slate-600">
                  <span>Water (KES/L):</span>
                  <input
                    type="number"
                    step="0.05"
                    min="0"
                    value={waterRate}
                    onChange={(e) => setWaterRate(Number(e.target.value || 0))}
                    className="w-20 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 font-mono font-bold text-slate-900"
                  />
                </label>
              </div>
            </div>

            {loadingAnalytics ? (
              <div className="p-12 text-center"><Loader2 className="size-6 animate-spin mx-auto text-indigo-600" /></div>
            ) : (
              <>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex items-center gap-3.5">
                    <div className="size-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center"><Zap className="size-5" /></div>
                    <div>
                      <p className="text-[10px] font-bold uppercase text-slate-400">Est. Electricity Cost</p>
                      <p className="text-lg font-black text-slate-900">
                        {analyticsData?.currency || "KES"} {Number(analyticsData?.summary?.estimated_electricity_cost || 0).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex items-center gap-3.5">
                    <div className="size-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center"><Droplets className="size-5" /></div>
                    <div>
                      <p className="text-[10px] font-bold uppercase text-slate-400">Est. Water Cost</p>
                      <p className="text-lg font-black text-slate-900">
                        {analyticsData?.currency || "KES"} {Number(analyticsData?.summary?.estimated_water_cost || 0).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex items-center gap-3.5">
                    <div className="size-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center"><DollarSign className="size-5" /></div>
                    <div>
                      <p className="text-[10px] font-bold uppercase text-slate-400">Total Est. Utility Cost</p>
                      <p className="text-lg font-black text-slate-900">
                        {analyticsData?.currency || "KES"} {Number(analyticsData?.summary?.total_estimated_cost || 0).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex items-center gap-3.5">
                    <div className="size-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center"><Activity className="size-5" /></div>
                    <div>
                      <p className="text-[10px] font-bold uppercase text-slate-400">Telemetry Readings</p>
                      <p className="text-lg font-black text-slate-900">{Number(analyticsData?.summary?.total_readings || 0).toLocaleString()}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-white border border-slate-200/90 rounded-2xl shadow-2xs overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase text-slate-400">
                      <tr>
                        <th className="py-3 px-4">Device</th>
                        <th className="py-3 px-4">Category</th>
                        <th className="py-3 px-4">Location</th>
                        <th className="py-3 px-4 text-right">Readings</th>
                        <th className="py-3 px-4 text-right">Est. Cost ({analyticsData?.currency || "KES"})</th>
                        <th className="py-3 px-4 text-right">Status</th>
                        <th className="py-3 px-4 text-right">Drilldown</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(analyticsData?.devices || []).length === 0 ? (
                        <tr><td colSpan={7} className="py-10 text-center text-slate-400">No device telemetry recorded in this window.</td></tr>
                      ) : (
                        (analyticsData?.devices || []).map((row: any) => (
                          <tr key={row.id} className="hover:bg-slate-50/70">
                            <td className="py-3 px-4 font-bold text-slate-900">{row.device_name}</td>
                            <td className="py-3 px-4 capitalize text-slate-600">{String(row.device_type || "").replace(/_/g, " ")}</td>
                            <td className="py-3 px-4 text-slate-500">{row.location || "—"}</td>
                            <td className="py-3 px-4 text-right font-mono">{row.reading_count}</td>
                            <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                              {Number(row.estimated_cost || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </td>
                            <td className="py-3 px-4 text-right">
                              <span className={cn(
                                "px-2 py-0.5 rounded-full text-[10px] font-bold border",
                                row.is_online ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-slate-100 text-slate-500 border-slate-200"
                              )}>
                                {row.is_online ? "Online" : "Offline"}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right">
                              <button
                                type="button"
                                onClick={() => setDrilldownDeviceId(row.id)}
                                className="px-3 py-1 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-bold hover:bg-indigo-100 inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Eye className="size-3" /> Drill Down
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === "gateways" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {loadingGw ? (
              <div className="col-span-full p-12 text-center"><Loader2 className="size-6 animate-spin mx-auto text-indigo-600" /></div>
            ) : gateways.length === 0 ? (
              <div className="col-span-full bg-white border border-slate-200 rounded-2xl p-12 text-center text-xs text-slate-400">
                No Edge Gateways registered yet.
              </div>
            ) : (
              gateways.map((g: any) => (
                <div key={g.id} className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-sm font-black text-slate-900">{g.name}</h3>
                      <p className="text-[11px] font-mono text-slate-500">{g.gateway_identifier} • {g.protocol} • {g.device_count} devices</p>
                    </div>
                    <span className={cn(
                      "px-2.5 py-0.5 rounded-full text-[10px] font-bold border uppercase",
                      g.status === "online" ? "bg-emerald-50 text-emerald-700 border-emerald-200" :
                      g.status === "revoked" ? "bg-rose-50 text-rose-700 border-rose-200" :
                      "bg-slate-100 text-slate-600 border-slate-200"
                    )}>
                      {g.status}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await rotateSecret.mutateAsync(g.id);
                        setIssuedCreds({ gateway_identifier: res.gateway_identifier, raw_secret: res.raw_secret });
                        toast.success("Secret rotated");
                      }}
                      className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <KeyRound className="size-3" /> Rotate Secret
                    </button>
                    {g.status !== "revoked" && (
                      <button
                        type="button"
                        onClick={async () => {
                          await revokeGateway.mutateAsync(g.id);
                          toast.success("Gateway revoked");
                        }}
                        className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold hover:bg-rose-100 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Ban className="size-3" /> Revoke
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === "rules" && (
          <div className="bg-white border border-slate-200/90 rounded-2xl shadow-2xs overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase text-slate-400">
                <tr>
                  <th className="py-3 px-4">Rule Name</th>
                  <th className="py-3 px-4">Trigger Event</th>
                  <th className="py-3 px-4">Target Device</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rules.length === 0 ? (
                  <tr><td colSpan={5} className="py-10 text-center text-slate-400">No automation rules configured.</td></tr>
                ) : (
                  rules.map((r: any) => (
                    <tr key={r.id}>
                      <td className="py-3 px-4 font-bold text-slate-900">{r.name}</td>
                      <td className="py-3 px-4 font-mono text-indigo-600">{r.trigger_event}</td>
                      <td className="py-3 px-4">{r.target_device_name || "Dynamic (Context)"}</td>
                      <td className="py-3 px-4 font-mono">{r.action_type || "Alert Only"}</td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => toggleRule.mutate(r.id)}
                          className={cn(
                            "px-2.5 py-1 rounded-full text-[10px] font-bold border cursor-pointer",
                            r.is_active ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-slate-100 text-slate-500 border-slate-200"
                          )}
                        >
                          {r.is_active ? "Active" : "Paused"}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === "history" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs space-y-3">
              <h3 className="text-xs font-black uppercase text-slate-500 flex items-center gap-1.5">
                <Clock className="size-3.5" /> Command Execution Lifecycle
              </h3>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {commands.map((c: any) => (
                  <div key={c.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 text-xs flex items-center justify-between">
                    <div>
                      <span className="font-bold text-slate-900">{c.command_type}</span> → <span className="text-slate-600">{c.device_name}</span>
                      <div className="text-[10px] text-slate-400">{c.initiated_by_username ? `Manual (${c.initiated_by_username})` : "Automated Rule"}</div>
                    </div>
                    <span className={cn(
                      "px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border",
                      c.status === "completed" ? "bg-emerald-50 text-emerald-700 border-emerald-200" :
                      c.status === "failed" || c.status === "expired" ? "bg-rose-50 text-rose-700 border-rose-200" :
                      "bg-amber-50 text-amber-700 border-amber-200"
                    )}>
                      {c.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs space-y-3">
              <h3 className="text-xs font-black uppercase text-slate-500 flex items-center gap-1.5">
                <History className="size-3.5" /> Immutable Automation Audit Log
              </h3>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {logs.map((l: any) => (
                  <div key={l.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black uppercase text-indigo-600">{l.event_type}</span>
                      <span className="text-[10px] text-slate-400">{new Date(l.created_at).toLocaleString()}</span>
                    </div>
                    <p className="text-slate-700 font-medium mt-1">{l.message}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Register Gateway Modal */}
      {isGwModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900">Register On-Site Edge Gateway</h3>
              <button type="button" onClick={() => setIsGwModal(false)} className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"><X className="size-4" /></button>
            </div>
            <form onSubmit={handleCreateGw} className="p-6 space-y-4 text-xs">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase text-slate-400">Gateway Name *</label>
                <input type="text" required value={gwForm.name} onChange={(e) => setGwForm({ ...gwForm, name: e.target.value })} placeholder="Main Building BMS Gateway" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase text-slate-400">Protocol</label>
                  <select value={gwForm.protocol} onChange={(e) => setGwForm({ ...gwForm, protocol: e.target.value })} className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold">
                    <option value="MQTT">MQTT Broker</option>
                    <option value="MODBUS">Modbus TCP/RTU</option>
                    <option value="BACNET">BACnet/IP</option>
                    <option value="KNX">KNX</option>
                    <option value="REST">REST / Webhook</option>
                    <option value="LORAWAN">LoRaWAN</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase text-slate-400">Branch</label>
                  <select value={gwForm.branch} onChange={(e) => setGwForm({ ...gwForm, branch: e.target.value })} className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold">
                    <option value="">All / HQ</option>
                    {branches.map((b: any) => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button type="button" onClick={() => setIsGwModal(false)} className="px-4 py-2 rounded-xl font-bold text-slate-600 hover:bg-slate-100 cursor-pointer">Cancel</button>
                <button type="submit" disabled={createGateway.isPending} className="px-5 py-2 rounded-xl font-bold bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer">Register Gateway</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Device Modal */}
      {isDevModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900">Register Facility Device</h3>
              <button type="button" onClick={() => setIsDevModal(false)} className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"><X className="size-4" /></button>
            </div>
            <form onSubmit={handleCreateDev} className="p-6 space-y-3 text-xs">
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-slate-400">Edge Gateway *</label>
                <select required value={devForm.gateway} onChange={(e) => setDevForm({ ...devForm, gateway: e.target.value })} className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold">
                  <option value="">Select gateway...</option>
                  {gateways.map((g: any) => <option key={g.id} value={g.id}>{g.name} ({g.gateway_identifier})</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-400">Device Name *</label>
                  <input type="text" required value={devForm.device_name} onChange={(e) => setDevForm({ ...devForm, device_name: e.target.value })} placeholder="Kitchen Exhaust Fan" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold" />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-400">External ID *</label>
                  <input type="text" required value={devForm.external_device_id} onChange={(e) => setDevForm({ ...devForm, external_device_id: e.target.value })} placeholder="vent-kitchen-01" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-mono font-bold" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-400">Type</label>
                  <select value={devForm.device_type} onChange={(e) => setDevForm({ ...devForm, device_type: e.target.value })} className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold">
                    <option value="hvac">HVAC Unit</option>
                    <option value="ventilation">Ventilation / Exhaust</option>
                    <option value="elevator">Elevator Monitor</option>
                    <option value="smart_lock">Smart Lock</option>
                    <option value="cold_room_sensor">Cold-Room Sensor</option>
                    <option value="electricity_meter">Electricity Meter</option>
                    <option value="water_meter">Water Meter</option>
                    <option value="power_relay">Power Relay</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-400">Location</label>
                  <input type="text" value={devForm.location} onChange={(e) => setDevForm({ ...devForm, location: e.target.value })} placeholder="Floor 1 Kitchen" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2" />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-slate-400">Capabilities (comma separated)</label>
                <input type="text" value={devForm.capabilities} onChange={(e) => setDevForm({ ...devForm, capabilities: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-mono" />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button type="button" onClick={() => setIsDevModal(false)} className="px-4 py-2 rounded-xl font-bold text-slate-600 hover:bg-slate-100 cursor-pointer">Cancel</button>
                <button type="submit" disabled={createDevice.isPending} className="px-5 py-2 rounded-xl font-bold bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer">Save Device</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Rule Modal */}
      {isRuleModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900">Create Automation Rule</h3>
              <button type="button" onClick={() => setIsRuleModal(false)} className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"><X className="size-4" /></button>
            </div>
            <form onSubmit={handleCreateRule} className="p-6 space-y-3 text-xs">
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-slate-400">Rule Name *</label>
                <input type="text" required value={ruleForm.name} onChange={(e) => setRuleForm({ ...ruleForm, name: e.target.value })} placeholder="Check-In Room Comfort" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-400">WHEN (Event)</label>
                  <select value={ruleForm.trigger_event} onChange={(e) => setRuleForm({ ...ruleForm, trigger_event: e.target.value })} className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold">
                    <option value="booking_check_in">Accommodation Check-In</option>
                    <option value="booking_check_out">Accommodation Check-Out</option>
                    <option value="kitchen_demand_high">Kitchen Demand Threshold</option>
                    <option value="telemetry_threshold">Sensor Threshold</option>
                    <option value="elevator_fault">Elevator Fault</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-400">ON (Device)</label>
                  <select value={ruleForm.target_device} onChange={(e) => setRuleForm({ ...ruleForm, target_device: e.target.value })} className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold">
                    <option value="">Dynamic (by Room/Context)</option>
                    {devices.map((d: any) => <option key={d.id} value={d.id}>{d.device_name}</option>)}
                  </select>
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-slate-400">THEN (Action Type)</label>
                <input type="text" value={ruleForm.action_type} onChange={(e) => setRuleForm({ ...ruleForm, action_type: e.target.value })} placeholder="set_temperature" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-mono font-bold" />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-slate-400">Conditions (JSON)</label>
                <input type="text" value={ruleForm.conditions} onChange={(e) => setRuleForm({ ...ruleForm, conditions: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-mono" />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button type="button" onClick={() => setIsRuleModal(false)} className="px-4 py-2 rounded-xl font-bold text-slate-600 hover:bg-slate-100 cursor-pointer">Cancel</button>
                <button type="submit" disabled={createRule.isPending} className="px-5 py-2 rounded-xl font-bold bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer">Save Rule</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Device Analytics Drilldown Modal */}
      {drilldownDeviceId !== null && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10">
              <div>
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <TrendingUp className="size-4 text-indigo-600" />
                  {deviceDrilldown?.device?.device_name || "Device Analytics"}
                </h3>
                <p className="text-[11px] text-slate-500">
                  {deviceDrilldown?.device?.location || "Facility Device"} • Last {analyticsDays} days
                </p>
              </div>
              <button type="button" onClick={() => setDrilldownDeviceId(null)} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer">
                <X className="size-4" />
              </button>
            </div>

            <div className="p-6 space-y-5 text-xs">
              {loadingDrilldown ? (
                <div className="py-12 text-center"><Loader2 className="size-6 animate-spin mx-auto text-indigo-600" /></div>
              ) : !deviceDrilldown ? (
                <div className="py-10 text-center text-slate-400">No analytics data available.</div>
              ) : (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3">
                      <p className="text-[10px] font-bold uppercase text-slate-400">Est. Utility Cost</p>
                      <p className="text-base font-black text-slate-900">
                        {deviceDrilldown.currency || "KES"} {Number(deviceDrilldown.estimated_cost || 0).toLocaleString()}
                      </p>
                    </div>
                    <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3">
                      <p className="text-[10px] font-bold uppercase text-slate-400">Total Commands</p>
                      <p className="text-base font-black text-slate-900">{deviceDrilldown.command_counts?.total ?? 0}</p>
                    </div>
                    <div className="bg-emerald-50 border border-emerald-200/80 rounded-xl p-3">
                      <p className="text-[10px] font-bold uppercase text-emerald-700">Completed</p>
                      <p className="text-base font-black text-emerald-900">{deviceDrilldown.command_counts?.completed ?? 0}</p>
                    </div>
                    <div className="bg-rose-50 border border-rose-200/80 rounded-xl p-3">
                      <p className="text-[10px] font-bold uppercase text-rose-700">Failed</p>
                      <p className="text-base font-black text-rose-900">{deviceDrilldown.command_counts?.failed ?? 0}</p>
                    </div>
                  </div>

                  {Array.isArray(deviceDrilldown.metric_summaries) && deviceDrilldown.metric_summaries.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {deviceDrilldown.metric_summaries.map((m: any) => (
                        <div key={m.metric_name} className="border border-slate-200 rounded-xl p-3.5 bg-white">
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="font-bold text-slate-900 uppercase text-[11px]">{m.metric_name}</span>
                            <span className="text-[10px] text-slate-400">{m.count} pts</span>
                          </div>
                          <div className="grid grid-cols-3 gap-2 text-[11px] font-mono">
                            <div><span className="text-slate-400 block text-[9px]">MIN</span><strong>{m.min} {m.unit}</strong></div>
                            <div><span className="text-slate-400 block text-[9px]">AVG</span><strong>{Number(m.avg).toFixed(2)} {m.unit}</strong></div>
                            <div><span className="text-slate-400 block text-[9px]">MAX</span><strong>{m.max} {m.unit}</strong></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {Array.isArray(deviceDrilldown.series) && deviceDrilldown.series.length > 0 && (
                    <div className="border border-slate-200 rounded-xl p-4 bg-white">
                      <h4 className="text-[11px] font-black uppercase text-slate-500 mb-3">Telemetry Trend</h4>
                      <div className="h-56 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={deviceDrilldown.series}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                            <XAxis dataKey="recorded_at" tick={{ fontSize: 10 }} tickFormatter={(v) => String(v).slice(5, 16).replace("T", " ")} />
                            <YAxis tick={{ fontSize: 10 }} />
                            <Tooltip />
                            <Area type="monotone" dataKey="metric_value" stroke="#4f46e5" fill="#e0e7ff" strokeWidth={2} />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
