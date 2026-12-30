import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";

export const useServiceTeams = () =>
  useQuery({
    queryKey: ["field-service-teams"],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/field-service/teams/");
      return Array.isArray(data) ? data : data?.results || [];
    },
  });

export const useCreateServiceTeam = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { name: string; specialty: string; branch?: number | null; lead?: number | null }) => {
      const { data } = await api.post("/api/v1/field-service/teams/", payload);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["field-service-teams"] }),
  });
};

export const useAddTeamMember = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { team: number; employee: number; role_title?: string }) => {
      const { data } = await api.post("/api/v1/field-service/members/", payload);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["field-service-teams"] }),
  });
};

export const useServiceTaskCategories = () =>
  useQuery({
    queryKey: ["field-service-categories"],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/field-service/categories/");
      return Array.isArray(data) ? data : data?.results || [];
    },
  });

export const useCreateServiceTaskCategory = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { name: string; description?: string }) => {
      const { data } = await api.post("/api/v1/field-service/categories/", payload);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["field-service-categories"] }),
  });
};

export const useDeleteServiceTaskCategory = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/api/v1/field-service/categories/${id}/`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["field-service-categories"] }),
  });
};

export const useClientsDirectory = () =>
  useQuery({
    queryKey: ["field-service-clients-directory"],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/field-service/teams/clients-directory/");
      return Array.isArray(data) ? data : [];
    },
  });

export const useServiceTasks = (params?: Record<string, any>) =>
  useQuery({
    queryKey: ["field-service-tasks", params],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/field-service/tasks/", { params });
      return Array.isArray(data) ? data : data?.results || [];
    },
  });

export const useCreateServiceTask = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      title: string;
      project?: number | null;
      team?: number | null;
      assigned_to?: number | null;
      client?: number | null;
      customer?: number | null;
      customer_name?: string;
      site_address?: string;
      service_category: string;
      schedule_cadence: "daily" | "weekly" | "one_off";
      start_date?: string;
      end_date?: string;
      description?: string;
    }) => {
      const { data } = await api.post("/api/v1/field-service/tasks/", payload);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["field-service-tasks"] }),
  });
};

export const useSubmitFieldReport = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      taskId,
      ...payload
    }: {
      taskId: number;
      work_summary: string;
      readings_notes?: string;
      parts_used_notes?: string;
      customer_signoff?: string;
      task_status?: string;
    }) => {
      const { data } = await api.post(`/api/v1/field-service/tasks/${taskId}/submit-report/`, payload);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["field-service-tasks"] });
      qc.invalidateQueries({ queryKey: ["field-service-reports"] });
    },
  });
};

export const useFieldReports = () =>
  useQuery({
    queryKey: ["field-service-reports"],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/field-service/reports/");
      return Array.isArray(data) ? data : data?.results || [];
    },
  });

export const useServiceContracts = () =>
  useQuery({
    queryKey: ["field-service-contracts"],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/field-service/contracts/");
      return Array.isArray(data) ? data : data?.results || [];
    },
  });

export const useCreateServiceContract = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      client?: number | null;
      customer?: number | null;
      team?: number | null;
      team_lead?: number | null;
      assigned_to?: number | null;
      client_name: string;
      service_plan_name: string;
      category_label?: string;
      billing_cycle: "one_off" | "monthly" | "quarterly" | "annual";
      recurring_amount: number;
      installation_fee?: number;
      next_billing_date?: string;
      notes?: string;
    }) => {
      const { data } = await api.post("/api/v1/field-service/contracts/", payload);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["field-service-contracts"] }),
  });
};

export const useGenerateContractInvoice = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ contractId, include_installation = false }: { contractId: number; include_installation?: boolean }) => {
      const { data } = await api.post(`/api/v1/field-service/contracts/${contractId}/generate-invoice/`, {
        include_installation,
      });
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["field-service-contracts"] });
    },
  });
};

// --- HR Attendance (Clock-In / Clock-Out) ---
export const useMyAttendanceStatus = () =>
  useQuery({
    queryKey: ["attendance-my-status"],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/attendance/logs/my-status/");
      return data;
    },
  });

export const useAttendanceLogs = () =>
  useQuery({
    queryKey: ["attendance-logs"],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/attendance/logs/");
      return Array.isArray(data) ? data : data?.results || [];
    },
  });

export const useClockIn = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (location_note?: string) => {
      const { data } = await api.post("/api/v1/attendance/logs/clock-in/", { location_note });
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["attendance-my-status"] });
      qc.invalidateQueries({ queryKey: ["attendance-logs"] });
    },
  });
};

export const useClockOut = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (comments?: string) => {
      const { data } = await api.post("/api/v1/attendance/logs/clock-out/", { comments });
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["attendance-my-status"] });
      qc.invalidateQueries({ queryKey: ["attendance-logs"] });
    },
  });
};

export const useStaffOverview = () =>
  useQuery({
    queryKey: ["field-service-staff-overview"],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/field-service/teams/staff-overview/");
      return data;
    },
  });

export const useStaffDrilldown = (employeeId: number | null) =>
  useQuery({
    queryKey: ["field-service-staff-detail", employeeId],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/field-service/teams/staff-detail/", {
        params: { employee_id: employeeId },
      });
      return data;
    },
    enabled: !!employeeId,
  });

export const useMyFieldOverview = (enabled = true) =>
  useQuery({
    queryKey: ["field-service-my-overview"],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/field-service/teams/my-overview/");
      return data;
    },
    enabled,
  });

// --- Task Facilitations & Business-Defined Budget Types ---
export const useBudgetTypes = () =>
  useQuery({
    queryKey: ["field-service-budget-types"],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/field-service/budget-types/");
      return Array.isArray(data) ? data : data?.results || [];
    },
  });

export const useCreateBudgetType = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { name: string; rate_mode: "per_day" | "flat"; default_rate: number }) => {
      const { data } = await api.post("/api/v1/field-service/budget-types/", payload);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["field-service-budget-types"] }),
  });
};

export const useDeleteBudgetType = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/api/v1/field-service/budget-types/${id}/`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["field-service-budget-types"] }),
  });
};

