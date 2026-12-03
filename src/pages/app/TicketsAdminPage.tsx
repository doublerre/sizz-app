import { useState } from "react";
import { Link, useMatch, useOutlet } from "react-router-dom";
import { CalendarDays, ChevronLeft, ChevronRight, Clock3, DollarSign, Search, Star, Ticket } from "lucide-react";
import TableActions from "@/components/scholarships/TableActions";
import { useToast } from "@/context/useToast";
import { apiMessage, useApiResource } from "@/hooks/useApiResource";
import { catalogService, type Tariff } from "@/services/catalog.service";
import "./TicketsAdminPage.css";

const money = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 });
const visitDateFormat = new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeZone: "UTC" });
const localDateFormat = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Mexico_City" });
const pageSize = 10;

function tariffStatus(tariff: Tariff, today: string) {
  if (!tariff.active) return { label: "Inactiva", style: "inactive" };
  if (tariff.validFrom > today) return { label: "Programada", style: "season" };
  if (tariff.validUntil && tariff.validUntil < today) return { label: "Vencida", style: "expired" };
  return { label: "Vigente", style: "active" };
}

function TariffCatalog() {
  const toast = useToast();
  const { data, loading, error, reload } = useApiResource(catalogService.listAdminTariffs);
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");
  const [{ today, nextWeek }] = useState(() => {
    const now = Date.now();
    return { today: localDateFormat.format(now), nextWeek: localDateFormat.format(now + 7 * 86400000) };
  });
  const tariffs = data ?? [];
  const currentTariffs = tariffs.filter((tariff) => tariffStatus(tariff, today).style === "active");
  const term = search.trim().toLocaleLowerCase("es-MX");
  const filtered = tariffs.filter((tariff) =>
    (!type || (type === "season") === Boolean(tariff.seasonSpecial)) &&
    (!status || tariffStatus(tariff, today).style === status) &&
    [tariff.ticketName, tariff.internalCode, tariff.activityName, tariff.visitorTypeName].some((name) => name?.toLocaleLowerCase("es-MX").includes(term)),
  );
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const start = (currentPage - 1) * pageSize;
  const visible = filtered.slice(start, start + pageSize);

  async function toggleActive(tariff: Tariff) {
    setActionError("");
    setPendingId(tariff.id);
    try {
      if (tariff.active) await catalogService.deactivateTariff(tariff.id);
      else await catalogService.activateTariff(tariff.id);
      toast.success(tariff.active ? "Tarifa desactivada." : "Tarifa activada.");
      reload();
    } catch (failure) {
      setActionError(apiMessage(failure));
    } finally {
      setPendingId(null);
    }
  }

  return (
    <>
      <section className="tickets-admin__stats" aria-label="Resumen de tarifas">
        <article className="tickets-admin__stat">
          <span className="tickets-admin__stat-icon tickets-admin__stat-icon--blue"><Ticket size={23} /></span>
          <div><span>Vigentes</span><strong>{data ? currentTariffs.length : "—"}</strong></div>
        </article>
        <article className="tickets-admin__stat">
          <span className="tickets-admin__stat-icon tickets-admin__stat-icon--yellow"><CalendarDays size={23} /></span>
          <div><span>Temporada</span><strong>{data ? tariffs.filter((tariff) => tariff.active && tariff.seasonSpecial && (!tariff.validUntil || tariff.validUntil >= today)).length : "—"}</strong></div>
        </article>
        <article className="tickets-admin__stat">
          <span className="tickets-admin__stat-icon tickets-admin__stat-icon--green"><DollarSign size={25} /></span>
          <div><span>Precio promedio vigente</span><strong>{currentTariffs.length ? money.format(currentTariffs.reduce((sum, tariff) => sum + tariff.price, 0) / currentTariffs.length) : "—"}</strong></div>
        </article>
        <article className="tickets-admin__stat">
          <span className="tickets-admin__stat-icon tickets-admin__stat-icon--red"><Clock3 size={23} /></span>
          <div><span>Por vencer</span><strong>{data ? currentTariffs.filter((tariff) => tariff.validUntil && tariff.validUntil <= nextWeek).length : "—"}</strong><small>En los próximos 7 días</small></div>
        </article>
      </section>

      <section className="tickets-admin__catalog" aria-label="Catálogo de tarifas">
        <div className="tickets-admin__filters">
          <label className="tickets-admin__field tickets-admin__search">
            <span>Buscar</span>
            <span className="tickets-admin__input-wrap"><Search size={17} aria-hidden="true" /><input type="search" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Nombre, código o actividad" /></span>
          </label>
          <label className="tickets-admin__field">
            <span>Tipo</span>
            <span className="tickets-admin__select-wrap">
              <select value={type} onChange={(event) => { setType(event.target.value); setPage(1); }}>
                <option value="">Todos</option>
                <option value="permanent">Permanente</option>
                <option value="season">Especial de temporada</option>
              </select>
            </span>
          </label>
          <label className="tickets-admin__field">
            <span>Estado</span>
            <span className="tickets-admin__select-wrap">
              <select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
                <option value="">Todos</option>
                <option value="active">Vigentes</option>
                <option value="season">Programadas</option>
                <option value="inactive">Inactivas</option>
                <option value="expired">Vencidas</option>
              </select>
            </span>
          </label>
          <Link className="tickets-admin__button tickets-admin__button--primary" to="/app/tickets/newticket">+ Nuevo boleto</Link>
        </div>

        <aside className="tickets-admin__season-banner">
          <span className="tickets-admin__season-icon"><Star size={24} fill="currentColor" aria-hidden="true" /></span>
          <div className="tickets-admin__season-copy">
            <strong>Boletos especiales por temporada</strong>
            <small>Define precio, cupo, fechas de venta y vigencia de acceso.</small>
          </div>
          <Link className="tickets-admin__button tickets-admin__button--yellow" to="/app/tickets/newticket?tipo=temporada">Crear temporada</Link>
        </aside>

        {loading && <p className="tickets-admin__empty" role="status">Cargando tarifas…</p>}
        {error && <p className="tickets-admin__empty" role="alert">{error} <button type="button" onClick={() => reload()}>Reintentar</button></p>}
        {actionError && <p className="tickets-admin__empty" role="alert">{actionError}</p>}
        {data && (
          <>
            <div className="tickets-admin__table-scroll">
              <table className="tickets-admin__table">
                <thead><tr><th scope="col">Boleto</th><th scope="col">Categoría</th><th scope="col">Precio</th><th scope="col">Vigencia</th><th scope="col">Estado</th><th scope="col">Acciones</th></tr></thead>
                <tbody>
                  {visible.map((tariff) => {
                    const status = tariffStatus(tariff, today);
                    const state = tariff.seasonSpecial && status.style === "active"
                      ? { label: "Temporada", style: "season" }
                      : status;
                    const from = visitDateFormat.format(new Date(tariff.validFrom));
                    const until = tariff.validUntil && visitDateFormat.format(new Date(tariff.validUntil));
                    return (
                      <tr key={tariff.id}>
                        <td className="tickets-admin__ticket-name">{tariff.ticketName || tariff.activityName}<small>{tariff.visitorTypeName}</small></td>
                        <td>{tariff.seasonSpecial ? "Especial" : "Permanente"}</td>
                        <td>{money.format(tariff.price)}</td>
                        <td>{until ? `${from} – ${until}` : `Desde ${from}`}</td>
                        <td><span className={`tickets-admin__status tickets-admin__status--${state.style}`}>{state.label}</span></td>
                        <td className="tickets-admin__actions-cell">
                          <TableActions name={`${tariff.ticketName || tariff.activityName} · ${tariff.visitorTypeName}`} triggerClassName="tickets-admin__action-trigger" popoverClassName="tickets-admin__action-popover">
                            <Link to={`/app/tickets/${tariff.id}/edit`}>Editar</Link>
                            <button type="button" disabled={pendingId !== null || loading} onClick={() => void toggleActive(tariff)}>
                              {pendingId === tariff.id ? "Guardando…" : tariff.active ? "Desactivar" : "Activar"}
                            </button>
                          </TableActions>
                        </td>
                      </tr>
                    );
                  })}
                  {visible.length === 0 && !loading && !error && <tr><td className="tickets-admin__empty" colSpan={6}>No se encontraron tarifas.</td></tr>}
                </tbody>
              </table>
            </div>
            <footer className="tickets-admin__pagination">
              <span>Mostrando {visible.length ? start + 1 : 0}–{start + visible.length} de {filtered.length} tarifas</span>
              <div className="tickets-admin__page-controls">
                <button aria-label="Página anterior" type="button" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}><ChevronLeft size={17} /></button>
                <span>Página {currentPage} de {pageCount}</span>
                <button aria-label="Página siguiente" type="button" disabled={currentPage === pageCount} onClick={() => setPage(currentPage + 1)}><ChevronRight size={17} /></button>
              </div>
            </footer>
          </>
        )}
      </section>
    </>
  );
}

export default function TicketsAdminPage() {
  const isEditing = Boolean(useMatch("/app/tickets/:tariffId/edit"));
  const outlet = useOutlet();
  return (
    <div className="tickets-admin">
      <header className="tickets-admin__header">
        <div>
          <h1>{outlet ? (isEditing ? "Editar boleto" : "Nuevo boleto") : "Boletos"}</h1>
          <p>Catálogo, precios, vigencias y temporadas</p>
        </div>
        {outlet && <Link className="tickets-admin__button tickets-admin__button--text" to="/app/tickets">Volver a Boletos</Link>}
      </header>
      <main className="tickets-admin__content">
        {outlet ?? <TariffCatalog />}
      </main>
    </div>
  );
}
