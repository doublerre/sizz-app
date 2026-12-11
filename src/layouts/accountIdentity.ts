export const roleLabels: Record<string, string> = {
    ADMIN: "Administrador",
    CASHIER: "Taquilla",
    GUIDE: "Guía",
    SCHOLARSHIP_MANAGER: "Gestor Becas",
    USER: "Visitante",
};

export function accountName(firstName?: string, lastName?: string) {
    return [firstName?.trim(), lastName?.trim()].filter(Boolean).join(" ");
}
