import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";

export const useServiceItems = (enabled = true) =>
  useQuery({
    queryKey: ["service-items"],
    enabled,
    queryFn: async () => {
      const { data } = await api.get("/api/v1/products/?product_type=service");
      return Array.isArray(data) ? data : data?.results || [];
    },
  });

export const useCreateServiceItem = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      name: string;
      sku?: string;
      selling_price: number | string;
      tax_rate?: number | string;
      is_taxable?: boolean;
      description?: string;
    }) => {
      const generatedSku =
        payload.sku?.trim() ||
        `SRV-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;
      const { data } = await api.post("/api/v1/products/", {
        name: payload.name,
        sku: generatedSku,
        selling_price: Number(payload.selling_price || 0),
        cost_price: 0,
        tax_rate: Number(payload.tax_rate ?? 16),
        is_taxable: payload.is_taxable ?? true,
        description: payload.description || "",
        product_type: "service",
        is_active: true,
        stock_quantity: 0,
      });
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["service-items"] });
      qc.invalidateQueries({ queryKey: ["products"] });
    },
  });
};

export const useUpdateServiceItem = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      ...payload
    }: {
      id: number;
      name?: string;
      sku?: string;
      selling_price?: number | string;
      tax_rate?: number | string;
      is_taxable?: boolean;
      is_active?: boolean;
      description?: string;
    }) => {
      const { data } = await api.patch(`/api/v1/products/${id}/`, payload);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["service-items"] });
      qc.invalidateQueries({ queryKey: ["products"] });
    },
  });
};

// --- Sales Quotations ---
export const useSalesQuotations = () =>
  useQuery({
    queryKey: ["sales-quotations"],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/sales/quotations/");
      return Array.isArray(data) ? data : data?.results || [];
    },
  });

export const useCreateSalesQuotation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: any) => {
      const { data } = await api.post("/api/v1/sales/quotations/", payload);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["sales-quotations"] }),
  });
};

export const useSendQuotationEmail = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      to,
      subject,
      message,
    }: {
      id: number;
      to: string;
      subject?: string;
      message?: string;
    }) => {
      const { data } = await api.post(`/api/v1/sales/quotations/${id}/send-email/`, {
        to,
        subject,
        message,
      });
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["sales-quotations"] }),
  });
};

export const useConvertQuotationToPO = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, customer_po_number }: { id: number; customer_po_number?: string }) => {
      const { data } = await api.post(`/api/v1/sales/quotations/${id}/convert-to-po/`, {
        customer_po_number,
      });
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sales-quotations"] });
      qc.invalidateQueries({ queryKey: ["customer-purchase-orders"] });
    },
  });
};

export const useConvertQuotationToInvoice = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, due_date }: { id: number; due_date?: string }) => {
      const { data } = await api.post(`/api/v1/sales/quotations/${id}/convert-to-invoice/`, {
        due_date,
      });
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sales-quotations"] });
      qc.invalidateQueries({ queryKey: ["customer-invoices"] });
    },
  });
};

// --- Incoming Customer Purchase Orders (LPOs) ---
export const useCustomerPOs = () =>
  useQuery({
    queryKey: ["customer-purchase-orders"],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/sales/customer-orders/");
      return Array.isArray(data) ? data : data?.results || [];
    },
  });

export const useCreateCustomerPO = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: any) => {
      const { data } = await api.post("/api/v1/sales/customer-orders/", payload);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["customer-purchase-orders"] }),
  });
};

export const useCreateInvoiceFromPO = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, due_date }: { id: number; due_date?: string }) => {
      const { data } = await api.post(`/api/v1/sales/customer-orders/${id}/create-invoice/`, {
        due_date,
      });
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["customer-purchase-orders"] });
      qc.invalidateQueries({ queryKey: ["customer-invoices"] });
    },
  });
};

export const useMarkCustomerPOCompleted = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const { data } = await api.post(`/api/v1/sales/customer-orders/${id}/mark-completed/`);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["customer-purchase-orders"] }),
  });
};

// --- Customer Invoices (under Sales & Accounting) ---
export const useCustomerInvoices = () =>
  useQuery({
    queryKey: ["customer-invoices"],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/accounting/invoices/");
      return Array.isArray(data) ? data : data?.results || [];
    },
  });

export const useCreateCustomerInvoice = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: any) => {
      const { data } = await api.post("/api/v1/accounting/invoices/", payload);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["customer-invoices"] }),
  });
};

export const useIssueCustomerInvoice = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const { data } = await api.post(`/api/v1/accounting/invoices/${id}/issue/`);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["customer-invoices"] }),
  });
};

export const useFiscalizeCustomerInvoice = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, force_online = false }: { id: number; force_online?: boolean }) => {
      const { data } = await api.post(`/api/v1/accounting/invoices/${id}/fiscalize/`, {
        force_online,
      });
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["customer-invoices"] }),
  });
};

export const useSendInvoiceEmail = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      to,
      subject,
      message,
    }: {
      id: number;
      to: string;
      subject?: string;
      message?: string;
    }) => {
      const { data } = await api.post(`/api/v1/accounting/invoices/${id}/send-email/`, {
        to,
        subject,
        message,
      });
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["customer-invoices"] }),
  });
};

export const useRecordInvoicePayment = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      invoice: number;
      amount: number | string;
      payment_method: string;
      reference?: string;
      payment_date?: string;
    }) => {
      const { data } = await api.post("/api/v1/accounting/payments/", payload);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["customer-invoices"] });
      qc.invalidateQueries({ queryKey: ["customer-purchase-orders"] });
      qc.invalidateQueries({ queryKey: ["sales-leads"] });
    },
  });
};

export const useCreateProjectFromPO = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const { data } = await api.post(`/api/v1/sales/customer-orders/${id}/create-project/`);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["customer-purchase-orders"] });
      qc.invalidateQueries({ queryKey: ["field-service-projects"] });
    },
  });
};

// --- Sales Leads & Follow-up Logs ---
export const useSalesLeads = () =>
  useQuery({
    queryKey: ["sales-leads"],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/sales/leads/");
      return Array.isArray(data) ? data : data?.results || [];
    },
  });

export const useCreateSalesLead = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: any) => {
      const { data } = await api.post("/api/v1/sales/leads/", payload);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["sales-leads"] }),
  });
};

export const useUpdateSalesLead = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...payload }: { id: number; [k: string]: any }) => {
      const { data } = await api.patch(`/api/v1/sales/leads/${id}/`, payload);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["sales-leads"] }),
  });
};

export const useAddLeadFollowup = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      leadId,
      channel,
      outcome,
      next_action,
      next_followup_date,
    }: {
      leadId: number;
      channel: string;
      outcome: string;
      next_action?: string;
      next_followup_date?: string | null;
    }) => {
      const { data } = await api.post(`/api/v1/sales/leads/${leadId}/add-followup/`, {
        channel,
        outcome,
        next_action,
        next_followup_date,
      });
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["sales-leads"] }),
  });
};

export const useConvertLeadToQuotation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ leadId, title }: { leadId: number; title?: string }) => {
      const { data } = await api.post(`/api/v1/sales/leads/${leadId}/convert-to-quotation/`, {
        title,
      });
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sales-leads"] });
      qc.invalidateQueries({ queryKey: ["sales-quotations"] });
    },
  });
};

export const useQuickCreateClient = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { name: string; phone?: string; email?: string; address?: string }) => {
      const { data } = await api.post("/api/v1/clients_management/clients/", {
        ...payload,
        client_type: "CORPORATE",
        is_active: true,
      });
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["field-service-clients-directory"] });
    },
  });
};
