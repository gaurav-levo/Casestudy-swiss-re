"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Role } from "@/lib/auth/rbac";

interface AuthState {
  role: Role;
  userId: string;
  displayName: string;
  jobTitle: string;
  setRole: (role: Role) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      role: "adjuster",
      userId: "user-adj-001",
      displayName: "Evano",
      jobTitle: "Project Manager",
      setRole: (role) => set({ role }),
    }),
    { name: "claims-workbench-auth" },
  ),
);
