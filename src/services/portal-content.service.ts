import api from "./api";

export type PortalSection = "inicio" | "experiencias" | "eventos" | "ayuda";

export interface PortalSectionContent {
  questions?: { topic: number; position: number; question: string; answer: string }[];
  title: string;
  description: string;
}

export const portalContentService = {
  async get(section: PortalSection, signal?: AbortSignal): Promise<PortalSectionContent> {
    const response = await fetch(`/api/portal/content/${section}`, { signal });
    if (!response.ok) throw new Error("No se pudo consultar el contenido.");
    const content: Partial<PortalSectionContent> | null = await response.json();
    if (typeof content?.title !== "string" || typeof content.description !== "string") {
      throw new Error("El contenido del portal tiene un formato inválido.");
    }
    return { title: content.title, description: content.description, questions: content.questions ?? undefined };
  },

  async update(section: PortalSection, content: PortalSectionContent): Promise<PortalSectionContent> {
    const { data } = await api.put<PortalSectionContent>(`/admin/content/${section}`, content);
    return data;
  },
};
