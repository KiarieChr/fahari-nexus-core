import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";

export function useMyLeaves(mine = true) {
  return useQuery({
    queryKey: ["attendance", "leaves", mine ? "mine" : "all"],
    queryFn: async () => {
      const { data } = await api.get(`/api/v1/attendance/leaves/${mine ? "?mine=1" : ""}`);
      return Array.isArray(data) ? data : data?.results || [];
    },
  });
}

export function useMyLeaveSummary() {
  return useQuery({
    queryKey: ["attendance", "leaves", "summary"],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/attendance/leaves/summary/");
      return data;
    },
  });
}

export function useApplyLeave() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      subject: string;
      description: string;
      date_from: string;
      end_date: string;
    }) => {
      const { data } = await api.post("/api/v1/attendance/leaves/", payload);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["attendance", "leaves"] });
    },
  });
}

export function useCancelLeave() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const { data } = await api.post(`/api/v1/attendance/leaves/${id}/cancel/`);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["attendance", "leaves"] });
    },
  });
}

export function useApproveLeave() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, comments }: { id: number; comments?: string }) => {
      const { data } = await api.post(`/api/v1/attendance/leaves/${id}/approve/`, { comments });
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["attendance", "leaves"] });
    },
  });
}

export function useRejectLeave() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, comments }: { id: number; comments?: string }) => {
      const { data } = await api.post(`/api/v1/attendance/leaves/${id}/reject/`, { comments });
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["attendance", "leaves"] });
    },
  });
}

export function useMyWorkPlans() {
  return useQuery({
    queryKey: ["field-service", "work-plans", "mine"],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/field-service/work-plans/?mine=1");
      return Array.isArray(data) ? data : data?.results || [];
    },
  });
}

export function useMyProjectsList() {
  return useQuery({
    queryKey: ["field-service", "projects", "mine"],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/field-service/projects/?mine=1");
      return Array.isArray(data) ? data : data?.results || [];
    },
  });
}

export function useMyTasksList() {
  return useQuery({
    queryKey: ["field-service", "tasks", "mine"],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/field-service/tasks/?mine=1");
      return Array.isArray(data) ? data : data?.results || [];
    },
  });
}

export function useMyFacilitationsList() {
  return useQuery({
    queryKey: ["field-service", "facilitations", "mine"],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/field-service/facilitations/?mine=1");
      return Array.isArray(data) ? data : data?.results || [];
    },
  });
}

export function useMyFieldReportsList() {
  return useQuery({
    queryKey: ["field-service", "reports", "mine"],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/field-service/reports/?mine=1");
      return Array.isArray(data) ? data : data?.results || [];
    },
  });
}

export function useMyAttendanceLogs() {
  return useQuery({
    queryKey: ["attendance", "logs", "mine"],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/attendance/logs/?mine=1");
      return Array.isArray(data) ? data : data?.results || [];
    },
  });
}
