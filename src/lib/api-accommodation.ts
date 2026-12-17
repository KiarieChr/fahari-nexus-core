import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";

export const useRoomTypes = () =>
  useQuery({
    queryKey: ["acc-room-types"],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/accommodation/room-types/");
      return Array.isArray(data) ? data : data?.results || [];
    },
  });

export const useCreateRoomType = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: any) => (await api.post("/api/v1/accommodation/room-types/", payload)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["acc-room-types"] }),
  });
};

export const useRooms = (params?: any) =>
  useQuery({
    queryKey: ["acc-rooms", params],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/accommodation/rooms/", { params });
      return Array.isArray(data) ? data : data?.results || [];
    },
  });

export const useCreateRoom = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: any) => (await api.post("/api/v1/accommodation/rooms/", payload)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["acc-rooms"] });
      qc.invalidateQueries({ queryKey: ["acc-room-types"] });
    },
  });
};

export const useMarkRoomClean = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => (await api.post(`/api/v1/accommodation/rooms/${id}/mark_clean/`)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["acc-rooms"] }),
  });
};

export const useToggleRoomMaintenance = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => (await api.post(`/api/v1/accommodation/rooms/${id}/set_maintenance/`)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["acc-rooms"] }),
  });
};

export const useBookings = (params?: any) =>
  useQuery({
    queryKey: ["acc-bookings", params],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/accommodation/bookings/", { params });
      return Array.isArray(data) ? data : data?.results || [];
    },
  });

export const useCreateBooking = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: any) => (await api.post("/api/v1/accommodation/bookings/", payload)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["acc-bookings"] });
      qc.invalidateQueries({ queryKey: ["acc-rooms"] });
    },
  });
};

export const useBookingAction = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      action,
      payload,
    }: {
      id: number;
      action: "check_in" | "check_out" | "cancel" | "record_payment";
      payload?: any;
    }) => (await api.post(`/api/v1/accommodation/bookings/${id}/${action}/`, payload || {})).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["acc-bookings"] });
      qc.invalidateQueries({ queryKey: ["acc-rooms"] });
      qc.invalidateQueries({ queryKey: ["financials"] });
    },
  });
};
