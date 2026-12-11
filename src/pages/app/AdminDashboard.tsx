import {
    BarChart3,
    Bell,
    BookBookmark,
    ChevronDown,
    CircleAlert,
    MonitorCheck,
    Plus,
    QrCode,
    Star,
    User,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { adminService, type AdminDashboard as DashboardData } from "@/services/admin.service";
import { useToast } from "@/context/useToast";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminSkeleton, { SkeletonBlock } from "@/components/admin/AdminSkeleton";
import "./AdminDashboard.css";

const DAYS = ["LUN", "MAR", "MIÉ", "JUE", "VIE", "SÁB", "DOM"];

const MODULES = { SALE: "Taquilla", RESERVATION: "Reservaciones", REGISTRATION: "Eventos" };
const PREFIX = { SALE: "Venta", RESERVATION: "Reservación", REGISTRATION: "Inscripción" };

const STATUS: Record<string, { label: string; className: string }> = {
    COMPLETED: { label: "Completada", className: "adm-dashboard-status--completed" },
    ATTENDED: { label: "Atendida", className: "adm-dashboard-status--completed" },
    CONFIRMED: { label: "Confirmada", className: "adm-dashboard-status--published" },
    REGISTERED: { label: "Registrada", className: "adm-dashboard-status--published" },
    PENDING: { label: "Pendiente", className: "adm-dashboard-status--pending" },
    PENDING_VALIDATION: { label: "Pendiente", className: "adm-dashboard-status--pending" },
    CANCELLED: { label: "Cancelada", className: "adm-dashboard-status--generated" },
    NO_SHOW: { label: "No se presentó", className: "adm-dashboard-status--generated" },
};

function greeting(hour: number): string {
    if (hour < 12) return "Buenos días";
    if (hour < 19) return "Buenas tardes";
    return "Buenas noches";
}

// "Jueves, 10 de diciembre de 2026"
function todayLabel(date: Date): string {
    const text = date.toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    return text.charAt(0).toUpperCase() + text.slice(1);
}

// Comparación de visitantes contra ayer; sin visitantes ayer no hay porcentaje
function versusYesterday(today: number, yesterday: number): string | null {
    if (yesterday === 0) return null;
    const change = Math.round(((today - yesterday) / yesterday) * 100);
    return `${change >= 0 ? "+" : ""}${change}% vs. ayer`;
}

function AdminDashboard() {
    const [data, setData] = useState<DashboardData | null>(null);
    const [failed, setFailed] = useState(false);
    const toast = useToast();
    const now = new Date();

    useEffect(() => {
        let cancelled = false;
        adminService
            .getDashboard()
            .then((result) => !cancelled && setData(result))
            .catch(() => {
                if (cancelled) return;
                setFailed(true);
                toast.error("No se pudo cargar el resumen.");
            });
        return () => {
            cancelled = true;
        };
    }, [toast]);

    // La barra más alta ocupa el 80% de la gráfica
    const maxDay = Math.max(1, ...(data?.week ?? []).map((d) => d.general + d.school));
    const change = data ? versusYesterday(data.visitorsToday, data.visitorsYesterday) : null;
    // Si falla la carga se quitan los grises y quedan los guiones
    const loading = !data && !failed;

    return (
        <div className="adm-dashboard">
            <AdminPageHeader>
                <div>
                    <h1 className="admin-page-title">
                        {greeting(now.getHours())}
                        {data?.firstName ? `, ${data.firstName}` : ""}
                    </h1>
                    <p className="admin-page-subtitle">{todayLabel(now)} · Resumen general</p>
                </div>

                <button type="button" className="adm-head_notif" aria-label="Ver notificaciones">
                    <Bell size={18} fill="currentColor" />
                </button>
            </AdminPageHeader>

            <main className="admin-page-body">
                {loading ? (
                    <AdminSkeleton label="Cargando resumen general…" variant="stats" />
                ) : (
                    <section className="adm-stats" aria-label="Resumen general">
                        <article className="adm-stat">
                            <div className="adm-stat__icon adm-stat__icon--blue">
                                <MonitorCheck size={20} />
                            </div>
                            <div>
                                <span className="adm-stat__label">Experiencias activas</span>
                                <div className="adm-stat__value">
                                    {data?.activeExperiences ?? "—"}
                                    {!!data?.newExperiencesThisMonth && (
                                        <span className="adm-stat__hint adm-stat__hint--green">
                                            +{data.newExperiencesThisMonth} este mes
                                        </span>
                                    )}
                                </div>
                            </div>
                        </article>

                        <article className="adm-stat">
                            <div className="adm-stat__icon adm-stat__icon--green">
                                <User size={20} />
                            </div>
                            <div>
                                <span className="adm-stat__label">Visitantes hoy</span>
                                <div className="adm-stat__value">
                                    {data?.visitorsToday ?? "—"}
                                    {change && (
                                        <span className={`adm-stat__hint adm-stat__hint--${change.startsWith("-") ? "yellow" : "green"}`}>
                                            {change}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </article>

                        <article className="adm-stat">
                            <div className="adm-stat__icon adm-stat__icon--yellow">
                                <BookBookmark size={20} />
                            </div>
                            <div>
                                <span className="adm-stat__label">Reservaciones</span>
                                <div className="adm-stat__value">
                                    {data?.reservationsToday ?? "—"}
                                    {!!data?.groupsToReceive && (
                                        <span className="adm-stat__hint adm-stat__hint--yellow">
                                            {data.groupsToReceive} {data.groupsToReceive === 1 ? "grupo" : "grupos"} por recibir
                                        </span>
                                    )}
                                </div>
                            </div>
                        </article>

                        <article className="adm-stat">
                            <div className="adm-stat__icon adm-stat__icon--red">
                                <Star size={20} fill="currentColor" />
                            </div>
                            <div>
                                <span className="adm-stat__label">Satisfacción</span>
                                <div className="adm-stat__value">
                                    {/* Todavía no hay encuestas de satisfacción en el sistema */}
                                    —
                                </div>
                            </div>
                        </article>
                    </section>
                )}

                <section className="adm-dashboard__grid" aria-label="Panel de control">
                    <article className="adm-dashboard-card adm-dashboard-card--traffic">
                        <div className="adm-dashboard-card__header">
                            <div>
                                <h2 className="adm-dashboard-card__title">Afluencia semanal</h2>
                                <p className="adm-dashboard-card__subtitle">Visitantes registrados por día</p>
                            </div>

                            <button type="button" className="adm-dashboard-period">
                                <span>Esta semana</span>
                                <ChevronDown size={15} strokeWidth={2.6} aria-hidden="true" />
                            </button>
                        </div>

                        <div className="adm-dashboard-chart" aria-label="Gráfica de afluencia semanal">
                            <div className="adm-dashboard-chart__grid" aria-hidden="true" />
                            {loading && <SkeletonBlock className="adm-dashboard-chart__loading" />}
                            <div className="adm-dashboard-chart__bars">
                                {(data?.week ?? []).map((item, index) => (
                                    <div className="adm-dashboard-chart__item" key={item.date}>
                                        <div className="adm-dashboard-chart__bar">
                                                <span
                                                    className="adm-dashboard-chart__segment adm-dashboard-chart__segment--blue"
                                                    style={{ height: `${((item.general + item.school) / maxDay) * 80}%` }}
                                                />
                                            <span
                                                className="adm-dashboard-chart__segment adm-dashboard-chart__segment--green"
                                                style={{ height: `${(item.school / maxDay) * 80}%` }}
                                            />
                                        </div>
                                        <span className="adm-dashboard-chart__label">{DAYS[index]}</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="adm-dashboard-chart-legend" aria-label="Nomenclatura de la gráfica">
                                <span className="adm-dashboard-chart-legend__item">
                                    <span className="adm-dashboard-chart-legend__marker adm-dashboard-chart-legend__marker--blue" />
                                    Visitantes generales
                                </span>
                            <span className="adm-dashboard-chart-legend__item">
                                    <span className="adm-dashboard-chart-legend__marker adm-dashboard-chart-legend__marker--green" />
                                    Visitas escolares
                                </span>
                        </div>
                    </article>

                    <aside className="adm-dashboard-card adm-dashboard-card--actions">
                        <h2 className="adm-dashboard-card__title">Acciones rápidas</h2>
                        <p className="adm-dashboard-card__subtitle">Atajos de uso frecuente</p>

                        <div className="adm-dashboard-actions">
                            <Link to="/app/experiences/new" className="adm-dashboard-action adm-dashboard-action--blue" style={{ textDecoration: "none" }}>
                                <span className="adm-dashboard-action__icon">
                                    <Plus size={18} strokeWidth={3} />
                                </span>
                                Nueva experiencia
                            </Link>

                            <Link to="/guide/validar-acceso?scan=1" className="adm-dashboard-action adm-dashboard-action--green" style={{ textDecoration: "none" }}>
                                <span className="adm-dashboard-action__icon">
                                    <QrCode size={18} strokeWidth={2.6} />
                                </span>
                                Abrir lector QR
                            </Link>

                            <button type="button" className="adm-dashboard-action adm-dashboard-action--yellow">
                                <span className="adm-dashboard-action__icon">
                                    <BarChart3 size={18} strokeWidth={2.8} />
                                </span>
                                Generar reporte
                            </button>

                            <button type="button" className="adm-dashboard-action adm-dashboard-action--red">
                                <span className="adm-dashboard-action__icon">
                                    <CircleAlert size={18} strokeWidth={2.8} />
                                </span>
                                Revisar alertas
                            </button>
                        </div>
                    </aside>
                </section>

                <section className="adm-dashboard-card adm-dashboard-activity" aria-labelledby="recent-activity-title">
                    <div className="adm-dashboard-card__header">
                        <div>
                            <h2 id="recent-activity-title" className="adm-dashboard-card__title">
                                Actividad reciente
                            </h2>
                            <p className="adm-dashboard-card__subtitle">Últimos movimientos del sistema</p>
                        </div>

                        <a href="#" className="adm-dashboard-see-all">
                            Ver todo +
                        </a>
                    </div>

                    <div className="adm-dashboard-table-wrap">
                        <table className="adm-dashboard-table">
                            <thead>
                            <tr>
                                <th>Actividad</th>
                                <th>Módulo</th>
                                <th>Responsable</th>
                                <th>Hora</th>
                                <th>Estado</th>
                            </tr>
                            </thead>
                            <tbody>
                            {loading && [0, 1, 2].map((row) => (
                                <tr key={row} aria-hidden="true">
                                    {[0, 1, 2, 3, 4].map((cell) => (
                                        <td key={cell}><SkeletonBlock className="adm-dashboard-table__loading" /></td>
                                    ))}
                                </tr>
                            ))}
                            {data?.recentActivity.length === 0 && (
                                <tr>
                                    <td colSpan={5}>Sin movimientos todavía.</td>
                                </tr>
                            )}
                            {(data?.recentActivity ?? []).map((item, index) => {
                                const status = STATUS[item.status] ?? { label: item.status, className: "adm-dashboard-status--generated" };
                                return (
                                    <tr key={index}>
                                        <td>{PREFIX[item.type]} · {item.title}</td>
                                        <td>{MODULES[item.type]}</td>
                                        <td>{item.responsible || "—"}</td>
                                        <td>{item.time}</td>
                                        <td>
                                            <span className={`adm-dashboard-status ${status.className}`}>
                                                {status.label}
                                            </span>
                                        </td>
                                    </tr>
                                );
                            })}
                            </tbody>
                        </table>
                    </div>
                </section>
            </main>
        </div>
    );
}

export default AdminDashboard;