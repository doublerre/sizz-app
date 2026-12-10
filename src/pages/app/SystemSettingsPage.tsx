import { ArrowRight, CalendarDays, FileText, Settings2, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminSkeleton from "@/components/admin/AdminSkeleton";
import { useState, type FormEvent } from "react";
import { useToast } from "@/context/useToast";
import { apiMessage, useApiResource } from "@/hooks/useApiResource";
import { adminParametersService, type SystemParameter } from "@/services/admin.parameters.service";
import AdministrativeDocumentSettings from "./AdministrativeDocumentSettings";
import "./AdminModule.css";
import "./SystemSettingsPage.css";

const museumCapacityKey = "museum_max_capacity";
const parameterLabels: Record<string, string> = {
    [museumCapacityKey]: "Aforo máximo del museo",
    folio_sale_prefix: "Prefijo de folios de venta",
    folio_reservation_prefix: "Prefijo de folios de reservación",
    folio_event_prefix: "Prefijo de folios de participantes",
    dias_recordatorio: "Días de anticipación del recordatorio",
};

function parameterLabel(key: string) {
    const words = key.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_-]+/g, " ").toLocaleLowerCase("es-MX");
    return parameterLabels[key] ?? (words.charAt(0).toLocaleUpperCase("es-MX") + words.slice(1));
}

function ParameterForm({ parameter }: { parameter: SystemParameter }) {
    const [savedValue, setSavedValue] = useState(parameter.paramValue);
    const [value, setValue] = useState(parameter.paramValue);
    const [saving, setSaving] = useState(false);
    const toast = useToast();
    const isMuseumCapacity = parameter.paramKey === museumCapacityKey;
    const capacity = Number(value);
    const validCapacity = /^\d+$/.test(value.trim()) && capacity > 0 && capacity <= 2147483647;
    const capacityError = isMuseumCapacity && value.trim() && !validCapacity;
    const canSave = !saving && value.trim().length > 0 && value !== savedValue && (!isMuseumCapacity || validCapacity);

    async function save(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!canSave) return;

        setSaving(true);
        try {
            const updated = await adminParametersService.update(parameter.paramKey, value);
            setValue(updated.paramValue);
            setSavedValue(updated.paramValue);
            toast.success("Parámetro actualizado.");
        } catch (error) {
            toast.error(apiMessage(error));
        } finally {
            setSaving(false);
        }
    }

    return (
        <form className="system-settings-parameter" onSubmit={save}>
            <div>
                <label htmlFor={parameter.id}>{parameterLabel(parameter.paramKey)}</label>
                {parameter.description && <p id={`${parameter.id}-description`}>{parameter.description}</p>}
            </div>
            <input
                id={parameter.id}
                aria-describedby={[
                    parameter.description && `${parameter.id}-description`,
                    capacityError && `${parameter.id}-error`,
                ].filter(Boolean).join(" ") || undefined}
                aria-invalid={Boolean(capacityError) || undefined}
                type={isMuseumCapacity ? "number" : "text"}
                min={isMuseumCapacity ? 1 : undefined}
                max={isMuseumCapacity ? 2147483647 : undefined}
                step={isMuseumCapacity ? 1 : undefined}
                placeholder={isMuseumCapacity ? "Sin configurar" : undefined}
                value={value}
                onChange={(event) => setValue(event.target.value)}
                disabled={saving}
                maxLength={isMuseumCapacity ? undefined : 1000}
                required
            />
            <button type="submit" disabled={!canSave}>{saving ? "Guardando…" : "Guardar"}</button>
            {capacityError && <p id={`${parameter.id}-error`} className="system-settings-error">Escribe un número entero entre 1 y 2,147,483,647.</p>}
        </form>
    );
}

const shortcuts = [
    { label: "Usuarios y permisos", description: "Administra cuentas y asigna roles.", to: "/app/users", icon: ShieldCheck, color: "purple" },
    { label: "Agenda de reservaciones", description: "Administra horarios y cupos de visita.", to: "/app/reservaciones/agenda", icon: CalendarDays, color: "red" },
    { label: "Formularios de reservación", description: "Configura los campos de las solicitudes.", to: "/app/reservaciones/formularios", icon: FileText, color: "green" },
];

export default function SystemSettingsPage() {
    const { data, loading, error, reload } = useApiResource(adminParametersService.list);
    const parameters = data?.filter(({ paramKey }) => paramKey !== "email_remitente");

    return (
        <section className="admin-workspace">
            <AdminPageHeader>
                <div>
                    <h1 className="admin-page-title">Configuración</h1>
                    <p className="admin-page-subtitle">Administra los parámetros y accede a los ajustes de operación.</p>
                </div>
            </AdminPageHeader>
            <div className="admin-page-body">
                <section className="admin-module-section" aria-labelledby="settings-links">
                    <h2 id="settings-links">Ajustes por módulo</h2>
                    <nav className="admin-module-grid" aria-labelledby="settings-links">
                        {shortcuts.map(({ label, description, to, icon: Icon, color }) => (
                            <Link key={to} className="admin-module-card" to={to}>
                                <span className={`admin-module-icon admin-module-icon--${color}`}><Icon size={20} aria-hidden="true" /></span>
                                <h3>{label}</h3>
                                <p>{description}</p>
                                <span className="admin-module-card-action">Abrir módulo <ArrowRight size={16} aria-hidden="true" /></span>
                            </Link>
                        ))}
                    </nav>
                </section>

                <AdministrativeDocumentSettings />

                <section className="admin-module-section" aria-labelledby="settings-parameters">
                    <h2 id="settings-parameters" className="system-settings-heading"><Settings2 size={19} aria-hidden="true" /> Parámetros del sistema</h2>
                    <div className="system-settings-content">
                        {loading && <AdminSkeleton label="Cargando parámetros…" count={3} />}
                        {error && (
                            <div>
                                <p role="alert">{error}</p>
                                <button type="button" onClick={reload}>Reintentar</button>
                            </div>
                        )}
                        {parameters?.map((parameter) => <ParameterForm key={parameter.id} parameter={parameter} />)}
                        {!loading && !error && parameters?.length === 0 && <p>No hay parámetros configurados.</p>}
                    </div>
                </section>
            </div>
        </section>
    );
}
