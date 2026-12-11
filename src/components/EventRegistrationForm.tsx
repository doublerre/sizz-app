import { useEffect, useMemo, useState } from "react";
import { Controller, useForm, type Control, type Resolver, type UseFormRegisterReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { CheckCircle2 } from "lucide-react";
import {
    getEventForm,
    registerToEvent,
    type EventForm,
    type EventFormField,
    type FormAnswer,
    type RegistrationResult,
} from "@/services/eventsApi";
import DateInput from "@/components/DateInput";
import { SkeletonBlock } from "@/components/admin/AdminSkeleton";
import "./EventRegistrationForm.css";

// Mismas reglas que RegistrationRequest en el backend
const baseSchema = z.object({
    name: z.string().trim().min(1, "Escribe tu nombre").max(300, "Máximo 300 caracteres"),
    email: z
        .string()
        .trim()
        .min(1, "Escribe tu correo")
        .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Correo no válido"),
    phone: z.string().refine((v) => v === "" || /^\d{10}$/.test(v), "Escribe 10 dígitos"),
    privacyAccepted: z.boolean().refine((v) => v, "Debes aceptar el aviso de privacidad"),
});

type FormValues = z.infer<typeof baseSchema> & { answers: Record<string, string | boolean | FileList> };

const TEXT_MAX = { SHORT_TEXT: 300, LONG_TEXT: 2000 };
const REQUIRED = "Este campo es obligatorio";
const FILE_MAX_BYTES = 10 * 1024 * 1024;
const FILE_TOTAL_MAX_BYTES = 30 * 1024 * 1024;
const FILE_TYPES = ["application/pdf", "image/png", "image/jpeg", "image/webp"];
const fileOf = (value: unknown) => (value instanceof FileList && value.length > 0 ? value[0] : null);

// Una regla de zod por campo
function fieldSchema(field: EventFormField) {
    switch (field.type) {
        case "SHORT_TEXT":
        case "LONG_TEXT": {
            const max = field.maxLength ?? TEXT_MAX[field.type];
            const text = z.string().trim().max(max, `Máximo ${max} caracteres`);
            return field.required ? text.min(1, REQUIRED) : text;
        }
        case "NUMBER": {
            const number = field.required ? z.string().trim().min(1, REQUIRED) : z.string().trim();
            return number.refine((v) => v === "" || Number.isFinite(Number(v)), "Escribe un número");
        }
        case "DATE":
        case "SELECT":
            return field.required ? z.string().min(1, REQUIRED) : z.string();
        case "CHECKBOX":
            return field.required ? z.boolean().refine((v) => v, "Debes marcar esta casilla") : z.boolean();
        case "FILE":
            return z
                .any()
                .refine((v) => !field.required || fileOf(v) !== null, REQUIRED)
                .refine((v) => (fileOf(v)?.size ?? 0) <= FILE_MAX_BYTES, "Máximo 10 MB")
                .refine((v) => {
                    const file = fileOf(v);
                    return !file || FILE_TYPES.includes(file.type);
                }, "Solo PDF, JPG, PNG o WEBP");
    }
}

function defaultAnswer(field: EventFormField) {
    return field.type === "CHECKBOX" ? false : "";
}

// Lo que se manda al bac
function toAnswers(fields: EventFormField[], values: FormValues["answers"]): Record<string, FormAnswer> {
    const answers: Record<string, FormAnswer> = {};
    for (const field of fields) {
        const value = values[field.id];
        if (field.type === "FILE" || value === "" || value instanceof FileList) continue;
        answers[field.id] = field.type === "NUMBER" ? Number(value) : typeof value === "string" ? value.trim() : value;
    }
    return answers;
}

function toFiles(fields: EventFormField[], values: FormValues["answers"]): Record<string, File> {
    const files: Record<string, File> = {};
    for (const field of fields) {
        const file = field.type === "FILE" ? fileOf(values[field.id]) : null;
        if (file) files[field.id] = file;
    }
    return files;
}

function errorMessage(err: unknown): string {
    return err instanceof Error ? err.message : "No pudimos completar tu inscripción. Intenta de nuevo.";
}

export default function EventRegistrationForm({
    eventId,
    onDirtyChange,
}: {
    eventId: string;
    onDirtyChange?: (dirty: boolean) => void;
}) {
    const [form, setForm] = useState<EventForm | null>(null);
    const [loadError, setLoadError] = useState("");

    useEffect(() => {
        let active = true;
        getEventForm(eventId)
            .then((data) => active && setForm(data))
            .catch((err) => active && setLoadError(errorMessage(err)));
        return () => {
            active = false;
        };
    }, [eventId]);

    if (loadError) {
        return <p className="event-register-alert" role="alert">{loadError}</p>;
    }
    if (!form) {
        // Campos grises mientras llega el formulario
        return (
            <div className="event-register-loading" role="status" aria-label="Cargando formulario">
                {[0, 1, 2].map((item) => (
                    <div key={item} aria-hidden="true">
                        <SkeletonBlock className="event-register-loading__label" />
                        <SkeletonBlock className="event-register-loading__input" />
                    </div>
                ))}
            </div>
        );
    }
    return <RegistrationFields eventId={eventId} form={form} onDirtyChange={onDirtyChange} />;
}

function RegistrationFields({
    eventId,
    form,
    onDirtyChange,
}: {
    eventId: string;
    form: EventForm;
    onDirtyChange?: (dirty: boolean) => void;
}) {
    const [result, setResult] = useState<RegistrationResult | null>(null);
    const [apiError, setApiError] = useState("");

    const resolver = useMemo(() => {
        const answers = z.object(Object.fromEntries(form.fields.map((f) => [f.id, fieldSchema(f)])));
        return zodResolver(baseSchema.extend({ answers })) as unknown as Resolver<FormValues>;
    }, [form.fields]);

    const {
        register,
        handleSubmit,
        control,
        formState: { errors, isSubmitting, isDirty },
    } = useForm<FormValues>({
        resolver,
        defaultValues: {
            name: "",
            email: "",
            phone: "",
            privacyAccepted: false,
            answers: Object.fromEntries(form.fields.map((f) => [f.id, defaultAnswer(f)])),
        },
    });
    useEffect(() => {
        onDirtyChange?.(isDirty && !result);
    }, [isDirty, result, onDirtyChange]);

    const onSubmit = async (values: FormValues) => {
        setApiError("");
        const files = toFiles(form.fields, values.answers);
        const totalBytes = Object.values(files).reduce((total, file) => total + file.size, 0);
        if (totalBytes > FILE_TOTAL_MAX_BYTES) {
            setApiError("Los documentos de la inscripción deben pesar como máximo 30 MB en total.");
            return;
        }
        try {
            setResult(
                await registerToEvent(
                    eventId,
                    {
                        name: values.name.trim(),
                        email: values.email.trim(),
                        phone: values.phone === "" ? null : values.phone,
                        privacyAccepted: values.privacyAccepted,
                        answers: toAnswers(form.fields, values.answers),
                    },
                    files,
                ),
            );
        } catch (err) {
            setApiError(errorMessage(err));
        }
    };

    if (result) {
        return (
            <div className="event-register-done" role="status">
                <CheckCircle2 size={40} />
                <h3>¡Quedaste inscrito!</h3>
                <p className="event-register-folio">{result.folio}</p>
                <p>
                    {result.emailSent
                        ? `Te enviamos la confirmación a ${result.email}.`
                        : "Guarda tu folio: lo vas a necesitar el día del evento."}
                </p>
            </div>
        );
    }

    return (
        <form className="event-register" onSubmit={handleSubmit(onSubmit)} noValidate>
            <h3>Inscríbete</h3>

            <label htmlFor="reg-name">Nombre completo</label>
            <input id="reg-name" type="text" {...register("name")} className={errors.name ? "event-register-input--error" : ""} />
            {errors.name && <span className="event-register-error">{errors.name.message}</span>}

            <label htmlFor="reg-email">Correo electrónico</label>
            <input id="reg-email" type="email" placeholder="correo@ejemplo.com" {...register("email")} className={errors.email ? "event-register-input--error" : ""} />
            {errors.email && <span className="event-register-error">{errors.email.message}</span>}

            <label htmlFor="reg-phone">Teléfono (opcional)</label>
            <input id="reg-phone" type="text" inputMode="numeric" placeholder="10 dígitos" {...register("phone")} className={errors.phone ? "event-register-input--error" : ""} />
            {errors.phone && <span className="event-register-error">{errors.phone.message}</span>}

            {form.fields.map((field) => {
                const error = errors.answers?.[field.id]?.message;
                return (
                    <DynamicField key={field.id} field={field} error={error} register={register} control={control} />
                );
            })}

            {form.fields.some((field) => field.type === "FILE") && <p>Máximo 10 MB por documento y 30 MB en total.</p>}

            <label className="event-register-check">
                <input type="checkbox" {...register("privacyAccepted")} />
                <span>Acepto el aviso de privacidad</span>
            </label>
            {errors.privacyAccepted && <span className="event-register-error">{errors.privacyAccepted.message}</span>}

            {apiError && (
                <p className="event-register-alert" role="alert">
                    {apiError}
                </p>
            )}

            <button type="submit" className="event-register-submit" disabled={isSubmitting}>
                {isSubmitting ? "Enviando..." : "Inscribirme"}
            </button>
        </form>
    );
}

function DynamicField({
    field,
    error,
    register,
    control,
}: {
    field: EventFormField;
    error?: string;
    register: ReturnType<typeof useForm<FormValues>>["register"];
    control: Control<FormValues>;
}) {
    const id = `reg-field-${field.id}`;
    const name = `answers.${field.id}` as const;
    const label = field.required ? field.label : `${field.label} (opcional)`;
    const errorClass = error ? "event-register-input--error" : "";

    if (field.type === "CHECKBOX") {
        return (
            <>
                <label className="event-register-check">
                    <input type="checkbox" {...register(name)} />
                    <span>{label}</span>
                </label>
                {field.helpText && <span className="event-register-help">{field.helpText}</span>}
                {error && <span className="event-register-error">{error}</span>}
            </>
        );
    }

    return (
        <>
            <label htmlFor={id}>{label}</label>

            {field.type === "SHORT_TEXT" && <input id={id} type="text" {...register(name)} className={errorClass} />}
            {field.type === "LONG_TEXT" && <textarea id={id} rows={3} {...register(name)} className={errorClass} />}
            {field.type === "NUMBER" && <input id={id} type="text" inputMode="decimal" {...register(name)} className={errorClass} />}
            {field.type === "DATE" && (
                <Controller
                    control={control}
                    name={name}
                    render={({ field: date }) => (
                        <DateInput
                            id={id}
                            value={typeof date.value === "string" ? date.value : ""}
                            onChange={(e) => date.onChange(e.target.value)}
                            onBlur={date.onBlur}
                            className={errorClass}
                        />
                    )}
                />
            )}
            {field.type === "SELECT" && (
                <select id={id} {...register(name)} className={errorClass}>
                    <option value="">Selecciona una opción</option>
                    {field.options.map((option) => (
                        <option key={option} value={option}>{option}</option>
                    ))}
                </select>
            )}
            {field.type === "FILE" && (
                <>
                    <FileInput id={id} registration={register(name)} error={Boolean(error)} />
                    <span className="event-register-help">PDF o imagen, máximo 10 MB.</span>
                </>
            )}
            {field.helpText && <span className="event-register-help">{field.helpText}</span>}
            {error && <span className="event-register-error">{error}</span>}
        </>
    );
}
function FileInput({ id, registration, error }: { id: string; registration: UseFormRegisterReturn; error: boolean }) {
    const [fileName, setFileName] = useState("");
    return (
        <label htmlFor={id} className={`event-register-file${error ? " event-register-input--error" : ""}`}>
            <input
                id={id}
                type="file"
                accept={FILE_TYPES.join(",")}
                {...registration}
                onChange={(e) => {
                    setFileName(e.target.files?.[0]?.name ?? "");
                    registration.onChange(e);
                }}
            />
            <span className="event-register-file-button">Elegir archivo</span>
            <span className="event-register-file-name">{fileName || "Ningún archivo seleccionado"}</span>
        </label>
    );
}
