import { useMemo, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import {
    CalendarDays,
    ChevronLeft,
    ChevronRight,
    Clock3,
    DollarSign,
    MoreHorizontal,
    Pencil,
    Power,
    Search,
    Star,
    Ticket,
} from "lucide-react";
import { type TicketCategory, type TicketForm } from "./NewTicketPage";
import "./TicketsAdminPage.css";

type TicketStatus = "Activo" | "Temporada" | "Por vencer" | "Vencido";

interface AdminTicket {
    id: number;
    name: string;
    family: string;
    category: TicketCategory;
    price: number;
    validity: string;
    status: TicketStatus;
    isActive?: boolean;
    form?: TicketForm;
}

const initialTickets: AdminTicket[] = [
    { id: 1, name: "Entrada general adulto", family: "General", category: "Permanente", price: 120, validity: "Sin vencimiento", status: "Activo" },
    { id: 2, name: "Entrada general infantil", family: "Infantil", category: "Permanente", price: 80, validity: "Sin vencimiento", status: "Activo" },
    { id: 3, name: "Adulto mayor", family: "Adulto mayor", category: "Permanente", price: 60, validity: "Sin vencimiento", status: "Activo" },
    { id: 4, name: "Festival de verano", family: "Festival", category: "Especial de temporada", price: 95, validity: "15 jul – 31 ago", status: "Temporada" },
    { id: 5, name: "Noche de ciencia", family: "Eventos", category: "Especial de temporada", price: 150, validity: "25 oct – 03 nov", status: "Temporada" },
    { id: 6, name: "Entrada general estudiante", family: "General", category: "Permanente", price: 95, validity: "Sin vencimiento", status: "Activo" },
    { id: 7, name: "Entrada general docente", family: "General", category: "Permanente", price: 95, validity: "Sin vencimiento", status: "Activo" },
    { id: 8, name: "Boleto familiar", family: "Familiar", category: "Permanente", price: 360, validity: "Sin vencimiento", status: "Activo" },
    { id: 9, name: "Festival de invierno", family: "Festival", category: "Especial de temporada", price: 100, validity: "01 dic – 15 ene", status: "Por vencer" },
    { id: 10, name: "Noche de ciencia familiar", family: "Eventos", category: "Especial de temporada", price: 420, validity: "25 oct – 03 nov", status: "Temporada" },
    { id: 11, name: "Entrada general adulto · grupo", family: "General", category: "Permanente", price: 110, validity: "Sin vencimiento", status: "Activo" },
    { id: 12, name: "Entrada infantil · grupo", family: "Infantil", category: "Permanente", price: 70, validity: "Sin vencimiento", status: "Activo" },
    { id: 13, name: "Taller de verano", family: "Festival", category: "Evento especial", price: 180, validity: "01 jul – 31 ago", status: "Temporada" },
    { id: 14, name: "Día de muertos", family: "Eventos", category: "Especial de temporada", price: 135, validity: "25 oct – 03 nov", status: "Temporada" },
    { id: 15, name: "Entrada general infantil · promoción", family: "Infantil", category: "Permanente", price: 65, validity: "Sin vencimiento", status: "Activo" },
    { id: 16, name: "Acceso anual adulto", family: "General", category: "Permanente", price: 540, validity: "Vigencia anual", status: "Activo" },
    { id: 17, name: "Acceso anual infantil", family: "Infantil", category: "Permanente", price: 360, validity: "Vigencia anual", status: "Activo" },
    { id: 18, name: "Adulto mayor · grupo", family: "Adulto mayor", category: "Permanente", price: 55, validity: "Sin vencimiento", status: "Activo" },
    { id: 19, name: "Noche de ciencia · estudiante", family: "Eventos", category: "Evento especial", price: 110, validity: "25 oct – 03 nov", status: "Temporada" },
    { id: 20, name: "Festival de verano familiar", family: "Festival", category: "Especial de temporada", price: 330, validity: "15 jul – 31 ago", status: "Temporada" },
    { id: 21, name: "Entrada general adulto · cortesía", family: "General", category: "Permanente", price: 0, validity: "Sin vencimiento", status: "Activo" },
    { id: 22, name: "Entrada infantil · cortesía", family: "Infantil", category: "Permanente", price: 0, validity: "Sin vencimiento", status: "Activo" },
    { id: 23, name: "Experiencia especial", family: "Eventos", category: "Evento especial", price: 200, validity: "Fechas seleccionadas", status: "Activo" },
    { id: 24, name: "Boleto familiar · temporada", family: "Familiar", category: "Especial de temporada", price: 390, validity: "01 dic – 15 ene", status: "Temporada" },
];

const emptyForm = (): TicketForm => ({
    name: "Festival de invierno",
    code: "INV-2026",
    category: "Especial de temporada",
    description: "Entrada general con acceso a actividades",
    price: "100",
    capacity: "1,500",
    maxPerSale: "10",
    saleStart: "01/11/2026",
    saleEnd: "15/01/2027",
    accessValidity: "01 dic – 15 ene",
    includesExperiences: true,
});

const money = (amount: number) => amount.toLocaleString("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 });

export default function TicketsAdminPage() {
    const [tickets, setTickets] = useState(initialTickets);
    const [initialForm, setInitialForm] = useState<TicketForm>(emptyForm);
    const [editingTicketId, setEditingTicketId] = useState<number | null>(null);
    const [openActionMenuId, setOpenActionMenuId] = useState<number | null>(null);
    const [search, setSearch] = useState("");
    const [categoryFilter, setCategoryFilter] = useState("Todos");
    const [statusFilter, setStatusFilter] = useState("Activos");
    const [page, setPage] = useState(1);
    const [notice, setNotice] = useState("");
    const location = useLocation();
    const navigate = useNavigate();
    const isCreating = location.pathname === "/app/tickets/newticket";
    const pageSize = 5;

    const filteredTickets = useMemo(() => tickets.filter((ticket) => {
        const matchesSearch = ticket.name.toLocaleLowerCase("es-MX").includes(search.toLocaleLowerCase("es-MX"));
        const matchesCategory = categoryFilter === "Todos"
            || (categoryFilter === "Permanentes" ? ticket.category === "Permanente" : ticket.category !== "Permanente");
        const matchesStatus = statusFilter === "Todos"
            || (statusFilter === "Activos" && ticket.isActive !== false)
            || (statusFilter === "Inactivos" && ticket.isActive === false)
            || (statusFilter === "Temporada" && ticket.isActive !== false && ticket.category !== "Permanente");
        return matchesSearch && matchesCategory && matchesStatus;
    }), [tickets, search, categoryFilter, statusFilter]);

    const pageCount = Math.max(1, Math.ceil(filteredTickets.length / pageSize));
    const visibleTickets = filteredTickets.slice((page - 1) * pageSize, page * pageSize);
    const activeFamilies = new Set(tickets.filter(({ status, isActive }) => isActive !== false && status !== "Por vencer").map(({ family }) => family));
    const seasonalCount = 2;
    const averagePrice = 82;

    const openForm = (season = false) => {
        setInitialForm({ ...emptyForm(), ...(season ? { category: "Especial de temporada" as const } : {}) });
        setEditingTicketId(null);
        setNotice("");
        navigate("/app/tickets/newticket");
    };

    const startEditing = (ticket: AdminTicket) => {
        const values = ticket.form ? { ...emptyForm(), ...ticket.form } : emptyForm();
        setInitialForm({
            ...values,
            name: ticket.name,
            category: ticket.category,
            price: String(ticket.price),
            accessValidity: ticket.validity,
        });
        setEditingTicketId(ticket.id);
        setNotice("");
        setOpenActionMenuId(null);
        navigate("/app/tickets/newticket");
    };

    const saveTicket = (form: TicketForm) => {
        const price = Number(form.price);
        if (editingTicketId !== null) {
            setTickets((current) => current.map((ticket) => ticket.id === editingTicketId ? {
                ...ticket,
                name: form.name.trim(),
                family: form.category === "Permanente" ? "General" : form.category,
                category: form.category,
                price,
                validity: form.accessValidity.trim() || "Sin vencimiento",
                status: ticket.category === form.category ? ticket.status : form.category === "Permanente" ? "Activo" : "Temporada",
                form,
            } : ticket));
            setNotice("Boleto actualizado en el catálogo de esta vista.");
        } else {
            const ticket: AdminTicket = {
                id: Date.now(),
                name: form.name.trim(),
                family: form.category === "Permanente" ? "General" : form.category,
                category: form.category,
                price,
                validity: form.accessValidity.trim() || "Sin vencimiento",
                status: form.category === "Permanente" ? "Activo" : "Temporada",
                isActive: true,
                form,
            };
            setTickets((current) => [ticket, ...current]);
            setSearch("");
            setCategoryFilter("Todos");
            setStatusFilter("Todos");
            setPage(1);
            setNotice("Boleto agregado al catálogo de esta vista.");
        }
        setEditingTicketId(null);
        navigate("/app/tickets");
    };

    const toggleTicketActive = (ticket: AdminTicket) => {
        const isActivating = ticket.isActive === false;
        setTickets((current) => current.map((item) => item.id === ticket.id ? { ...item, isActive: isActivating } : item));
        setOpenActionMenuId(null);
        setPage(1);
        setNotice(`Boleto ${isActivating ? "activado" : "desactivado"} en el catálogo de esta vista.`);
    };

    const cancelForm = () => {
        setEditingTicketId(null);
        navigate("/app/tickets");
    };

    const changeFilter = (setter: (value: string) => void, value: string) => {
        setter(value);
        setPage(1);
    };

    return (
        <div className={`tickets-admin ${isCreating ? "tickets-admin--creating" : ""}`}>
            <header className="tickets-admin__header">
                <div>
                    <h1>{isCreating ? (editingTicketId !== null ? "Editar boleto" : "Nuevo boleto") : "Boletos"}</h1>
                    <p>{isCreating ? "Configura disponibilidad, precio y vigencia" : "Catálogo, precios, vigencias y temporadas"}</p>
                </div>
            </header>

            <main className="tickets-admin__content">
                {notice && <p className="tickets-admin__notice" role="status">{notice}</p>}
                {!isCreating ? (
                    <>
                        <section className="tickets-admin__stats" aria-label="Resumen de boletos">
                            <article className="tickets-admin__stat">
                                <span className="tickets-admin__stat-icon tickets-admin__stat-icon--blue"><Ticket size={23} /></span>
                                <div><span>Tipos activos</span><strong>{activeFamilies.size}</strong><small>4 permanentes</small></div>
                            </article>
                            <article className="tickets-admin__stat">
                                <span className="tickets-admin__stat-icon tickets-admin__stat-icon--yellow"><CalendarDays size={23} /></span>
                                <div><span>Temporada</span><strong>{seasonalCount}</strong><small>Verano y Día de Muertos</small></div>
                            </article>
                            <article className="tickets-admin__stat">
                                <span className="tickets-admin__stat-icon tickets-admin__stat-icon--green"><DollarSign size={25} /></span>
                                <div><span>Precio promedio</span><strong>{money(averagePrice)}</strong><small>Entradas vigentes</small></div>
                            </article>
                            <article className="tickets-admin__stat">
                                <span className="tickets-admin__stat-icon tickets-admin__stat-icon--red"><Clock3 size={23} /></span>
                                <div><span>Por vencer</span><strong>{tickets.filter(({ status }) => status === "Por vencer").length}</strong><small>En los próximos 7 días</small></div>
                            </article>
                        </section>

                        <section className="tickets-admin__catalog" aria-label="Catálogo de boletos">
                            <div className="tickets-admin__filters">
                                <label className="tickets-admin__field tickets-admin__search">
                                    <span>Buscar</span>
                                    <span className="tickets-admin__input-wrap"><Search size={17} /><input value={search} onChange={(event) => changeFilter(setSearch, event.target.value)} placeholder="Nombre del boleto..." /></span>
                                </label>
                                <label className="tickets-admin__field">
                                    <span>Tipo</span>
                                    <span className="tickets-admin__select-wrap"><select value={categoryFilter} onChange={(event) => changeFilter(setCategoryFilter, event.target.value)}><option>Todos</option><option>Permanentes</option><option>Especiales</option></select></span>
                                </label>
                                <label className="tickets-admin__field">
                                    <span>Estado</span>
                                    <span className="tickets-admin__select-wrap"><select value={statusFilter} onChange={(event) => changeFilter(setStatusFilter, event.target.value)}><option>Activos</option><option>Inactivos</option><option>Todos</option><option>Temporada</option></select></span>
                                </label>
                                <button className="tickets-admin__button tickets-admin__button--primary tickets-admin__new" type="button" onClick={() => openForm()}>
                                    + Nuevo boleto
                                </button>
                            </div>

                            <button className="tickets-admin__season-banner" type="button" onClick={() => openForm(true)}>
                                <span className="tickets-admin__season-icon"><Star size={23} fill="currentColor" /></span>
                                <span className="tickets-admin__season-copy"><strong>Boletos especiales por temporada</strong><small>Define precio, cupo, fechas de venta y vigencia de acceso.</small></span>
                                <span className="tickets-admin__button tickets-admin__button--yellow">Crear temporada</span>
                            </button>

                            <div className="tickets-admin__table-scroll">
                                <table className="tickets-admin__table">
                                    <thead><tr><th>Boleto</th><th>Categoría</th><th>Precio</th><th>Vigencia</th><th>Estado</th><th>Acciones</th></tr></thead>
                                    <tbody>
                                        {visibleTickets.map((ticket) => {
                                            const isInactive = ticket.isActive === false;
                                            const statusLabel = isInactive ? "Inactivo" : ticket.status === "Activo" ? "Activo" : ticket.status === "Vencido" ? "Vencido" : "Temporada";
                                            const statusClass = isInactive ? "inactive" : ticket.status === "Activo" ? "active" : ticket.status === "Vencido" ? "expired" : "season";
                                            return (
                                                <tr key={ticket.id}>
                                                    <td className="tickets-admin__ticket-name">{ticket.name}</td>
                                                    <td>{ticket.category === "Permanente" ? "Permanente" : "Especial"}</td>
                                                    <td>{money(ticket.price)}</td>
                                                    <td>{ticket.validity}</td>
                                                    <td><span className={`tickets-admin__status tickets-admin__status--${statusClass}`}>{statusLabel}</span></td>
                                                    <td className="tickets-admin__actions-cell">
                                                        <div className="tickets-admin__actions">
                                                            <button
                                                                className="tickets-admin__action-trigger"
                                                                type="button"
                                                                aria-label={`Acciones para ${ticket.name}`}
                                                                aria-haspopup="menu"
                                                                aria-expanded={openActionMenuId === ticket.id}
                                                                aria-controls={`ticket-actions-${ticket.id}`}
                                                                onClick={() => setOpenActionMenuId((current) => current === ticket.id ? null : ticket.id)}
                                                            >
                                                                <MoreHorizontal size={20} />
                                                            </button>
                                                            {openActionMenuId === ticket.id && (
                                                                <div className="tickets-admin__action-menu" id={`ticket-actions-${ticket.id}`} role="menu">
                                                                    <button type="button" role="menuitem" onClick={() => startEditing(ticket)}><Pencil size={15} />Editar</button>
                                                                    <button type="button" role="menuitem" onClick={() => toggleTicketActive(ticket)}><Power size={15} />{isInactive ? "Activar" : "Desactivar"}</button>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                        {visibleTickets.length === 0 && <tr><td className="tickets-admin__empty" colSpan={6}>No se encontraron boletos con esos filtros.</td></tr>}
                                    </tbody>
                                </table>
                            </div>

                            <footer className="tickets-admin__pagination">
                                <span>Mostrando {filteredTickets.length ? (page - 1) * pageSize + 1 : 0}-{Math.min(page * pageSize, filteredTickets.length)} de {filteredTickets.length} boletos</span>
                                <div className="tickets-admin__page-controls">
                                    <button aria-label="Página anterior" type="button" disabled={page === 1} onClick={() => setPage((current) => Math.max(1, current - 1))}><ChevronLeft size={17} /></button>
                                    {Array.from({ length: Math.min(pageCount, 3) }, (_, index) => index + 1).map((pageNumber) => (
                                        <button className={pageNumber === page ? "is-current" : ""} key={pageNumber} type="button" onClick={() => setPage(pageNumber)}>{pageNumber}</button>
                                    ))}
                                    {pageCount > 4 && <span className="tickets-admin__ellipsis">…</span>}
                                    {pageCount > 3 && <button className={pageCount === page ? "is-current" : ""} type="button" onClick={() => setPage(pageCount)}>{pageCount}</button>}
                                    <button aria-label="Página siguiente" type="button" disabled={page === pageCount} onClick={() => setPage((current) => Math.min(pageCount, current + 1))}><ChevronRight size={17} /></button>
                                </div>
                            </footer>
                        </section>
                    </>
                ) : (
                    <Outlet context={{
                        initialForm,
                        isEditing: editingTicketId !== null,
                        onSave: saveTicket,
                        onCancel: cancelForm,
                    }} />
                )}
            </main>
        </div>
    );
}