import api from "./api";

export interface Tariff {
  id: string;
  activityId: string | null;
  activityName: string;
  visitorTypeId: string | null;
  visitorTypeName: string;
  price: number;
  validFrom: string;
  validUntil: string | null;
  active: boolean;
  seasonSpecial?: boolean;
  ticketName?: string | null;
  internalCode?: string | null;
  description?: string | null;
  totalCapacity?: number | null;
  maxPerSale?: number | null;
  saleStartsOn?: string | null;
  saleEndsOn?: string | null;
  includesGeneralExperiences?: boolean;
}

export type TariffRequest = Omit<Tariff, "id" | "activityName" | "visitorTypeName" | "active">;

export interface CatalogOption {
  id: string;
  name: string;
  active: boolean;
}

export const catalogService = {
  getTariffs: async (): Promise<Tariff[]> => {
    const { data } = await api.get<Tariff[]>("/catalog/tariffs");
    return data;
  },
  listAdminTariffs: async (): Promise<Tariff[]> => {
    const { data } = await api.get<Tariff[]>("/catalog/tariffs/admin");
    return data;
  },
  getTariff: async (id: string): Promise<Tariff> => {
    const { data } = await api.get<Tariff>(`/catalog/tariffs/${encodeURIComponent(id)}`);
    return data;
  },
  createTariff: async (request: TariffRequest): Promise<Tariff> => {
    const { data } = await api.post<Tariff>("/catalog/tariffs", request);
    return data;
  },
  updateTariff: async (id: string, request: TariffRequest): Promise<Tariff> => {
    const { data } = await api.put<Tariff>(`/catalog/tariffs/admin/${encodeURIComponent(id)}`, request);
    return data;
  },
  activateTariff: async (id: string): Promise<void> => {
    await api.put(`/catalog/tariffs/${encodeURIComponent(id)}/activate`);
  },
  deactivateTariff: async (id: string): Promise<void> => {
    await api.delete(`/catalog/tariffs/${encodeURIComponent(id)}`);
  },
  getTariffActivities: async (): Promise<CatalogOption[]> => {
    const { data } = await api.get<CatalogOption[]>("/catalog/activities");
    return data;
  },
  getVisitorTypes: async (): Promise<(CatalogOption & { code: string })[]> => {
    const { data } = await api.get<(CatalogOption & { code: string })[]>("/catalog/visitor-types");
    return data;
  },
};
