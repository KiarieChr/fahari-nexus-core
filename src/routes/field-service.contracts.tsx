import React, { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Briefcase, Plus, Receipt, ArrowLeft } from "lucide-react";
import {
  useServiceContracts,
  useCreateServiceContract,
  useGenerateContractInvoice,
  useClientsDirectory,
} from "@/lib/api-field-service";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/field-service/contracts")({
  head: () => ({ meta: [{ title: "Contracts & Retainers — Field Dispatch" }] }),
  component: FieldServiceContractsPage,
});

function FieldServiceContractsPage() {
  const { data: contracts = [], isLoading } = useServiceContracts();
  const { data: clients = [] } = useClientsDirectory();
  const createContract = useCreateServiceContract();
  const generateInvoice = useGenerateContractInvoice();

  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    client: "",
    service_plan_name: "",
    billing_cycle: "monthly",
    recurring_amount: "",
    installation_fee: "0",
  });

  const contractList: any[] = Array.isArray(contracts) ? contracts : (contracts as any)?.results || [];
  const clientList: any[] = Array.isArray(clients) ? clients : (clients as any)?.results || [];

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.service_plan_name.trim()) return;
    const selected = clientList.find((c) => (c.key || String(c.client_id || c.id)) === form.client);
    try {
      await createContract.mutateAsync({
        client: selected?.client_id ?? null,
        customer: selected?.customer_id ?? null,
        client_name: selected?.name || "Client",
        service_plan_name: form.service_plan_name.trim(),
        billing_cycle: form.billing_cycle,
        recurring_amount: form.recurring_amount || 0,
        installation_fee: form.installation_fee || 0,
      });
      toast.success("Service contract created.");
      setShowCreate(false);
      setForm({ client: "", service_plan_name: "", billing_cycle: "monthly", recurring_amount: "", installation_fee: "0" });
    } catch {
      toast.error("Failed to create service contract.");
    }
  };

  return (
    <div className="p-4 sm:p-6 md:p-8 bg-[#f8fafc] min-h-screen font-sans">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Link to="/field-service" className="text-xs font-bold text-slate-500 hover:text-slate-900 inline-flex items-center gap-1">
              <ArrowLeft className="size-3.5" /> Field Overview
            </Link>
            <h1 className="text-2xl font-black text-slate-900 mt-1 flex items-center gap-2">
              <Briefcase className="size-6 text-blue-600" /> Service Contracts &amp; Retainers
            </h1>
          </div>
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="h-9 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="size-3.5" /> New Contract
          </button>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl shadow-2xs overflow-hidden">
          {isLoading ? (
            <div className="p-6"><Skeleton className="h-32 w-full rounded-xl" /></div>
          ) : contractList.length === 0 ? (
            <div className="p-12 text-center text-xs text-slate-400">No service contracts or retainers created yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase text-slate-400">
                  <tr>
                    <th className="py-3 px-4">Contract #</th>
                    <th className="py-3 px-4">Client / Plan</th>
                    <th className="py-3 px-4">Cycle</th>
                    <th className="py-3 px-4">Recurring</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Billing</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {contractList.map((c: any) => (
                    <tr key={c.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-mono font-bold text-slate-900">{c.contract_number}</td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900">{c.service_plan_name}</div>
                        <div className="text-[11px] text-slate-500">{c.client_name}</div>
                      </td>
                      <td className="py-3 px-4 uppercase font-bold text-[10px]">{c.billing_cycle}</td>
                      <td className="py-3 px-4 font-mono font-bold text-slate-900">
                        KES {Number(c.recurring_amount || 0).toLocaleString()}
                      </td>
                      <td className="py-3 px-4">
                        <span className={cn("px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border", c.status === "active" ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-slate-100 text-slate-500 border-slate-200")}>
                          {c.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            generateInvoice.mutate(c.id, {
                              onSuccess: () => toast.success("Contract invoice generated."),
                              onError: () => toast.error("Failed to generate invoice."),
                            })
                          }
                          className="h-8 px-3 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-700 font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Receipt className="size-3.5" /> Generate Invoice
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {showCreate && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 text-xs">
              <h2 className="text-base font-black text-slate-900">Create Service Contract</h2>
              <form onSubmit={handleCreate} className="space-y-3">
                <select value={form.client} onChange={(e) => setForm({ ...form, client: e.target.value })} className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white">
                  <option value="">Select Client...</option>
                  {clientList.map((cl: any) => (
                    <option key={cl.key || cl.id} value={cl.key || String(cl.client_id || cl.id)}>{cl.name}</option>
                  ))}
                </select>
                <input required value={form.service_plan_name} onChange={(e) => setForm({ ...form, service_plan_name: e.target.value })} placeholder="Service plan / SLA name..." className="w-full h-9 px-3 rounded-xl border border-slate-200" />
                <select value={form.billing_cycle} onChange={(e) => setForm({ ...form, billing_cycle: e.target.value })} className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white">
                  <option value="one_off">One-Off</option>
                  <option value="monthly">Monthly</option>
                  <option value="quarterly">Quarterly</option>
                  <option value="annual">Annual</option>
                </select>
                <input type="number" required value={form.recurring_amount} onChange={(e) => setForm({ ...form, recurring_amount: e.target.value })} placeholder="Recurring / contract amount (KES)..." className="w-full h-9 px-3 rounded-xl border border-slate-200" />
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setShowCreate(false)} className="h-9 px-4 rounded-xl border border-slate-200 font-bold text-slate-600 cursor-pointer">Cancel</button>
                  <button type="submit" className="h-9 px-4 rounded-xl bg-blue-600 text-white font-bold cursor-pointer">Create Contract</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
