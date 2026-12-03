import api from "./api";

export interface UserProfile {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    phone?: string;
    institution?: string;
    role: string;
    isActive: boolean;
}

export const profileService = {
    async getMyPhoto(signal: AbortSignal): Promise<Blob | null> {
        const res = await api.get<Blob>("/users/me/photo", {
            responseType: "blob",
            signal,
            validateStatus: (status) => status === 200 || status === 404,
        });
        return res.status === 404 ? null : res.data;
    },

    async uploadMyPhoto(file: File): Promise<void> {
        const form = new FormData();
        form.append("file", file);
        await api.put("/users/me/photo", form, {
            headers: { "Content-Type": undefined },
        });
    },

    /** Consulta el perfil del usuario autenticado: GET /users/me */
    async getMyProfile(): Promise<UserProfile> {
        const res = await api.get<UserProfile>("/users/me");
        return res.data;
    },

    /** Actualiza el perfil del usuario: PUT /users/me */
    async updateMyProfile(profile: Pick<UserProfile, "firstName" | "lastName">): Promise<UserProfile> {
        const res = await api.put<UserProfile>("/users/me", profile);
        return res.data;
    },
};
