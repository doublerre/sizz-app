import { administrativeDocuments } from "@/services/administrative-documents.service";
import { useApiResource } from "@/hooks/useApiResource";

export default function PrivacyNoticePage() {
    const { data, loading, error, reload } = useApiResource(administrativeDocuments.getPrivacyNotice);

    return (
        <section className="container" style={{ paddingBlock: "2rem", color: "var(--text-h)" }}>
            <h1>Aviso de privacidad</h1>
            {loading && <p role="status">Consultando el aviso de privacidad…</p>}
            {error && <p role="alert">No se pudo consultar el aviso. <button type="button" onClick={reload}>Reintentar</button></p>}
            {!loading && !error && (data
                ? <a href={administrativeDocuments.privacyNoticeUrl(data.version)} target="_blank" rel="noopener">Abrir aviso de privacidad (PDF)</a>
                : <p>Aún no se ha publicado el aviso de privacidad.</p>)}
        </section>
    );
}
