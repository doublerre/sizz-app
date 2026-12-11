import { useState, type FormEvent } from "react";
import AdminSkeleton from "@/components/admin/AdminSkeleton";
import { useToast } from "@/context/useToast";
import { apiMessage, useApiResource } from "@/hooks/useApiResource";
import { administrativeDocuments } from "@/services/administrative-documents.service";

function DocumentUpload({ onSaved }: { onSaved?: () => void }) {
    const toast = useToast();
    const [saving, setSaving] = useState(false);

    async function save(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (saving) return;
        const form = event.currentTarget;
        const fields = new FormData(form);
        const file = fields.get("file");
        if (!(file instanceof File) || !file.size || file.size > 20 * 1024 * 1024) {
            toast.error("Selecciona un archivo PDF de hasta 20 MB.");
            return;
        }

        setSaving(true);
        try {
            await administrativeDocuments.publishPrivacyNotice(file);
            onSaved?.();
            toast.success("Aviso de privacidad publicado.");
            form.reset();
        } catch (error) {
            toast.error(apiMessage(error));
        } finally {
            setSaving(false);
        }
    }

    return (
        <form className="admin-module-panel admin-module-content-form" onSubmit={save}>
            <h3>Aviso de privacidad</h3>
            <p>Publica el PDF del aviso de privacidad.</p>
            <label>Archivo PDF
                <input type="file" name="file" accept=".pdf,application/pdf" required disabled={saving} />
            </label>
            <button type="submit" className="admin-module-publish" disabled={saving}>
                {saving ? "Guardando…" : "Publicar aviso"}
            </button>
        </form>
    );
}

export default function AdministrativeDocumentSettings() {
    const { data, loading, error, reload } = useApiResource(administrativeDocuments.getPrivacyNotice);

    return (
        <section className="admin-module-section" aria-labelledby="settings-documents">
            <h2 id="settings-documents">Documentos del sistema</h2>
            {loading && <AdminSkeleton label="Consultando aviso de privacidad…" count={1} />}
            {error && <p role="alert">No se pudo consultar el aviso. <button type="button" onClick={reload}>Reintentar</button></p>}
            {data && <a className="admin-module-link" href={administrativeDocuments.privacyNoticeUrl(data.version)} target="_blank" rel="noopener">Ver aviso de privacidad publicado</a>}
            {!data && !loading && !error && <p>Aún no se ha publicado el aviso de privacidad.</p>}
            <div className="admin-module-grid">
                <DocumentUpload onSaved={reload} />
            </div>
        </section>
    );
}
