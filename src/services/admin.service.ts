import api from "./api";

export interface UserItem {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  createdAt: string;
}

export interface AdminDashboard {
  firstName: string;
  activeExperiences: number;
  newExperiencesThisMonth: number;
  visitorsToday: number;
  visitorsYesterday: number;
  reservationsToday: number;
  groupsToReceive: number;
  week: { date: string; general: number; school: number }[];
  recentActivity: {
    type: "SALE" | "RESERVATION" | "REGISTRATION";
    title: string;
    responsible: string;
    time: string;
    status: string;
  }[];
}

export const adminService = {
  getDashboard: async (): Promise<AdminDashboard> => {
    const { data } = await api.get<AdminDashboard>("/admin/dashboard");
    return data;
  },
  getUsers: async (page = 0, size = 10) => {
    const { data } = await api.get(`/admin/users?page=${page}&size=${size}`);
    return data;
  },
  updateRole: async (userId: string, role: string): Promise<UserItem> => {
    const { data } = await api.put(`/admin/users/${userId}/role`, { role });
    return data;
  },
};
