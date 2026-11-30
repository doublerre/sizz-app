import { useState, type FormEvent } from "react";
import { useOutletContext } from "react-router-dom";
import { CalendarDays, Check, Tag } from "lucide-react";
import "./NewTicketPage.css";

export type TicketCategory = "Permanente" | "Especial de temporada" | "Evento especial";

export interface TicketForm {
    name: string;
    code: string;
    category: TicketCategory;
    description: string;
    price: string;
    capacity: string;
    maxPerSale: string;
    saleStart: string;
    saleEnd: string;
    accessValidity: string;
    includesExperiences: boolean;
}

export interface NewTicketPageProps {
    initialForm: TicketForm;
    isEditing: boolean;
    onSave: (form: TicketForm) => void;
    onCancel: () => void;
}

const money = (amount: number) => amount.toLocaleString("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 });

export default function NewTicketPage({ initialForm, isEditing, onSave, onCancel }: NewTicketPageProps) {
    const [form, setForm] = useState(initialForm);
    const [error, setError] = useState("");

    const updateForm = <K extends keyof TicketForm>(key: K, value: TicketForm[K]) => {
        setForm((current) => ({ ...current, [key]: value }));
        setError("");
    };

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const price = Number(form.price);
        const capacity = Number(form.capacity.replaceAll(",", ""));
        const maxPerSale = Number(form.maxPerSale);
        if (!form.name.trim() || !form.code.trim() || !Number.isFinite(price) || price < 0 || !Number.isInteger(capacity) || capacity < 1 || !Number.isInteger(maxPerSale) || maxPerSale < 1) {
            setError("Completa los campos obligatorios con valores válidos.");
            return;
        }

        onSave(form);
    };

    return (
        <section className="tickets-admin__form-layout">
            <form className="tickets-admin__form-card" onSubmit={handleSubmit}>
                <h2>Información general</h2>
                {error && <p className="tickets-admin__form-error" role="alert">{error}</p>}
                <div className="tickets-admin__form-grid tickets-admin__form-grid--general">
                    <label className="tickets-admin__field tickets-admin__form-field--wide"><span>Nombre del boleto</span><input required value={form.name} onChange={(event) => updateForm("name", event.target.value)} placeholder="Ej. Festival de invierno" /></label>
                    <label className="tickets-admin__field"><span>Código interno</span><input required value={form.code} onChange={(event) => updateForm("code", event.target.value)} placeholder="Ej. INV-2026" /></label>
                    <label className="tickets-admin__field"><span>Categoría</span><select value={form.category} onChange={(event) => updateForm("category", event.target.value as TicketCategory)}><option>Permanente</option><option>Especial de temporada</option><option>Evento especial</option></select></label>
                    <label className="tickets-admin__field"><span>Descripción</span><input value={form.description} onChange={(event) => updateForm("description", event.target.value)} placeholder="Detalles del boleto" /></label>
                </div>

                <h2 className="tickets-admin__section-title">Precio y disponibilidad</h2>
                <div className="tickets-admin__form-grid tickets-admin__form-grid--three">
                    <label className="tickets-admin__field"><span>Precio</span><span className="tickets-admin__currency-wrap"><span>$</span><input required type="number" min="0" step="0.01" value={form.price} onChange={(event) => updateForm("price", event.target.value)} /></span></label>
                    <label className="tickets-admin__field"><span>Cupo total</span><input required inputMode="numeric" value={form.capacity} onChange={(event) => updateForm("capacity", event.target.value)} /></label>
                    <label className="tickets-admin__field"><span>Máximo por venta</span><input required type="number" min="1" step="1" value={form.maxPerSale} onChange={(event) => updateForm("maxPerSale", event.target.value)} /></label>
                </div>

                <h2 className="tickets-admin__section-title">Fechas de temporada</h2>
                <div className="tickets-admin__form-grid tickets-admin__form-grid--three tickets-admin__form-grid--dates">
                    <label className="tickets-admin__field"><span>Inicio de venta</span><span className="tickets-admin__date-wrap"><input inputMode="numeric" placeholder="DD/MM/AAAA" value={form.saleStart} onChange={(event) => updateForm("saleStart", event.target.value)} /><CalendarDays size={16} /></span></label>
                    <label className="tickets-admin__field"><span>Fin de venta</span><span className="tickets-admin__date-wrap"><input inputMode="numeric" placeholder="DD/MM/AAAA" value={form.saleEnd} onChange={(event) => updateForm("saleEnd", event.target.value)} /><CalendarDays size={16} /></span></label>
                    <label className="tickets-admin__field"><span>Vigencia de acceso</span><input value={form.accessValidity} onChange={(event) => updateForm("accessValidity", event.target.value)} placeholder="01 dic – 15 ene" /></label>
                </div>

                <label className="tickets-admin__included-toggle">
                    <span className={`tickets-admin__included-check ${form.includesExperiences ? "" : "is-disabled"}`}>{form.includesExperiences && <Check size={19} />}</span>
                    <span><strong>Incluye experiencias generales</strong><small>No se cobra cada experiencia por separado.</small></span>
                    <input type="checkbox" checked={form.includesExperiences} onChange={(event) => updateForm("includesExperiences", event.target.checked)} aria-label="Incluye experiencias generales" />
                </label>

                <div className="tickets-admin__form-actions">
                    <button className="tickets-admin__button tickets-admin__button--text" type="button" onClick={onCancel}>Cancelar</button>
                    <button className="tickets-admin__button tickets-admin__button--primary" type="submit">{isEditing ? "Guardar cambios" : "Guardar boleto"}</button>
                </div>
            </form>

            <aside className="tickets-admin__preview">
                <h2>Vista previa</h2>
                <article className="tickets-admin__preview-ticket">
                    <span className={`tickets-admin__preview-badge ${form.category === "Permanente" ? "tickets-admin__preview-badge--blue" : ""}`}>
                        {form.category === "Permanente" ? "PERMANENTE" : "TEMPORADA"}
                    </span>
                    <h3>{form.name || "Nombre del boleto"}</h3>
                    <strong>{money(Number(form.price) || 0)}</strong>
                    <span>Entrada general</span>
                    <small>{form.accessValidity || "Sin vencimiento"}</small>
                    <span className="tickets-admin__preview-status">Activo</span>
                </article>
                <div className="tickets-admin__publication"><span>Publicación</span><strong>Disponible en taquilla<br />y venta pública.</strong></div>
                <div className="tickets-admin__important"><strong><Tag size={15} /> Importante</strong><small>La vigencia controla el acceso.</small></div>
            </aside>
        </section>
    );
}

export function NewTicketRoute() {
    const props = useOutletContext<NewTicketPageProps>();
    return <NewTicketPage {...props} />;
}