import { useCallback, useState } from "react";
import { ArrowRight, CalendarDays, Ticket, Users } from "lucide-react";
import { NavLink, Navigate, useParams } from "react-router-dom";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminSkeleton from "@/components/admin/AdminSkeleton";
import { useApiResource } from "@/hooks/useApiResource";
import { getWeeklyReport } from "@/services/reports.service";
import { dateLabel } from "./reservations/reservations.data";
import "./AdminModule.css";

const reports = [
  { id: "afluencia", label: "Afluencia", description: "Visitantes de reservaciones atendidas, por fecha de visita.", unit: "visitantes", breakdownLabel: "Visitantes en visitas atendidas", icon: Users, color: "blue" },
  { id: "reservaciones", label: "Reservaciones", description: "Solicitudes recibidas por semana.", unit: "solicitudes", breakdownLabel: "Personas reservadas", icon: CalendarDays, color: "green" },
  { id: "taquilla", label: "Taquilla", description: "Boletos de ventas completadas, por fecha de venta.", unit: "boletos", breakdownLabel: "Boletos vendidos", icon: Ticket, color: "purple" },
] as const;
const number = new Intl.NumberFormat("es-MX");
const standardVisitorTypes = [
  ["NINO", "Niño"],
  ["NINA", "Niña"],
  ["ADOLESCENTE", "Adolescente"],
  ["ADULTO", "Adulto"],
  ["ADULTO_MAYOR", "Adultos mayores"],
] as const;

export default function ReportsPage() {
  const { reportId } = useParams();
  const [weeks, setWeeks] = useState(4);
  const report = reports.find(({ id }) => id === (reportId ?? "afluencia"));
  const reportType = report?.id ?? "afluencia";
  const load = useCallback(() => getWeeklyReport(reportType, weeks), [reportType, weeks]);
  const { data, loading, error, reload } = useApiResource(load);
  if (!report) return <Navigate to="/app/reportes" replace />;

  const values = data ?? [];
  const total = values.reduce((sum, value) => sum + value.value, 0);
  const maximum = Math.max(1, ...values.map(({ value }) => value));
  const byVisitor = new Map<string | null, { name: string; count: number }>(
    standardVisitorTypes.map(([code, name]) => [code, { name, count: 0 }]),
  );
  for (const week of values) {
    for (const { code, name, count } of week.visitors ?? []) {
      const previous = byVisitor.get(code);
      byVisitor.set(code, { name, count: (previous?.count ?? 0) + count });
    }
  }
  const visitorTotal = [...byVisitor.values()].reduce((sum, { count }) => sum + count, 0);

  return (
    <section className="admin-workspace">
      <AdminPageHeader>
        <div>
          <h1 className="admin-page-title">Reportes</h1>
          <p className="admin-page-subtitle">Consulta indicadores de afluencia, reservaciones y taquilla.</p>
        </div>
      </AdminPageHeader>

      <div className="admin-page-body">
        <section className="admin-module-section" aria-labelledby="report-sections">
          <h2 id="report-sections">Tipos de reporte</h2>
          <nav className="admin-module-grid" aria-labelledby="report-sections">
            {reports.map(({ id, label, description, icon: Icon, color }) => (
              <NavLink key={id} end className="admin-module-card" to={id === "afluencia" ? "/app/reportes" : `/app/reportes/${id}`}>
                <span className={`admin-module-icon admin-module-icon--${color}`}><Icon size={20} aria-hidden="true" /></span>
                <h3>{label}</h3>
                <p>{description}</p>
                <span className="admin-module-card-action">Ver reporte <ArrowRight size={16} aria-hidden="true" /></span>
              </NavLink>
            ))}
          </nav>
        </section>

        <section className="admin-module-section" aria-labelledby="report-title">
          <div className="admin-module-toolbar">
            <h2 id="report-title">{report.label} por semana</h2>
            <label>Periodo
              <select value={weeks} onChange={(event) => setWeeks(Number(event.target.value))}>
                <option value={4}>Últimas 4 semanas</option>
                <option value={8}>Últimas 8 semanas</option>
              </select>
            </label>
          </div>

          {loading && <AdminSkeleton label="Cargando reporte…" count={4} />}
          {error && <div className="admin-module-panel" role="alert">{error} <button type="button" className="admin-module-link" onClick={reload}>Reintentar</button></div>}
          {!loading && !error && data && (
            <>
              <div className="admin-module-grid">
                <dl className="admin-module-panel admin-report-summary">
                  <dt>Total de {report.unit}</dt>
                  <dd>{number.format(total)}</dd>
                </dl>
                <dl className="admin-module-panel admin-report-summary">
                  <dt>Promedio semanal</dt>
                  <dd>{number.format(Math.round(total / Math.max(values.length, 1)))}</dd>
                </dl>
              </div>

              {total === 0 && <p className="admin-module-panel">No hay {report.unit} para el periodo seleccionado.</p>}
              <figure className="admin-module-panel" aria-label={report.description}>
                <ol className="admin-report-chart">
                  {values.map(({ startDate, endDate, value }) => (
                    <li key={startDate}>
                      <span>{dateLabel(startDate)}{startDate !== endDate && ` – ${dateLabel(endDate)}`}</span>
                      <span className="admin-report-bar" aria-hidden="true"><span style={{ width: `${value / maximum * 100}%` }} /></span>
                      <strong>{number.format(value)}</strong>
                    </li>
                  ))}
                </ol>
              </figure>

              <section className="admin-module-panel admin-report-breakdown" aria-labelledby="report-breakdown">
                <h3 id="report-breakdown">Desglose por tipo de visitante</h3>
                {reportType === "reservaciones" && <p>Personas registradas en solicitudes sin cancelar del periodo seleccionado.</p>}
                <table aria-labelledby="report-breakdown">
                  <thead><tr><th scope="col">Tipo de visitante</th><th scope="col">{report.breakdownLabel}</th></tr></thead>
                  <tbody>
                    {[...byVisitor].map(([code, { name, count }]) => (
                      <tr key={code ?? "unclassified"}><th scope="row">{name}</th><td>{number.format(count)}</td></tr>
                    ))}
                  </tbody>
                  <tfoot><tr><th scope="row">Total</th><td>{number.format(visitorTotal)}</td></tr></tfoot>
                </table>
              </section>
            </>
          )}
        </section>
      </div>
    </section>
  );
}