export const useTaskFacilitations = () =>
  useQuery({
    queryKey: ["field-service-facilitations"],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/field-service/facilitations/");
      return Array.isArray(data) ? data : data?.results || [];
    },
  });

export const useCreateTaskFacilitation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      task: number;
      employee: number;
      budget_type: number;
      days_assigned: number;
      daily_rate: number;
      notes?: string;
    }) => {
      const { data } = await api.post("/api/v1/field-service/facilitations/", payload);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["field-service-facilitations"] });
      qc.invalidateQueries({ queryKey: ["field-service-my-overview"] });
    },
  });
};

export const useApproveFacilitation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const { data } = await api.post(`/api/v1/field-service/facilitations/${id}/approve/`);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["field-service-facilitations"] });
      qc.invalidateQueries({ queryKey: ["expenses"] });
    },
  });
};

// --- Consultation Services & Bills (with eTIMS) ---
export const useConsultationInvoices = () =>
  useQuery({
    queryKey: ["consultation-invoices"],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/accounting/invoices/");
      return Array.isArray(data) ? data : data?.results || [];
    },
  });

export const useCreateConsultationInvoice = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      project: string;
      issue_date: string;
      due_date: string;
      subtotal: number;
      tax_rate?: number;
      tax_amount?: number;
      wht_amount?: number;
      total: number;
      status?: "Draft" | "Sent";
      notes?: string;
      items: Array<{ name: string; quantity: number; unit_price: number; subtotal: number }>;
    }) => {
      const { data } = await api.post("/api/v1/accounting/invoices/", payload);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["consultation-invoices"] }),
  });
};

export const useFiscalizeInvoice = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ invoiceId, force_online = false }: { invoiceId: number; force_online?: boolean }) => {
      const { data } = await api.post(`/api/v1/accounting/invoices/${invoiceId}/fiscalize/`, { force_online });
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["consultation-invoices"] }),
  });
};

