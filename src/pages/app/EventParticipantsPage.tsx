import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Download, Ticket, Users } from "lucide-react";
import {
    getAllEvents,
    getParticipantDocument,
    getParticipants,
    type ApiEvent,
    type Participant,
} from "@/services/eventsApi";
import { useToast } from "@/context/useToast";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminSkeleton, { SkeletonBlock } from "@/components/admin/AdminSkeleton";
import "./EventsAdminPage.css";

function formatDate(iso: string): string {
    return new Date(iso).toLocaleString("es-MX", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
    });
}

// Una columna por pregunta; si hubo varias versiones del formulario se juntan sin repetir
function answerColumns(participants: Participant[]): string[] {
    const labels = new Set<string>();
    participants.forEach((p) => p.answers.forEach((a) => labels.add(a.label)));
    return [...labels];
}

function answerOf(participant: Participant, label: string): string | null {
    return participant.answers.find((a) => a.label === label)?.value ?? null;
}

// La ventana se abre antes de pedir el archivo; si se abre después, el navegador la bloquea
async function openDocument(eventId: string, participantId: string, fieldId: string, onError: (message: string) => void) {
    const tab = window.open("", "_blank");
    try {
        const url = URL.createObjectURL(await getParticipantDocument(eventId, participantId, fieldId));
        if (tab) tab.location.href = url;
        setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch {
        tab?.close();
        onError("No se pudo abrir el documento.");
    }
}

// Excel necesita el BOM para mostrar correctamente los acentos.
function downloadCsv(event: ApiEvent | null, participants: Participant[], columns: string[]) {
    // Evita que Excel interprete los valores como fórmulas.
    const quote = (v: string | null) => {
        const text = v ?? "";
        const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
        return `"${safe.replace(/"/g, '""')}"`;
    };

    const charged = (event?.cost ?? 0) > 0;
    const rows = [
        ["Folio", "Nombre", "Correo", "Teléfono", "Fecha de inscripción", ...(charged ? ["Pago"] : []), ...columns],
        ...participants.map((p) => [
            p.folio,
            p.name,
            p.email,
            p.phone,
            formatDate(p.registeredAt),
            ...(charged ? [p.paid ? "Pagado" : "Pendiente"] : []),
            ...columns.map((label) => answerOf(p, label)),
        ]),
    ];

    const csv =
        "\uFEFF" +
        rows.map((r) => r.map(quote).join(",")).join("\n");

    const link = document.createElement("a");
    const url = URL.createObjectURL(
        new Blob([csv], { type: "text/csv;charset=utf-8" })
    );

    link.href = url;
    link.download = `inscritos-${(event?.title ?? "evento")
        .toLowerCase()
        .replace(/\s+/g, "-")}.csv`;

    link.click();

    // Se libera después para evitar cancelar la descarga.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function EventParticipantsPage() {
    const { id } = useParams();
    const toast = useToast();
    const [participants, setParticipants] = useState<Participant[]>([]);
    const [event, setEvent] = useState<ApiEvent | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        // La ruta /app/eventos/:id/inscritos siempre trae id
        if (!id) return;

        // Evita actualizar el estado si el componente se desmonta.
        let cancelled = false;

        Promise.all([getParticipants(id), getAllEvents()])
            .then(([people, events]) => {
                if (cancelled) return;

                setParticipants(people);
                setEvent(events.find((e) => e.id === id) ?? null);
            })
            .catch(() => {
                if (!cancelled) {
                    setError("No pudimos cargar los inscritos.");
                }
            })
            .finally(() => {
                if (!cancelled) {
                    setLoading(false);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [id]);

    const capacity = event?.capacity ?? null;
    // El pago solo aplica a eventos con costo; se cobra en taquilla
    const charged = (event?.cost ?? 0) > 0;
    const columns = useMemo(() => answerColumns(participants), [participants]);

    return (
        <div className="admin-event-page">
            <AdminPageHeader>
                <div>
                    <div className="admin-event-title-row">
                        <Link to="/app/eventos" className="admin-event-back" aria-label="Volver a eventos">
                            <ArrowLeft size={16} />
                        </Link>
                        <h1 className="admin-page-title">Inscritos</h1>
                    </div>
                    {loading ? (
                        <SkeletonBlock className="admin-loading-subtitle" />
                    ) : (
                        <p className="admin-page-subtitle">{event?.title ?? "Evento"}</p>
                    )}
                </div>

                <button
                    type="button"
                    className="admin-page-action admin-event-btn"
                    disabled={participants.length === 0}
                    onClick={() => downloadCsv(event, participants, columns)}
                >
                    <Download size={16} /> Exportar CSV
                </button>
            </AdminPageHeader>
            <div className="admin-page-body">
                {loading ? (
                    <AdminSkeleton label="Cargando resumen de inscritos…" variant="stats" count={3} />
                ) : (
                    <section className="admin-event-stats">
                        <div className="admin-event-stat">
                            <span className="admin-event-stat__icon admin-event-stat__icon--blue">
                                <Users size={20} />
                            </span>
                            <div>
                                <span className="admin-event-stat__label">Inscritos</span>
                                <strong className="admin-event-stat__value">{participants.length}</strong>
                            </div>
                        </div>

                        <div className="admin-event-stat">
                            <span className="admin-event-stat__icon admin-event-stat__icon--yellow">
                                <Ticket size={20} />
                            </span>
                            <div>
                                <span className="admin-event-stat__label">Aforo</span>
                                <strong className="admin-event-stat__value">{capacity ?? "Sin límite"}</strong>
                            </div>
                        </div>

                        <div className="admin-event-stat">
                            <span className="admin-event-stat__icon admin-event-stat__icon--green">
                                <CheckCircle2 size={20} />
                            </span>
                            <div>
                                <span className="admin-event-stat__label">Lugares disponibles</span>
                                <strong className="admin-event-stat__value">{capacity === null ? "—" : Math.max(capacity - participants.length, 0)}</strong>
                            </div>
                        </div>
                    </section>
                )}

                {loading ? (
                    <AdminSkeleton label="Cargando inscritos…" />
                ) : (
                    <section className="admin-event-card admin-event-card--table">
                        {error ? (
                            <p className="admin-event-empty">{error}</p>
                        ) : participants.length === 0 ? (
                            <p className="admin-event-empty">
                                Todavía no hay inscritos en este evento.
                            </p>
                        ) : (
                            <div className="admin-event-table-wrap">
                                <table className="admin-event-table">
                                    <thead>
                                        <tr>
                                            <th>Folio</th>
                                            <th>Nombre</th>
                                            <th>Correo</th>
                                            <th>Teléfono</th>
                                            <th>Inscripción</th>
                                            {charged && <th>Pago</th>}
                                            {columns.map((label) => (
                                                <th key={label}>{label}</th>
                                            ))}
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {participants.map((p) => (
                                            <tr key={p.id}>
                                                <td>
                                                    <strong>{p.folio}</strong>
                                                </td>
                                                <td>{p.name}</td>
                                                <td>{p.email}</td>
                                                <td>{p.phone ?? "—"}</td>
                                                <td>{formatDate(p.registeredAt)}</td>
                                                {charged && (
                                                    <td>
                                                        <span className={`admin-event-badge admin-event-badge--${p.paid ? "published" : "draft"}`}>
                                                            {p.paid ? "Pagado" : "Pendiente"}
                                                        </span>
                                                    </td>
                                                )}
                                                {columns.map((label) => {
                                                    const answer = p.answers.find((a) => a.label === label);
                                                    return (
                                                        <td key={label}>
                                                            {answer?.file ? (
                                                                <button
                                                                    type="button"
                                                                    className="admin-event-btn admin-event-btn--ghost admin-event-btn--small"
                                                                    onClick={() => openDocument(id!, p.id, answer.fieldId, toast.error)}
                                                                >
                                                                    Ver documento
                                                                </button>
                                                            ) : (
                                                                answer?.value ?? "—"
                                                            )}
                                                        </td>
                                                    );
                                                })}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </section>
                )}
            </div>
        </div>
    );
}
