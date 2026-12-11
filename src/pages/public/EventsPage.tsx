import { usePortalContent } from "@/hooks/usePortalContent";
import "./EventsPage.css"
import { useState, useEffect } from "react";
import type { CSSProperties } from "react";
import { ArrowRight } from "lucide-react";
import { eventImageUrl, getEvents, type ApiEvent } from "@/services/eventsApi";
import { getCategoryStyle, normalize } from "@/data/eventCategories";
import EventDetailModal from "@/components/EventDetailModal";
import { SkeletonBlock } from "@/components/admin/AdminSkeleton";



function formatDate(iso: string | null): string {
    if (!iso) return "Fecha por definir";
    const date = new Date(iso);
    const day = date.toLocaleDateString("es-MX", { day: "numeric", month: "short" }).toUpperCase();
    const time = date.toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit", hour12: false });
    return `${day} · ${time}`;
}

function formatCost(cost: number): string {
    if (cost === 0) return "Gratis";
    return cost.toLocaleString("es-MX", { style: "currency", currency: "MXN" });
}

export default function EventsPage() {
    const content = usePortalContent("eventos");
    const [events, setEvents] = useState<ApiEvent[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [selected, setSelected] = useState<{ event: ApiEvent; goToForm: boolean } | null>(null);
    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");

    // Carga única al abrir la página ([] = sin dependencias)
    useEffect(() => {
        // Si el usuario sale de la página antes de que responda la API no se actualiza
        let cancelled = false;

        getEvents()
            .then((data) => {
                if (!cancelled) setEvents(data);
            })
            .catch(() => {
                if (!cancelled) setError("No pudimos cargar los eventos. Intenta de nuevo más tarde.");
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, []);

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search);
        }, 500);

        return () => clearTimeout(timer);
    }, [search]);

    const filteredEvents = events.filter((event) => {
        // Cada palabra se busca por separado
        const words = normalize(debouncedSearch).split(/\s+/).filter(Boolean);
        const text = normalize(`${event.title} ${event.category ?? ""}`);
        return words.every((word) => text.includes(word));
    });

    return (
        <>
            <header className="events-header">
                <div className="container">
                    <p className="events-eyebrow">AGENDA ZIGZAG</p>
                    <h1>{content?.title ?? "Eventos para descubrir juntos"}</h1>
                    <p className="events-subtitle">{content?.description ?? "Actividades especiales, talleres y noches temáticas para toda la familia"}</p>
                </div>

            </header>
            <section className="events-intro">
                <div className="container">
                    <h2>Próximos eventos</h2>
                    <p className="events-intro-text">Consulta fechas, edades y requisitos de acceso.</p>
                </div>
            </section>
            <div className="events-filters-wrapper">
                <div className="container">
                    <div className="events-filters">
                        <input
                            type="text"
                            className="events-search"
                            placeholder="Buscar evento o tema..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                </div>
            </div>
            <div className="container">
                {loading ? (
                    // Tarjetas grises mientras llegan los eventos
                    <div className="events-grid" role="status" aria-label="Cargando eventos">
                        {[0, 1, 2].map((item) => (
                            <article className="event-card" key={item} aria-hidden="true">
                                <SkeletonBlock className="event-skeleton-banner" />
                                <div className="event-body">
                                    <SkeletonBlock className="event-skeleton-title" />
                                    <SkeletonBlock className="event-skeleton-line" />
                                    <SkeletonBlock className="event-skeleton-short" />
                                </div>
                            </article>
                        ))}
                    </div>
                ) : error ? (
                    <p className="events-empty">{error}</p>
                ) : filteredEvents.length > 0 ? (
                    <div className="events-grid">
                        {filteredEvents.map((event) => {
                            const category = getCategoryStyle(event.category);
                            const Icon = category.icon;
                            return (
                                // --event-color es una variable CSS: el .css la usa para
                                // pintar el banner y las pastillas con un solo color
                                <article
                                    className="event-card"
                                    key={event.id}
                                    style={{ "--event-color": category.color } as CSSProperties}
                                >
                                    {event.imageIds.length > 0 ? (
                                        <div className="event-banner event-banner--photo">
                                            <img
                                                className="event-banner-img"
                                                src={eventImageUrl(event.id, event.imageIds[0])}
                                                alt=""
                                                loading="lazy"
                                            />
                                            <span className="event-category">{category.name}</span>
                                        </div>
                                    ) : (
                                        <div className="event-banner">
                                            <div className="event-circle"></div>
                                            <span className="event-category">{category.name}</span>
                                            <div className="event-icon">
                                                <Icon size={22} />
                                            </div>
                                        </div>
                                    )}
                                    <div className="event-body">
                                        <h3>{event.title}</h3>
                                        {event.description && (
                                            <p className="event-description">{event.description}</p>
                                        )}
                                        <div className="event-tags">
                                            {event.audience && (
                                                <span className="event-tag event-tag-audience">Edad recomendada: {event.audience}</span>
                                            )}
                                            <span className="event-tag">{formatDate(event.startDate)}</span>
                                        </div>
                                        <div className="event-footer">
                                            <span className={event.cost === 0 ? "event-cost event-cost-free" : "event-cost"}>
                                                {formatCost(event.cost)}
                                            </span>
                                            <button type="button" className="event-link" onClick={() => setSelected({ event, goToForm: false })}>
                                                Ver detalle <ArrowRight size={14} />
                                            </button>
                                        </div>
                                        {/* Se oculta por ahora: la inscripción irá dentro de la ventana de detalle
                                        <button
                                            type="button"
                                            className="event-card-register"
                                            onClick={() => setSelected({ event, goToForm: true })}
                                        >
                                            Inscribirme
                                        </button>
                                        */}
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                ) : (
                    <p className="events-empty">
                        {events.length === 0
                            ? "Por ahora no hay eventos publicados."
                            : "No encontramos eventos que coincidan con tu búsqueda."}
                    </p>
                )}
            </div>
            {selected && (
                <EventDetailModal event={selected.event} goToForm={selected.goToForm} onClose={() => setSelected(null)} />
            )}
        </>
    )
}