import api from "./api";

export interface SystemParameter {
    id: string;
    paramKey: string;
    paramValue: string;
    description: string | null;
}

export const adminParametersService = {
    async museumCapacity(): Promise<number> {
        const { data } = await api.get<SystemParameter>("/admin/parameters/museum_max_capacity");
        const capacity = Number(data.paramValue);
        return capacity;
    },

    async list(): Promise<SystemParameter[]> {
        const { data } = await api.get<SystemParameter[]>("/admin/parameters");
        return data;
    },

    async update(key: string, paramValue: string): Promise<SystemParameter> {
        const { data } = await api.put<SystemParameter>(
            `/admin/parameters/${encodeURIComponent(key)}`,
            { paramValue },
        );
        return data;
    },
};
