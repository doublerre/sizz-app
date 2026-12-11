import { useEffect, useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Download, Search, Wallet } from "lucide-react";
import { salesHistoryService, type SaleHistoryRecord } from "../services/sales-history.service";
import { publicTicketService } from "../services/public-ticket.service";
import { formatMoney } from "../utils/money";
import { exportSalesReport } from "../utils/sales-report";
import ReservationCalendar from "../components/ReservationCalendar";
import { useAuth } from "../context/useAuth";
import "./HistoryIncome.css";
import AdminPageHeader from "@/components/admin/AdminPageHeader";

const money = (amount: number) => formatMoney(amount);
const pageSize = 8;

export default function HistoryIncome() {
  const { user } = useAuth();
  const canSeeIncomeSummary = user?.role === "ADMIN";
  const [records, setRecords] = useState<SaleHistoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [payment, setPayment] = useState("Todos");
  const [date, setDate] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    salesHistoryService.getSales()
      .then(async sales => {
        if (!active) return;
        return Promise.all(sales.map(async record => {
          if (record.status === "Cancelado") return record;
          try {
            const state = await publicTicketService.getGuideTicketState(record.folio);
            return { ...record, status: state.action === "DONE" ? "Finalizado" as const : "Activo" as const };
          } catch {
            // Si el endpoint de guías no está disponible, conservamos el estado de venta.
            return record;
          }
        }));
      })
      .then(sales => { if (active && sales) setRecords(sales); })
      .catch(() => { if (active) setError("No se pudo cargar el historial de ingresos. Intenta nuevamente."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [loadAttempt]);


  const retry = () => {
    setLoading(true);
    setError(null);
    setLoadAttempt(attempt => attempt + 1);
  };

  const completed = useMemo(() => records.filter(record => record.status !== "Cancelado"), [records]);
  const totalIncome = completed.reduce((sum, record) => sum + record.total, 0);
  const cashIncome = completed.reduce((sum, record) => sum + record.cashAmount, 0);
  const cardIncome = completed.reduce((sum, record) => sum + record.cardAmount, 0);

  const filtered = useMemo(() => records.filter(record => {
    const matchesSearch = `${record.folio} ${record.payment}`.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase());
    return matchesSearch && (payment === "Todos" || record.payment === payment) && (!date || record.date === date);
  }), [records, search, payment, date]);
  const markedDates = useMemo(() => new Set(records.map(record => record.date)), [records]);
  const totalPages = Math.ceil(filtered.length / pageSize);
  const currentPage = totalPages ? Math.min(page, totalPages) : 0;
  const visible = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const changeFilter = (setter: (value: string) => void, value: string) => { setter(value); setPage(1); };

  return <div className="history-income">
    <AdminPageHeader>
      <div><h1 className="admin-page-title">Historial de ingresos</h1><p className="admin-page-subtitle">Consulta los ingresos registrados en taquilla.</p></div>
      <span className="history-income__date"><CalendarDays size={16} />{new Intl.DateTimeFormat("es-MX", { dateStyle: "long" }).format(new Date())}</span>
    </AdminPageHeader>
    <main className="history-income__content">
      <section className="history-income__stats" aria-label="Resumen de movimientos">
        {canSeeIncomeSummary && (
          <>
            <Stat label="Ingresos totales" value={money(totalIncome)} detail={`${completed.length} operaciones completadas`} tone="blue" />
            <Stat label="Ingresos en efectivo" value={money(cashIncome)} detail="Pagos recibidos en efectivo" tone="green" />
            <Stat label="Ingresos con tarjeta" value={money(cardIncome)} detail="Pagos recibidos con tarjeta" tone="yellow" />
          </>
        )}
        <Stat label="Operaciones registradas" value={String(records.length)} detail={`${records.filter(record => record.status === "Cancelado").length} cancelaciones`} tone="red" />
      </section>

      {error && <div className="history-income__error" role="alert"><span>{error}</span><button type="button" onClick={retry}>Reintentar</button></div>}

      <section className="history-income__panel" aria-label="Detalle de ingresos">
        <div className="history-income__panel-heading"><div><span className="history-income__panel-icon"><Wallet size={19} /></span><div><h2>Movimientos</h2><p>Detalle de las ventas y sus formas de pago</p></div></div>
          <button className="history-income__export" type="button" onClick={() => exportSalesReport(filtered, "ingresos")} disabled={!filtered.length}><Download size={16} />Exportar reporte</button>
        </div>
        <div className="history-income__filters">
          <label className="history-income__search"><span>Buscar movimiento</span><div><Search size={16} /><input value={search} onChange={event => changeFilter(setSearch, event.target.value)} placeholder="Folio o forma de pago" /></div></label>
          <label className="history-income__date-filter"><span>Fecha</span><ReservationCalendar value={date} markedDates={markedDates} variant="sales" onChange={value => { setDate(value); setPage(1); }} /></label>
          <label><span>Método de pago</span><select value={payment} onChange={event => changeFilter(setPayment, event.target.value)}><option>Todos</option><option>Efectivo</option><option>Tarjeta</option><option>Pago mixto</option><option>Sin pago</option></select></label>
        </div>
        <div className="history-income__table-wrap"><table className="history-income__table"><thead><tr><th>Folio</th><th>Fecha y hora</th><th>Método de pago</th><th>Efectivo</th><th>Tarjeta</th><th>Total</th><th>Estado</th></tr></thead>
          <tbody>{visible.map(record => <tr key={record.folio}>
            <td className="history-income__folio">{record.folio}</td><td>{record.date} <small>{record.time}</small></td><td>{record.payment}</td>
            <td>{money(record.cashAmount)}</td><td>{money(record.cardAmount)}</td><td className="history-income__amount">{money(record.total)}</td>
            <td><span className={`history-income__status ${record.status === "Activo" ? "is-active" : record.status === "Finalizado" ? "is-finished" : "is-cancelled"}`}>{record.status}</span></td>
          </tr>)}</tbody></table>
          {loading && <p className="history-income__empty" role="status">Cargando ingresos…</p>}
          {!loading && !error && !filtered.length && <p className="history-income__empty">No hay ingresos que coincidan con los filtros.</p>}
        </div>
        <footer className="history-income__footer"><span>{filtered.length ? `Mostrando ${(currentPage - 1) * pageSize + 1}–${Math.min(currentPage * pageSize, filtered.length)} de ${filtered.length} movimientos` : "Sin movimientos para mostrar"}</span>
          <nav className="history-income__pagination" aria-label="Paginación">
            <button type="button" aria-label="Página anterior" disabled={currentPage <= 1} onClick={() => setPage(value => value - 1)}><ChevronLeft size={16} /></button>
            {Array.from({ length: totalPages }, (_, index) => index + 1).map(number => <button type="button" key={number} className={number === currentPage ? "is-current" : ""} onClick={() => setPage(number)}>{number}</button>)}
            <button type="button" aria-label="Página siguiente" disabled={!currentPage || currentPage >= totalPages} onClick={() => setPage(value => value + 1)}><ChevronRight size={16} /></button>
          </nav>
        </footer>
      </section>
    </main>
  </div>;
}

function Stat({ label, value, detail, tone }: { label: string; value: string; detail: string; tone: string }) {
  return <article className="history-income__stat"><span className={`history-income__stat-icon tone-${tone}`}>${tone === "blue" ? "$" : tone === "green" ? "●" : tone === "yellow" ? "▤" : "↗"}</span><div><small>{label}</small><strong>{value}</strong><em>{detail}</em></div></article>;
}
