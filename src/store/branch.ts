import { create } from "zustand";
import { persist } from "zustand/middleware";

interface BranchState {
  selectedBranch: string;
  setSelectedBranch: (branchId: string) => void;
}

export const useBranchStore = create<BranchState>()(
  persist(
    (set) => ({
      selectedBranch: "all",
      setSelectedBranch: (branchId) => set({ selectedBranch: branchId }),
    }),
    { name: "fahari-branch" },
  ),
);
