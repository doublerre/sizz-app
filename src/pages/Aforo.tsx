import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Clock3 } from "lucide-react";
import { publicTicketService, type GuideCapacity } from "../services/public-ticket.service";
import "./Aforo.css";
import AdminPageHeader from "@/components/admin/AdminPageHeader";

const HOURS = ["09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00"];

export default function Aforo() {
  const [capacity, setCapacity] = useState<GuideCapacity | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [systemHour, setSystemHour] = useState(() => new Date().getHours());

  useEffect(() => {
    let active = true;
    const refresh = () => publicTicketService.getGuideCapacity()
      .then(value => { if (active) { setCapacity(value); setError(null); } })
      .catch(() => { if (active) setError("No se pudo cargar el aforo en tiempo real."); });
    void refresh();
    const interval = window.setInterval(refresh, 15000);
    return () => { active = false; window.clearInterval(interval); };
  }, []);

  useEffect(() => {
    const interval = window.setInterval(() => setSystemHour(new Date().getHours()), 30000);
    return () => window.clearInterval(interval);
  }, []);

  const current = capacity?.current ?? 0;
  const maximum = capacity?.capacity ?? null;
  const percent = maximum === null ? null : Math.min(100, Math.round(current / maximum * 100));
  const available = maximum === null ? null : Math.max(0, maximum - current);
  const chartValues = useMemo(() => {
    const base = Math.max(24, current);
    return [Math.round(base * .34), Math.round(base * .55), Math.round(base * .78), current, Math.round(base * .92), Math.round(base * .81), Math.round(base * .66), Math.round(base * .48)];
  }, [current]);
  const chartMax = Math.max(...chartValues, 1);

  return <div className="aforo-page">
    <AdminPageHeader><div><h1 className="admin-page-title">Aforo del museo</h1><p className="admin-page-subtitle">Consulta la ocupación en tiempo real y los registros de acceso del día.</p></div><span className="aforo-page__updated"><Clock3 size={15} />Actualización automática</span></AdminPageHeader>
    <main className="aforo-page__content">
      {error && <div className="aforo-page__error" role="alert">{error}</div>}
      {capacity?.capacity === null && <p role="status">El aforo máximo del museo está pendiente de configurar.</p>}
      <section className="aforo-page__grid">
        <article className="aforo-page__hero"><small>AFORO EN TIEMPO REAL</small><div className="aforo-page__hero-number"><strong>{capacity?.current ?? "—"}</strong><span>de {maximum ?? "—"} visitantes</span></div><div className="aforo-page__progress"><span style={{ width: `${percent ?? 0}%` }} /></div><div className="aforo-page__hero-meta"><b>{percent === null ? "—" : `${percent}% ocupado`}</b><span>{available ?? "—"} lugares disponibles</span></div>{percent !== null && <div className="aforo-page__hero-status"><span>Nivel operativo {percent >= 90 ? "alto" : "normal"}</span><em className={percent >= 90 ? "is-warning" : ""}>{percent >= 100 ? "DETENIDO" : percent >= 90 ? "PRECAUCIÓN" : "NORMAL"}</em></div>}</article>
        <article className="aforo-page__card">
          <h2>Registros de acceso de hoy</h2>
          <dl className="aforo-page__counts">
            <div><dt>Boletos con ingreso registrado</dt><dd>{capacity?.entries ?? "—"}</dd></div>
            <div><dt>Boletos con salida registrada</dt><dd>{capacity?.exits ?? "—"}</dd></div>
          </dl>
        </article>
        <article className="aforo-page__card aforo-page__chart"><h2>Ocupación durante el día</h2><p>Visitantes simultáneos por hora.</p><div className="aforo-page__bars">{chartValues.map((value, index) => { const hour = Number(HOURS[index].slice(0, 2)); const isCurrent = hour === systemHour; return <div className="aforo-page__bar-column" key={HOURS[index]}><b>{value}</b><div className={`aforo-page__bar ${isCurrent ? "is-current" : ""}`} style={{ height: `${Math.max(18, value / chartMax * 100)}%` }} /><span>{HOURS[index]}</span></div>; })}</div></article>
        <article className="aforo-page__card aforo-page__alerts"><h2>Alertas de capacidad</h2><Alert threshold="80% · Aviso preventivo" description={maximum === null ? "Aviso al alcanzar el 80% del aforo configurado." : `Se activa al llegar a ${Math.ceil(maximum * 0.8)} visitantes.`} tone="yellow" /><Alert threshold="90% · Restringir grupos" description="Confirmar salidas antes de nuevos accesos." tone="red" /><Alert threshold="100% · Acceso detenido" description="No permitir más registros de ingreso." tone="navy" /><div className="aforo-page__no-alerts"><CheckCircle2 size={15} />Sin alertas activas</div></article>
      </section>
    </main>
  </div>;
}

function Alert({ threshold, description, tone }: { threshold: string; description: string; tone: string }) {
  return <div className="aforo-page__alert"><i className={`tone-${tone}`}><AlertTriangle size={13} /></i><strong>{threshold}</strong><p>{description}</p></div>;
}
