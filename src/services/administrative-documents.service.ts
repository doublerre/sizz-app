import api from "./api";

interface PrivacyNotice {
  version: string;
}

function pdfForm(file: File) {
  const data = new FormData();
  data.set("file", file);
  return data;
}

export const administrativeDocuments = {
  async getPrivacyNotice(): Promise<PrivacyNotice | null> {
    const response = await fetch("/api/portal/privacy-notice");
    if (!response.ok) throw new Error("No se pudo consultar el aviso de privacidad.");
    return response.status === 204 ? null : response.json();
  },

  privacyNoticeUrl(version: string) {
    return `/api/portal/privacy-notice/${encodeURIComponent(version)}/pdf`;
  },

  async publishPrivacyNotice(file: File) {
    const { data } = await api.post<PrivacyNotice>("/admin/documents/privacy-notice", pdfForm(file), {
      headers: { "Content-Type": undefined },
    });
    return data;
  },
};
