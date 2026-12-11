import api from "./api";

export type WeeklyReport = "afluencia" | "reservaciones" | "taquilla";

export interface WeeklyReportPoint {
  startDate: string;
  endDate: string;
  value: number;
  visitors: { code: string | null; name: string; count: number }[];
}

export async function getWeeklyReport(report: WeeklyReport, weeks: number): Promise<WeeklyReportPoint[]> {
  const { data } = await api.get<WeeklyReportPoint[]>(`/admin/reports/${report}/weekly`, { params: { weeks } });
  return data;
}
