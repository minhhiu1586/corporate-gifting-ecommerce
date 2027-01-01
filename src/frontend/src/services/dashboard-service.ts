import { apiRequest } from "@/lib/api-client";
import type {
  DashboardCharts,
  DashboardFilters,
  DashboardOverview,
  DashboardSecurity,
} from "@/types/dashboard";

function query(
  filters: DashboardFilters,
  extra: Record<string, string> = {},
): string {
  const values = new URLSearchParams(extra);
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== "") values.set(key, String(value));
  });
  return values.toString();
}
async function get<T>(path: string): Promise<T> {
  return (
    await apiRequest<T>(`/admin/dashboard/${path}`, {
      method: "GET",
      includeAuth: true,
    })
  ).data;
}
export const dashboardService = {
  overview: (filters: DashboardFilters) =>
    get<DashboardOverview>(`overview?${query(filters)}`),
  charts: (filters: DashboardFilters, page: number) =>
    get<DashboardCharts>(
      `charts?${query(filters, { page: String(page), limit: "10" })}`,
    ),
  security: (filters: DashboardFilters, level: string) =>
    get<DashboardSecurity>(
      `security-monitor?${query({ from: filters.from, to: filters.to }, level ? { mucDo: level } : {})}`,
    ),
};
