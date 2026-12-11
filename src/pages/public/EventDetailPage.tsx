import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CalendarDays, Clock, MapPin, Ticket, Users } from "lucide-react";
import { getEvent, type ApiEvent } from "@/services/eventsApi";
import { getCategoryStyle } from "@/data/eventCategories";
import { formatCost, formatLongDate, formatTimeRange, hasEnded, registrationClosed } from "@/utils/eventFormat";
import EventGallery from "@/components/EventGallery";
import "./EventDetailPage.css";
import EventRegistrationForm from "@/components/EventRegistrationForm";
import { SkeletonBlock } from "@/components/admin/AdminSkeleton";


type Result = {
    id: string;
    event: ApiEvent | null;
    finished: boolean;
};

export default function EventDetailPage() {
    const { id } = useParams();
    const [result, setResult] = useState<Result | null>(null);
    // Igual que en la ventana: primero la información
    const [registering, setRegistering] = useState(false);

    useEffect(() => {
        if (!id) return;

        let cancelled = false;

        getEvent(id)
            .then((event) => {
                if (cancelled) return;
                setResult({ id, event, finished: hasEnded(event.startDate, event.endDate) });
            })
            .catch(() => {
                if (!cancelled) {
                    setResult({ id, event: null, finished: false });
                }
            });

        return () => {
            cancelled = true;
        };
    }, [id]);

    const loading = result === null || result.id !== id;

    // Mientras carga se ve la forma de la página en gris
    if (loading) {
        return (
            <div className="event-detail" role="status" aria-label="Cargando evento">
                <header className="event-detail-hero" aria-hidden="true">
                    <div className="container">
                        <SkeletonBlock className="event-detail-skeleton event-detail-skeleton--title" />
                        <SkeletonBlock className="event-detail-skeleton event-detail-skeleton--short" />
                    </div>
                </header>

                <div className="container event-detail-body" aria-hidden="true">
                    <section className="event-detail-main">
                        <SkeletonBlock className="event-detail-skeleton--heading" />
                        <SkeletonBlock className="event-detail-skeleton--line" />
                        <SkeletonBlock className="event-detail-skeleton--line" />
                        <SkeletonBlock className="event-detail-skeleton--short" />
                    </section>
                    <aside className="event-detail-card">
                        <SkeletonBlock className="event-detail-skeleton--line" />
                        <SkeletonBlock className="event-detail-skeleton--short" />
                        <SkeletonBlock className="event-detail-skeleton--line" />
                        <SkeletonBlock className="event-detail-skeleton--short" />
                    </aside>
                </div>
            </div>
        );
    }

    if (!result.event) {
        return (
            <div className="container event-detail-missing">
                <h1>No encontramos este evento</h1>
                <p>Puede que ya no esté disponible o que el enlace sea incorrecto.</p>

                <Link
                    to="/eventos"
                    className="event-detail-back event-detail-back--dark"
                >
                    <ArrowLeft size={16} /> Ver todos los eventos
                </Link>
            </div>
        );
    }

    const { event, finished } = result;
    const closed = !finished && registrationClosed(event.closesAt);
    const category = getCategoryStyle(event.category);
    const Icon = category.icon;

    return (
        <div
            className="event-detail"
            style={{ "--event-color": category.color } as CSSProperties}
        >
            <header className="event-detail-hero">
                <div className="container">
                    <Link to="/eventos" className="event-detail-back">
                        <ArrowLeft size={16} /> Volver a eventos
                    </Link>

                    <span className="event-detail-category">
                        <span className="event-detail-category-icon">
                            <Icon size={16} />
                        </span>
                        {category.name}
                    </span>

                    <h1>{event.title}</h1>

                    {event.audience && (
                        <p className="event-detail-audience">
                            {event.audience}
                        </p>
                    )}
                </div>
            </header>

            <div className="container event-detail-body">
                <section className="event-detail-main">
                    <EventGallery eventId={event.id} imageIds={event.imageIds} title={event.title} />
                    <h2>Sobre este evento</h2>
                    <p>
                        {event.description ??
                            "Pronto compartiremos más detalles de este evento."}
                    </p>
                </section>

                <aside className="event-detail-card">
                    {/* Paso 1: datos del evento */}
                    <div hidden={registering}>
                        {(finished || closed) && (
                            <p className="event-detail-finished">
                                {finished ? "Este evento ya terminó." : "Las inscripciones ya cerraron."}
                            </p>
                        )}

                        <dl className="event-detail-facts">
                            <div>
                                <dt>
                                    <CalendarDays size={16} /> Fecha
                                </dt>
                                <dd>{formatLongDate(event.startDate)}</dd>
                            </div>

                            <div>
                                <dt>
                                    <Clock size={16} /> Horario
                                </dt>
                                <dd>
                                    {formatTimeRange(
                                        event.startDate,
                                        event.endDate
                                    )}
                                </dd>
                            </div>

                            {event.venue && (
                                <div>
                                    <dt>
                                        <MapPin size={16} /> Sede
                                    </dt>
                                    <dd>{event.venue}</dd>
                                </div>
                            )}

                            {event.capacity !== null && (
                                <div>
                                    <dt>
                                        <Users size={16} /> Aforo
                                    </dt>
                                    <dd>{event.capacity} personas</dd>
                                </div>
                            )}

                            <div>
                                <dt>
                                    <Ticket size={16} /> Costo
                                </dt>
                                <dd>{formatCost(event.cost)}</dd>
                            </div>
                        </dl>

                        {!finished && !closed && (
                            <button
                                type="button"
                                className="event-detail-cta"
                                onClick={() => setRegistering(true)}
                            >
                                Inscribirme
                            </button>
                        )}
                    </div>

                    {/* Paso 2: formulario. Solo se oculta, así no se borra lo escrito al regresar */}
                    {!finished && !closed && (
                        <div hidden={!registering}>
                            <button
                                type="button"
                                className="event-detail-form-back"
                                onClick={() => setRegistering(false)}
                            >
                                <ArrowLeft size={16} /> Volver al evento
                            </button>
                            <EventRegistrationForm eventId={event.id} />
                        </div>
                    )}
                </aside>
            </div>
        </div>
    );
}
