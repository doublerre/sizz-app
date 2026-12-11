import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { isAxiosError } from "axios";
import { ArrowDown, ArrowLeft, ArrowUp, Plus, Trash2 } from "lucide-react";
import {
    getAllEvents,
    getEventFormManage,
    saveEventForm,
    type ApiEvent,
    type EventFormField,
    type EventFormFieldInput,
    type EventFormFieldType,
} from "@/services/eventsApi";
import { useToast } from "@/context/useToast";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminSkeleton, { SkeletonBlock } from "@/components/admin/AdminSkeleton";
import "./EventsAdminPage.css";
import "./EventFormEditorPage.css";

const typeLabels: Record<EventFormFieldType, string> = {
    SHORT_TEXT: "Texto corto",
    LONG_TEXT: "Texto largo",
    NUMBER: "Número",
    DATE: "Fecha",
    SELECT: "Lista de opciones",
    FILE: "Documento (PDF o imagen)",
    CHECKBOX: "Casilla de aceptación",
};

const isChoice = (type: EventFormFieldType) => type === "SELECT";
const isText = (type: EventFormFieldType) => type === "SHORT_TEXT" || type === "LONG_TEXT";

type DraftField = {
    key: string;
    id: string | null;
    label: string;
    type: EventFormFieldType;
    required: boolean;
    options: string[];
    helpText: string;
    maxLength: string;
};

const MAX_FIELDS = 30;
const MAX_OPTIONS = 50;