export const downloadInvoicePdf = async (invoiceId: number, filename?: string) => {
  const response = await api.get(`/api/v1/accounting/invoices/${invoiceId}/pdf/`, { responseType: "blob" });
  const blob = new Blob([response.data], { type: "application/pdf" });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename || `invoice-${invoiceId}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
};

// --- Projects, Status, Purchase Orders & Dispatch ---
export const useProjects = () =>
  useQuery({
    queryKey: ["field-service-projects"],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/field-service/projects/");
      return Array.isArray(data) ? data : data?.results || [];
    },
  });

export const useProject = (projectId: string | number | undefined) =>
  useQuery({
    queryKey: ["field-service-projects", String(projectId || "")],
    enabled: Boolean(projectId),
    queryFn: async () => {
      const { data } = await api.get(`/api/v1/field-service/projects/${projectId}/`);
      return data;
    },
  });

export const useProjectPurchaseOrders = () =>
  useQuery({
    queryKey: ["field-service-project-pos"],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/field-service/projects/purchase-orders/");
      return Array.isArray(data) ? data : [];
    },
  });

export const useUpdateProjectStatus = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ projectId, status }: { projectId: number; status: string }) => {
      const { data } = await api.post(`/api/v1/field-service/projects/${projectId}/update-status/`, { status });
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["field-service-projects"] }),
  });
};

export const useSendOutProject = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      projectId,
      dispatch_notes,
      purchase_order_ids,
    }: {
      projectId: number;
      dispatch_notes?: string;
      purchase_order_ids?: number[];
    }) => {
      const { data } = await api.post(`/api/v1/field-service/projects/${projectId}/send-out/`, {
        dispatch_notes,
        purchase_order_ids,
      });
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["field-service-projects"] });
      qc.invalidateQueries({ queryKey: ["field-service-project-pos"] });
    },
  });
};

export const useLinkProjectPO = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ projectId, purchase_id }: { projectId: number; purchase_id: number }) => {
      const { data } = await api.post(`/api/v1/field-service/projects/${projectId}/link-po/`, { purchase_id });
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["field-service-projects"] });
      qc.invalidateQueries({ queryKey: ["field-service-project-pos"] });
    },
  });
};

export const useCreateProject = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      name: string;
      project_type?: string;
      description?: string;
      location?: string;
      client?: number | null;
      customer?: number | null;
      team_lead?: number | null;
      estimated_cost?: number | string;
      start_date?: string | null;
      end_date?: string | null;
      status?: string;
    }) => {
      const { data } = await api.post("/api/v1/field-service/projects/", payload);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["field-service-projects"] }),
  });
};

export const useAddProjectMilestone = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      projectId,
      title,
      description,
      due_date,
      order_index,
      status,
    }: {
      projectId: number;
      title: string;
      description?: string;
      due_date?: string | null;
      order_index?: number;
      status?: string;
    }) => {
      const { data } = await api.post(`/api/v1/field-service/projects/${projectId}/add-milestone/`, {
        title,
        description,
        due_date,
        order_index,
        status,
      });
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["field-service-projects"] }),
  });
};

export const useSetMilestoneStatus = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ milestoneId, status }: { milestoneId: number; status: "pending" | "in_progress" | "completed" }) => {
      const { data } = await api.post(`/api/v1/field-service/milestones/${milestoneId}/set-status/`, { status });
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["field-service-projects"] }),
  });
};

export const useDeleteProjectMilestone = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (milestoneId: number) => {
      await api.delete(`/api/v1/field-service/milestones/${milestoneId}/`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["field-service-projects"] }),
  });
};

export const useAddProjectTask = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      projectId,
      title,
      assigned_to,
      schedule_cadence,
      start_date,
      description,
    }: {
      projectId: number;
      title: string;
      assigned_to?: number | null;
      schedule_cadence?: string;
      start_date?: string | null;
      description?: string;
    }) => {
      const { data } = await api.post(`/api/v1/field-service/projects/${projectId}/add-task/`, {
        title,
        assigned_to,
        schedule_cadence,
        start_date,
        description,
      });
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["field-service-projects"] }),
  });
};

export const useAssignProjectManager = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ projectId, employee_id }: { projectId: number; employee_id: number }) => {
      const { data } = await api.post(`/api/v1/field-service/projects/${projectId}/assign-manager/`, {
        employee_id,
      });
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["field-service-projects"] }),
  });
};
