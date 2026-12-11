import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Search } from 'lucide-react';
import { isAxiosError } from 'axios';
import { Sidebar } from '../components/SideBarBox';
import ReservationCalendar from '../components/ReservationCalendar';
import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';
import { getLocalDateKey, salesHistoryService } from '../services/sales-history.service';
import type { SaleHistoryRecord } from '../services/sales-history.service';
import './SalesHistory.css';
import { formatMoney } from '../utils/money';
import { exportSalesReport } from '../utils/sales-report';
import AdminPageHeader from '@/components/admin/AdminPageHeader';

/*formato dinero mx*/
const formatCurrency = (amount: number) => formatMoney(amount);

const roleLabels: Record<string, string> = {
    ADMIN: 'Administrador',
    CASHIER: 'Taquilla',
    GUIDE: 'Guía',
    SCHOLARSHIP_MANAGER: 'Gestor Becas',
    USER: 'Visitante',
};

interface SalesHistoryProps {
    sales?: SaleHistoryRecord[];
}

export const SalesHistory = ({ sales }: SalesHistoryProps) => {
    const { user } = useAuth();
    const toast = useToast();
    const userName = user?.sub ?? 'Usuario';
    const userRole = user ? roleLabels[user.role] ?? user.role : '';
	const [search, setSearch] = useState('');
	const [status, setStatus] = useState('Todos');
    const [date, setDate] = useState<string | null>(null);
    const [page, setPage] = useState(1);
    const [storedSales, setStoredSales] = useState<SaleHistoryRecord[]>([]);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(sales === undefined);
    const [cancellingFolio, setCancellingFolio] = useState<string | null>(null);
    const [saleToCancel, setSaleToCancel] = useState<SaleHistoryRecord | null>(null);
    const [cancellationReason, setCancellationReason] = useState('');
    const [confirmCancellation, setConfirmCancellation] = useState(false);
    const pageSize = 5;

    //Carga las ventas, sino se han recibido como prop, desde el servicio de historial de ventas.
    useEffect(() => {
        if (sales !== undefined) return;
        let isActive = true;

        const refreshSales = () => salesHistoryService.getSales()
            .then((loadedSales) => {
                if (isActive) {
                    setStoredSales(loadedSales);
                    setLoadError(null);
                }
            })
            .catch(() => {
                if (isActive) {
                    setLoadError('No se pudo cargar el historial de ventas desde el servidor.');
                }
            })
            .finally(() => {
                if (isActive) setIsLoading(false);
            });

        void refreshSales();
        window.addEventListener('focus', refreshSales);
        return () => {
            isActive = false;
            window.removeEventListener('focus', refreshSales);
        };
    }, [sales]);

    const allSales = sales ?? storedSales;
    const markedDates = useMemo(
        () => new Set(allSales.flatMap((sale) => sale.date ? [sale.date] : [])),
        [allSales],
    );

    const visibleSales = useMemo(() => allSales.filter((sale) => {
		const matchesSearch = `${sale.folio} ${sale.payment}`.toLowerCase().includes(search.toLowerCase());
		const matchesStatus = status === 'Todos' || sale.status === status;
        const matchesDate = !date || sale.date === date;
        return matchesSearch && matchesStatus && matchesDate;
    }), [allSales, search, status, date]);

    //cantidad de páginas se calcula con las ventas filtradas y el tamaño de página.
    const totalPages = Math.ceil(visibleSales.length / pageSize);
    const currentPage = totalPages === 0 ? 0 : Math.min(page, totalPages);
    const pageSales = visibleSales.slice((currentPage - 1) * pageSize, currentPage * pageSize);
    const firstResult = visibleSales.length === 0 ? 0 : (currentPage - 1) * pageSize + 1;
    const lastResult = Math.min(currentPage * pageSize, visibleSales.length);

    // tarjetas resumen - datos recibidos.
    const activeSales = allSales.filter((sale) => sale.status === 'Activo');
    const salesToday = activeSales.filter((sale) => sale.date === getLocalDateKey());
    const totalAmountToday = salesToday.reduce((sum, sale) => sum + sale.total, 0);
    const ticketCount = activeSales.reduce((sum, sale) => sum + sale.tickets, 0);
    const cancelledCount = allSales.filter((sale) => sale.status === 'Cancelado').length;
    // Al cambiar un filtro, la tabla vuelve a la primera página para evitar páginas vacías.
    const updateSearch = (value: string) => {
        setSearch(value);
        setPage(1);
    };

    const updateStatus = (value: string) => {
        setStatus(value);
        setPage(1);
    };

    //Función para reintentar la carga por si no cargo
    const retryLoadSales = () => {
        setIsLoading(true);
        setLoadError(null);
        salesHistoryService.getSales()
            .then(setStoredSales)
            .catch(() => setLoadError('No se pudo cargar el historial de ventas desde el servidor.'))
            .finally(() => setIsLoading(false));
    };
    //Cancelación de venta. Si no se agrega un motivo se manda llamar un toast.
    const cancelSale = async (sale: SaleHistoryRecord, reason: string) => {
        if (!reason.trim()) {
            toast.error('El motivo de cancelación es obligatorio.');
            return;
        }

        const cardStatus = sale.cardAmount > 0
            ? `Tarjeta: ${formatCurrency(sale.cardAmount)} (reembolso pendiente de procesar en la terminal).`
            : 'No hay importe pagado con tarjeta.'; //Solo es provisional ya que no se ejecuta niguna terminal
        const confirmed = Boolean(
            `Importe a devolver: ${formatCurrency(sale.total)}\n` +
            `Efectivo: ${formatCurrency(sale.cashAmount)}\n${cardStatus}\n` +
            '¿Confirmas la cancelación?',
        );
        if (!confirmed) return;

        setCancellingFolio(sale.folio);
        try {
            await salesHistoryService.cancelSale(sale.folio, reason.trim());
            toast.success(`Venta ${sale.folio} cancelada y devolución registrada.`);
            setSaleToCancel(null);
            setCancellationReason('');
            setConfirmCancellation(false);
        } catch (error: unknown) {
            const message = isAxiosError<{ message?: string }>(error)
                ? error.response?.data?.message
                : null;
            toast.error(message ?? 'No se pudo cancelar la venta. Verifica tu sesión y el turno abierto.');
            if (isAxiosError(error) && error.response?.status === 409 && sales === undefined) {
                setSaleToCancel(null);
                setCancellationReason('');
                setConfirmCancellation(false);
                retryLoadSales();
            }
            setCancellingFolio(null);
            return;
        }

        try {
            setStoredSales(await salesHistoryService.getSales());
        } catch {
            toast.error('La cancelación se registró, pero no se pudo actualizar el historial.');
        } finally {
            setCancellingFolio(null);
        }
    };

	return (
		<div className="history-layout">
			<Sidebar userName={userName} userRole={userRole} />
			<main className="history-main">
				<AdminPageHeader><div><h1 className="admin-page-title">Historial de ventas</h1><p className="admin-page-subtitle">Consulta, reimprime o cancela operaciones.</p></div></AdminPageHeader>
				<div className="history-body">
                    {saleToCancel && (
                        <div className="sale-cancel-toast" role="dialog" aria-modal="true" aria-labelledby="sale-cancel-title">
                            <div className="sale-cancel-toast__heading">
                                <div><strong id="sale-cancel-title">Cancelar venta {saleToCancel.folio}</strong><p>Confirma la devolución e indica el motivo.</p></div>
                                <button type="button" aria-label="Cerrar" onClick={() => { setSaleToCancel(null); setCancellationReason(''); setConfirmCancellation(false); }}>×</button>
                            </div>
                            <div className="sale-cancel-toast__amounts"><span>Total <b>{formatCurrency(saleToCancel.total)}</b></span><span>Efectivo <b>{formatCurrency(saleToCancel.cashAmount)}</b></span><span>Tarjeta <b>{formatCurrency(saleToCancel.cardAmount)}</b></span></div>

                            {!confirmCancellation ? <><label className="sale-cancel-toast__field"><span>Motivo de cancelación</span><textarea value={cancellationReason} onChange={(event) => setCancellationReason(event.target.value)} placeholder="Escribe el motivo" autoFocus rows={2} /></label><div className="sale-cancel-toast__actions"><button type="button" className="sale-cancel-toast__secondary" onClick={() => { setSaleToCancel(null); setCancellationReason(''); }}>Cerrar</button><button type="button" className="sale-cancel-toast__primary" disabled={!cancellationReason.trim()} onClick={() => setConfirmCancellation(true)}>Continuar</button></div></> : <div className="sale-cancel-toast__confirmation"><strong>Confirmar cancelación</strong><p>La devolución se registrará y no podrá deshacerse.</p><div className="sale-cancel-toast__actions"><button type="button" className="sale-cancel-toast__secondary" onClick={() => setConfirmCancellation(false)}>Volver</button><button type="button" className="sale-cancel-toast__primary" disabled={cancellingFolio !== null} onClick={() => void cancelSale(saleToCancel, cancellationReason)}>Confirmar cancelación</button></div></div>}
                        </div>
                    )}
                    {loadError && (
                        <div className="history-error" role="alert">
                            <span>{loadError}</span>
                            <button type="button" onClick={retryLoadSales}>Reintentar</button>
                        </div>
                    )}
					<section className="history-stats" aria-label="Resumen de ventas">
						<article className="history-stat-card box-office-stat-card">
                            <span className="history-stat-icon blue">$</span>
                            <div className="box-office-stat-content">
                                <span className="box-office-stat-label">Ventas realizadas</span>
                                <strong className="box-office-stat-value">{activeSales.length}</strong>
                                <small className="box-office-stat-detail">Operaciones activas</small>
                                </div>
                                </article>
                        <article className="history-stat-card box-office-stat-card">
                            <span className="history-stat-icon blue">$</span>
                            <div className="box-office-stat-content">
                                <span className="box-office-stat-label">Ventas hoy</span>
                                <strong className="box-office-stat-value">{formatCurrency(totalAmountToday)}</strong>
                                <small className="box-office-stat-detail">{salesToday.length} operaciones</small>
                            </div>
                        </article>
						<article className="history-stat-card box-office-stat-card">
                            <span className="history-stat-icon green">$</span>
                            <div className="box-office-stat-content">
                                <span className="box-office-stat-label">Boletos emitidos</span>
                                <strong className="box-office-stat-value">{ticketCount}</strong>
                                <small className="box-office-stat-detail">En ventas activas</small>
                                </div>
                                </article>
						<article className="history-stat-card box-office-stat-card">
                            <span className="history-stat-icon red">$</span>
                            <div className="box-office-stat-content">
                                <span className="box-office-stat-label">Cancelaciones</span>
                                <strong className="box-office-stat-value">{cancelledCount}</strong>
                                <small className="box-office-stat-detail">Cancelaciones registradas</small>
                                </div>
                                </article>
					</section>
					<section className="history-panel">
						<div className="history-filters">
							<label className="history-search">
                                <span>Buscar</span>
                                <Search size={16} aria-hidden="true" />
                                <input value={search} onChange={(event) => updateSearch(event.target.value)} placeholder="Folio o forma de pago..." /></label>
							<div className="history-date-filter">
                                <span>Fecha</span>
                                <ReservationCalendar
                                    value={date}
                                    markedDates={markedDates}
                                    variant="sales"
                                    onChange={(value) => { setDate(value); setPage(1); }}
                                />
                            </div>
							<label>
                                <span>Estado</span>
                                <select value={status} onChange={(event) => updateStatus(event.target.value)}>
                                    <option>Todos</option>
                                    <option>Activo</option>
                                    <option>Cancelado</option>
                                    </select>
                                    </label>
							<button
                                className="export-button"
                                type="button"
                                onClick={() => exportSalesReport(visibleSales, 'ventas')}
                                disabled={isLoading || visibleSales.length === 0}
                            >
                                <Download size={16} /> Exportar reporte</button>
						</div>
						<div className="history-table-wrap">
							<table className="history-table">
								<thead>
                                    <tr>
                                        <th>Folio</th>
                                        <th>Hora</th>
                                        <th>Boletos</th>
                                        <th>Pago</th>
                                        <th>Total</th>
                                        <th>Estado</th>
                                        <th>Acciones</th>
                                        </tr>
                                        </thead>
                                <tbody>{pageSales.map((sale) => <tr key={sale.folio}>
                                    <td className="sale-folio">{sale.folio}</td>
                                    <td>{sale.time}</td>
                                    <td>{sale.tickets}</td>
                                    <td>{sale.payment}</td>
                                    <td>{formatCurrency(sale.total)}</td>
                                    <td>
                                        <span className={`sale-status ${sale.status === 'Activo' ? 'active' : 'cancelled'}`}>{sale.status}</span>
                                        {sale.refund && (
                                            <small className="sale-refund-status">
                                                {sale.refund.status === 'PENDING_CARD'
                                                    ? `Tarjeta pendiente · ${formatCurrency(sale.refund.cardAmount)}`
                                                    : `Devolución registrada · ${formatCurrency(sale.refund.amount)}`}
                                            </small>
                                        )}
                                    </td>
                                    <td>{(user?.role === 'ADMIN' || user?.role === 'CASHIER') && sale.status === 'Activo' && !sale.entryRegistered && (
                                        <button
                                            className="action-button action-button--cancel"
                                            type="button"
                                            disabled={cancellingFolio !== null}
                                            onClick={() => { setSaleToCancel(sale); setCancellationReason(''); }}
                                        >
                                            {cancellingFolio === sale.folio ? 'Cancelando…' : 'Cancelar'}
                                        </button>
                                    )}</td></tr>)}</tbody>
							</table>
                            {isLoading && <p className="empty-state" role="status">Cargando ventas…</p>}
                            {!isLoading && !loadError && visibleSales.length === 0 && <p className="empty-state">No hay ventas registradas.</p>}
						</div>
						<footer className="history-footer">
                            <span>{visibleSales.length === 0 ? 'Sin ventas para mostrar' : `Mostrando ${firstResult}-${lastResult} de ${visibleSales.length} ventas`}</span><nav className="pagination" aria-label="Paginación">
                                <button type="button" aria-label="Página anterior" disabled={currentPage <= 1} onClick={() => setPage((current) => current - 1)}>
                                    <ChevronLeft size={15} />
                                    </button>
                                    {Array.from({ length: totalPages }, (_, index) => index + 1).map((pageNumber) => <button key={pageNumber} type="button" className={pageNumber === currentPage ? 'current' : ''} onClick={() => setPage(pageNumber)}>{pageNumber}</button>)}
                                    <button type="button" aria-label="Página siguiente" disabled={currentPage === 0 || currentPage >= totalPages} onClick={() => setPage((current) => current + 1)}>
                                        <ChevronRight size={15} />
                                        </button>
                                        </nav>
                                        </footer>
					</section>
				</div>
			</main>
		</div>
	);
};

export default SalesHistory;