function newKey(): string {
    return `f${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

function toDraft(field: EventFormField): DraftField {
    return {
        key: field.id,
        id: field.id,
        label: field.label,
        type: field.type,
        required: field.required,
        options: field.options,
        helpText: field.helpText ?? "",
        maxLength: field.maxLength?.toString() ?? "",
    };
}

function toField(draft: DraftField): EventFormFieldInput {
    return {
        id: draft.id,
        label: draft.label.trim(),
        type: draft.type,
        required: draft.required,
        options: isChoice(draft.type) ? draft.options.map((o) => o.trim()) : [],
        helpText: draft.helpText.trim() || null,
        maxLength: isText(draft.type) && draft.maxLength !== "" ? Number(draft.maxLength) : null,
    };
}


function validate(draft: DraftField): string | null {
    if (draft.label.trim() === "") return "Escribe la pregunta";
    if (draft.label.trim().length > 200) return "Máximo 200 caracteres en la pregunta";
    if (isChoice(draft.type)) {
        const options = draft.options.map((o) => o.trim());
        if (options.length === 0) return "Agrega al menos una opción";
        if (options.some((o) => o === "")) return "Escribe todas las opciones o quita las vacías";
        if (options.length > MAX_OPTIONS) return `Máximo ${MAX_OPTIONS} opciones`;
        if (new Set(options).size !== options.length) return "Hay opciones repetidas";
        if (options.some((o) => o.length > 200)) return "Máximo 200 caracteres por opción";
    }
    if (isText(draft.type) && draft.maxLength !== "" && !/^[1-9]\d{0,3}$/.test(draft.maxLength)) {
        return "El largo máximo debe ser un número entre 1 y 9999";
    }
    if (draft.helpText.length > 500) return "Máximo 500 caracteres en la ayuda";
    return null;
}

function errorMessage(err: unknown): string {
    if (isAxiosError(err)) {
        const details = err.response?.data?.details;
        if (Array.isArray(details) && details.length > 0) {
            return details.map((d: { message: string }) => d.message).join(" ");
        }
        return err.response?.data?.message ?? "Ocurrió un error. Intenta de nuevo.";
    }
    return "Ocurrió un error. Intenta de nuevo.";
}

export default function EventFormEditorPage() {
    const { id } = useParams();

    const [event, setEvent] = useState<ApiEvent | null>(null);
    const [fields, setFields] = useState<DraftField[]>([]);
    // Lo ultimo guardado, para saber si hay cambios sin guardar
    const [saved, setSaved] = useState("[]");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [showErrors, setShowErrors] = useState(false);
    const toast = useToast();

    useEffect(() => {
        if (!id) return;
        let cancelled = false;

        Promise.all([getEventFormManage(id), getAllEvents()])
            .then(([form, events]) => {
                if (cancelled) return;
                setFields(form.fields.map(toDraft));
                setSaved(JSON.stringify(form.fields));
                setEvent(events.find((e) => e.id === id) ?? null);
            })
            .catch((err) => !cancelled && toast.error(errorMessage(err)))
            .finally(() => !cancelled && setLoading(false));

        return () => {
            cancelled = true;
        };
    }, [id, toast]);

    const errors = useMemo(() => fields.map(validate), [fields]);
    const dirty = useMemo(() => JSON.stringify(fields.map(toField)) !== saved, [fields, saved]);
    const editable = event === null || event.status === "DRAFT" || event.status === "PUBLISHED";

    // Avisa si cierra la pestaña con cambios sin guardar
    useEffect(() => {
        if (!dirty) return;
        const warn = (e: BeforeUnloadEvent) => e.preventDefault();
        window.addEventListener("beforeunload", warn);
        return () => window.removeEventListener("beforeunload", warn);
    }, [dirty]);

    const update = (index: number, changes: Partial<DraftField>) => {
        setFields((current) => current.map((f, i) => (i === index ? { ...f, ...changes } : f)));
    };

    const move = (index: number, step: -1 | 1) => {
        setFields((current) => {
            const next = [...current];
            [next[index], next[index + step]] = [next[index + step], next[index]];
            return next;
        });
    };

    const add = () => {
        const key = newKey();
        setFields((current) => [
            ...current,
            { key, id: null, label: "", type: "SHORT_TEXT", required: false, options: [], helpText: "", maxLength: "" },
        ]);
        //lleva a la pregunta nueva y deja el cursor listo para escribir
        requestAnimationFrame(() => document.getElementById(`label-${key}`)?.focus());
    };

    // Opciones de la lista: se agregan y quitan con botón, una por campo
    const updateOptions = (index: number, change: (options: string[]) => string[]) => {
        setFields((current) => current.map((f, i) => (i === index ? { ...f, options: change(f.options) } : f)));
    };

    const addOption = (index: number, key: string, count: number) => {
        updateOptions(index, (options) => [...options, ""]);
        requestAnimationFrame(() => document.getElementById(`option-${key}-${count}`)?.focus());
    };

    const remove = (index: number) => {
        setFields((current) => current.filter((_, i) => i !== index));
    };

    const handleSave = async () => {
        if (!id) return;
        if (errors.some((e) => e !== null)) {
            setShowErrors(true);
            return;
        }
        setSaving(true);
        try {
            const form = await saveEventForm(id, fields.map(toField));
            setFields(form.fields.map(toDraft));
            setSaved(JSON.stringify(form.fields));
            setShowErrors(false);
            toast.success("Formulario guardado.");
        } catch (err) {
            toast.error(errorMessage(err));
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="admin-event-page">
            {/* La franja se queda fija para tener Guardar a la mano */}
            <div className="admin-event-sticky">
                <AdminPageHeader>
                    <div>
                        <div className="admin-event-title-row">
                            <Link to="/app/eventos" className="admin-event-back" aria-label="Volver a eventos">
                                <ArrowLeft size={16} />
                            </Link>
                            <h1 className="admin-page-title">Formulario de inscripción</h1>
                        </div>
                        {loading ? (
                            <SkeletonBlock className="admin-loading-subtitle" />
                        ) : (
                            <p className="admin-page-subtitle">{event?.title ?? "Evento"}</p>
                        )}
                    </div>

                    <div className="admin-event-header-actions">
                        {!loading && editable && (
                            <button
                                type="button"
                                className="admin-page-action admin-event-btn admin-event-btn--ghost"
                                disabled={fields.length >= MAX_FIELDS}
                                onClick={add}
                            >
                                <Plus size={16} /> Agregar pregunta
                            </button>
                        )}
                        <button
                            type="button"
                            className="admin-page-action admin-event-btn"
                            disabled={loading || saving || !dirty || !editable}
                            onClick={handleSave}
                        >
                            {saving ? "Guardando..." : "Guardar"}
                        </button>
                    </div>
                </AdminPageHeader>
            </div>
            <div className="admin-page-body">
                <section className="admin-event-card">
                    <p className="admin-event-hint">
                        Nombre, correo, teléfono y aviso de privacidad siempre se piden. Aquí agregas las preguntas extra de este evento.
                    </p>
                    {event?.status === "PUBLISHED" && (
                        <p className="admin-event-hint">
                            Si una pregunta ya tiene respuestas no se puede cambiar su tipo; si la quitas, sus respuestas se conservan en Inscritos.
                        </p>
                    )}
                    {!editable && <p className="admin-event-hint">Un evento cerrado o cancelado ya no se puede editar.</p>}

                    {loading ? (
                        <AdminSkeleton label="Cargando formulario…" variant="form" count={2} />
                    ) : fields.length === 0 ? (
                        <p className="admin-event-empty">Este evento solo pide los datos básicos.</p>
                    ) : (
                        <ol className="event-form-list">
                            {fields.map((field, index) => {
                                const error = showErrors ? errors[index] : null;
                                return (
                                    <li key={field.key} className="event-form-item">
                                        <div className="event-form-item-head">
                                            <strong>Pregunta {index + 1}</strong>
                                            <div className="event-form-item-tools">
                                                <button type="button" aria-label="Subir" disabled={index === 0} onClick={() => move(index, -1)}>
                                                    <ArrowUp size={16} />
                                                </button>
                                                <button type="button" aria-label="Bajar" disabled={index === fields.length - 1} onClick={() => move(index, 1)}>
                                                    <ArrowDown size={16} />
                                                </button>
                                                <button type="button" aria-label="Quitar" className="event-form-remove" onClick={() => remove(index)}>
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        </div>

                                        <div className="admin-event-grid">
                                            <div className="admin-event-field">
                                                <label htmlFor={`label-${field.key}`}>Pregunta</label>
                                                <input
                                                    id={`label-${field.key}`}
                                                    type="text"
                                                    value={field.label}
                                                    onChange={(e) => update(index, { label: e.target.value })}
                                                    className={error && field.label.trim() === "" ? "admin-event-input--error" : ""}
                                                />
                                            </div>

                                            <div className="admin-event-field">
                                                <label htmlFor={`type-${field.key}`}>Tipo de respuesta</label>
                                                <select
                                                    id={`type-${field.key}`}
                                                    value={field.type}
                                                    onChange={(e) => update(index, { type: e.target.value as EventFormFieldType })}
                                                >
                                                    {Object.entries(typeLabels).map(([value, label]) => (
                                                        <option key={value} value={value}>
                                                            {label}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>

                                            {isChoice(field.type) && (
                                                <div className="admin-event-field admin-event-field--wide">
                                                    <label htmlFor={`option-${field.key}-0`}>Opciones</label>
                                                    {field.options.map((option, optionIndex) => (
                                                        <div className="event-form-option" key={optionIndex}>
                                                            <input
                                                                id={`option-${field.key}-${optionIndex}`}
                                                                type="text"
                                                                aria-label={`Opción ${optionIndex + 1}`}
                                                                value={option}
                                                                onChange={(e) =>
                                                                    updateOptions(index, (options) =>
                                                                        options.map((o, i) => (i === optionIndex ? e.target.value : o)),
                                                                    )
                                                                }
                                                                className={error && option.trim() === "" ? "admin-event-input--error" : ""}
                                                            />
                                                            <button
                                                                type="button"
                                                                className="admin-event-btn admin-event-btn--small admin-event-btn--danger"
                                                                onClick={() => updateOptions(index, (options) => options.filter((_, i) => i !== optionIndex))}
                                                            >
                                                                Quitar
                                                            </button>
                                                        </div>
                                                    ))}
                                                    <button
                                                        type="button"
                                                        className="admin-event-btn admin-event-btn--small admin-event-btn--ghost event-form-option-add"
                                                        disabled={field.options.length >= MAX_OPTIONS}
                                                        onClick={() => addOption(index, field.key, field.options.length)}
                                                    >
                                                        <Plus size={16} /> Agregar opción
                                                    </button>
                                                </div>
                                            )}

                                            <div className={`admin-event-field${isText(field.type) ? "" : " admin-event-field--wide"}`}>
                                                <label htmlFor={`help-${field.key}`}>Ayuda (opcional)</label>
                                                <input
                                                    id={`help-${field.key}`}
                                                    type="text"
                                                    value={field.helpText}
                                                    onChange={(e) => update(index, { helpText: e.target.value })}
                                                />
                                            </div>

                                            {isText(field.type) && (
                                                <div className="admin-event-field">
                                                    <label htmlFor={`max-${field.key}`}>Largo máximo (opcional)</label>
                                                    <input
                                                        id={`max-${field.key}`}
                                                        type="text"
                                                        inputMode="numeric"
                                                        placeholder={field.type === "SHORT_TEXT" ? "300" : "2000"}
                                                        value={field.maxLength}
                                                        onChange={(e) => update(index, { maxLength: e.target.value })}
                                                    />
                                                </div>
                                            )}
                                        </div>

                                        <label className="event-form-required">
                                            <input
                                                type="checkbox"
                                                checked={field.required}
                                                onChange={(e) => update(index, { required: e.target.checked })}
                                            />
                                            Obligatoria
                                        </label>

                                        {error && <span className="admin-event-error">{error}</span>}
                                    </li>
                                );
                            })}
                        </ol>
                    )}
                </section>
            </div>
        </div>
    );
}
