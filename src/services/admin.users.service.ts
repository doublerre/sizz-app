import api from './api';

export interface AdminUser {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: string;
    isActive: boolean;
    isAdminDeactivated: boolean;
    createdAt: string;
}

type UserFields = Pick<AdminUser, "firstName" | "lastName" | "email" | "role">;
type CreateUser = UserFields & { password: string; sendVerificationEmail: boolean; isActiveImmediately: boolean };
type UsersPage = { content: AdminUser[]; totalPages: number };

export const adminUsersService = {
    /** El backend devuelve un Page<UserResponse> con campo `content`. */
    async listUsers(): Promise<AdminUser[]> {
        const fetchPage = async (page: number) => {
            const { data } = await api.get<UsersPage | AdminUser[]>("/admin/users", {
                params: { page, size: 100, sort: "id,asc" },
            });
            return data;
        };
        const first = await fetchPage(0);
        if (Array.isArray(first)) return first;
        const users = [...first.content];
        for (let page = 1; page < first.totalPages; page++) {
            const next = await fetchPage(page);
            if (Array.isArray(next)) return next;
            users.push(...next.content);
        }
        return users;
    },

    /** Cambia el rol de un usuario: PUT /admin/users/{id}/role */
    async updateRole(userId: string, role: string): Promise<AdminUser> {
        const res = await api.put<AdminUser>(`/admin/users/${userId}/role`, { role });
        return res.data;
    },

    async createUser(request: CreateUser): Promise<void> {
        await api.post("/admin/users", request);
    },

    async updateUser(userId: string, request: UserFields & { isActive?: boolean }): Promise<void> {
        await api.put(`/admin/users/${encodeURIComponent(userId)}`, request);
    },

    /** Consulta un usuario individual en la API de administración. */
    async getUserById(userId: string): Promise<AdminUser> {
        const res = await api.get<AdminUser>(`/admin/users/${encodeURIComponent(userId)}`);
        return res.data;
    },
};
