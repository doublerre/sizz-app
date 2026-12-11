import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, LogOut, TicketCheck, Users } from "lucide-react";
import { publicTicketService, type GuideAccessResult, type GuideCapacity } from "../services/public-ticket.service";
import "./GuideShift.css";
import AdminPageHeader from "@/components/admin/AdminPageHeader";

export default function GuideShift() {
  const navigate = useNavigate();
  const location = useLocation();
  const result = (location.state as { guideAccessResult?: GuideAccessResult } | null)?.guideAccessResult;
  const [capacity, setCapacity] = useState<GuideCapacity | null>(result?.capacity ?? null);
  const [error, setError] = useState<string | null>(null);
  const [nextAction, setNextAction] = useState(() => window.localStorage.getItem("guide-next-action") || "ENTRY");
  const date = new Intl.DateTimeFormat("es-MX", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date());

  useEffect(() => {
    let active = true;
    const refresh = () => publicTicketService.getGuideCapacity()
      .then(value => { if (active) { setCapacity(value); setError(null); } })
      .catch(() => { if (active) setError("No se pudo cargar el aforo. Verifica tu sesión e inténtalo de nuevo."); });
    const onFocus = () => { setNextAction(window.localStorage.getItem("guide-next-action") || "ENTRY"); void refresh(); };
    void refresh();
    const interval = window.setInterval(refresh, 15000);
    window.addEventListener("focus", onFocus);
    return () => { active = false; window.clearInterval(interval); window.removeEventListener("focus", onFocus); };
  }, []);

  const current = capacity?.current ?? null;
  const maximum = capacity?.capacity ?? null;
  const available = maximum !== null && current !== null ? Math.max(0, maximum - current) : null;
  const occupancyPercent = maximum !== null && current !== null ? Math.round(current / maximum * 100) : null;
  const actionLabel = nextAction === "EXIT" ? "Lector QR de salida" : "Abrir lector QR";

  return <div className="guide-shift">
    <AdminPageHeader><div><h1 className="admin-page-title">Inicio de guías</h1><p className="admin-page-subtitle">Resumen operativo del acceso · {date}</p></div></AdminPageHeader>
    <div className="guide-shift__content">
      <section className="guide-shift__stats" aria-label="Resumen del acceso">
        <Stat icon={<Users size={22} />} tone="blue" label="Aforo actual" value={`${current ?? "—"} / ${maximum ?? "—"}`} detail={occupancyPercent === null ? "Capacidad del museo" : `${occupancyPercent}% de capacidad`} />
        <Stat icon={<TicketCheck size={22} />} tone="green" label="Entradas hoy" value={capacity?.entries.toString() ?? "—"} detail="Boletos con ingreso registrado" />
        <Stat icon={<LogOut size={22} />} tone="yellow" label="Salidas hoy" value={capacity?.exits.toString() ?? "—"} detail="Boletos con salida registrada" />
        <Stat icon={<Users size={22} />} tone="red" label="Lugares disponibles" value={available?.toString() ?? "—"} detail="Capacidad restante del museo" />
      </section>
      <section className="guide-shift__grid">
        <article className="guide-shift__card guide-shift__action-card" id="validar">
          <h2>Acción principal</h2>
          <div className="guide-shift__scan-banner"><small>CONTROL DE AFORO</small><strong>{nextAction === "EXIT" ? "Registrar salida de visitantes" : "Registrar entrada de visitantes"}</strong><p>{current ?? "—"} personas dentro · máximo {maximum ?? "—"} personas.</p></div>
          <button type="button" className="guide-shift__scan-button" onClick={() => navigate("/guide/validar-acceso?scan=1", { state: { fromGuideShift: true } })}>{actionLabel}<ArrowRight size={18} /></button>
          {result && <p className="guide-shift__scan-feedback" role="status">{result.action === "ENTRY" ? "Entrada registrada" : "Salida registrada"}. Visitantes: {result.visitors}.</p>}
          {error && <p className="guide-shift__scan-feedback" role="alert">{error}</p>}
          {capacity?.capacity === null && <p className="guide-shift__scan-feedback" role="status">El aforo máximo del museo está pendiente de configurar.</p>}
          <h2 className="guide-shift__subheading">Aforo del día</h2>
          <div className="guide-shift__group"><span><strong>{current ?? "—"} personas dentro</strong><small>{available ?? "—"} lugares disponibles</small></span></div>
        </article>
        <article className="guide-shift__card guide-shift__activity-card" id="historial">
          <div className="guide-shift__card-heading"><div><h2>Registro de acceso</h2><p>El aforo se actualiza al registrar entradas y salidas.</p></div></div>
          <div className="guide-shift__activity-list">
            <div className="guide-shift__activity"><span>Entradas del día</span><strong>{capacity?.entries ?? "—"}</strong><em className="guide-shift__status guide-shift__status--success">Registradas</em></div>
            <div className="guide-shift__activity"><span>Salidas del día</span><strong>{capacity?.exits ?? "—"}</strong><em className="guide-shift__status guide-shift__status--warning">Registradas</em></div>
            <div className="guide-shift__activity"><span>Capacidad máxima</span><strong>{maximum ?? "—"}</strong><em className="guide-shift__status">Personas</em></div>
          </div>
        </article>
      </section>
    </div>
  </div>;
}

function Stat({ icon, tone, label, value, detail }: { icon: React.ReactNode; tone: string; label: string; value: string; detail: string }) {
  return <article className="guide-shift__stat"><span className={`guide-shift__stat-icon guide-shift__stat-icon--${tone}`}>{icon}</span><div><small>{label}</small><strong>{value}</strong><em>{detail}</em></div></article>;
}
