import api from "./api";

export type ApiEvent = {
    id: string;
    title: string;
    description: string | null;
    category: string | null;
    audience: string | null;
    venue: string | null;
    startDate: string | null;   // llega como texto: "2026-10-12T19:00:00Z"
    endDate: string | null;
    capacity: number | null;
    cost: number;
    status: "DRAFT" | "PUBLISHED" | "CLOSED" | "CANCELLED";
    closesAt: string | null;    // cierre de inscripciones
    imageIds: string[];         // galería en orden; la primera es la portada
};

export function eventImageUrl(eventId: string, imageId: string): string {
    return `/api/events/${eventId}/images/${imageId}`;
}

type RawEvent = Omit<ApiEvent, "cost" | "imageIds" | "closesAt"> & {
    costCents: number;
    imageIds?: string[];
    closesAt?: string | null;
};

function normalize({ costCents, ...event }: RawEvent): ApiEvent {
    return { ...event, cost: costCents / 100, imageIds: event.imageIds ?? [], closesAt: event.closesAt ?? null };
}

function toRequest({ cost, ...payload }: EventPayload) {
    return { ...payload, costCents: Math.round(cost * 100) };
}

export async function getEvents(): Promise<ApiEvent[]> {
    const response = await fetch("/api/events");
    if (!response.ok) {
        throw new Error("No se pudieron cargar los eventos");
    }
    const events: RawEvent[] = await response.json();
    return events.map(normalize);
}

export async function getEvent(id: string): Promise<ApiEvent> {
    const response = await fetch(`/api/events/${id}`);
    if (!response.ok) {
        throw new Error("No se pudo cargar el evento");
    }
    return normalize(await response.json());
}

// Lo que se manda al crear un evento (coincide con EventRequest del backend)
export type EventPayload = {
    title: string;
    description: string | null;
    category: string | null;
    audience: string | null;
    venue: string | null;
    startDate: string | null;
    endDate: string | null;
    capacity: number | null;
    cost: number;
};

// Todos los eventos
export async function getAllEvents(): Promise<ApiEvent[]> {
    const { data } = await api.get<RawEvent[]>("/events/manage");
    return data.map(normalize);
}

// El evento queda como borrador
export async function createEvent(payload: EventPayload): Promise<ApiEvent> {
    const { data } = await api.post<RawEvent>("/events", toRequest(payload));
    return normalize(data);
}

export async function publishEvent(id: string): Promise<ApiEvent> {
    const { data } = await api.patch<RawEvent>(`/events/${id}/publish`);
    return normalize(data);
}
export async function updateEvent(id: string, payload: EventPayload): Promise<ApiEvent> {
    const { data } = await api.put<RawEvent>(`/events/${id}`, toRequest(payload));
    return normalize(data);
}


export async function deleteEvent(id: string): Promise<void> {
    await api.delete(`/events/${id}`);
}
// Las tres regresan el evento actualizado
export async function uploadEventImage(eventId: string, image: Blob): Promise<ApiEvent> {
    const form = new FormData();
    form.append("file", image, "imagen.jpg");
    const { data } = await api.post<RawEvent>(`/events/${eventId}/images`, form, {
        headers: { "Content-Type": "multipart/form-data" },
    });
    return normalize(data);
}

// Vista previa para la consola
export async function getEventImagePreview(eventId: string, imageId: string): Promise<Blob> {
    const { data } = await api.get<Blob>(`/events/${eventId}/images/${imageId}/preview`, { responseType: "blob" });
    return data;
}

export async function makeEventCover(eventId: string, imageId: string): Promise<ApiEvent> {
    const { data } = await api.patch<RawEvent>(`/events/${eventId}/images/${imageId}/cover`);
    return normalize(data);
}

export async function deleteEventImage(eventId: string, imageId: string): Promise<ApiEvent> {
    const { data } = await api.delete<RawEvent>(`/events/${eventId}/images/${imageId}`);
    return normalize(data);
}

// Consola: tambien trae el formulario de los borradores
export async function getEventFormManage(eventId: string): Promise<EventForm> {
    const { data } = await api.get<EventForm>(`/events/${eventId}/form/manage`);
    return data;
}

// las preguntas que ya no vienen se borran; si tienen respuestas, el back solo las desactiva
export async function saveEventForm(eventId: string, fields: EventFormFieldInput[]): Promise<EventForm> {
    const { data } = await api.put<EventForm>(`/events/${eventId}/form`, { fields });
    return data;
}


// Campos extra que pide cada evento; los fijos (nombre, correo, teléfono) no van aquí
export type EventFormFieldType = "SHORT_TEXT" | "LONG_TEXT" | "NUMBER" | "DATE" | "SELECT" | "CHECKBOX" | "FILE";

export type EventFormField = {
    id: string;
    label: string;
    type: EventFormFieldType;
    required: boolean;
    options: string[];
    helpText: string | null;
    maxLength: number | null;
};

// Al guardar, una pregunta nueva todavía no tiene id
export type EventFormFieldInput = Omit<EventFormField, "id"> & { id: string | null };

// Lista vacía: el evento solo pide los datos básicos
export type EventForm = {
    fields: EventFormField[];
};

export type FormAnswer = string | number | boolean;

// Pública: solo eventos publicados
export async function getEventForm(eventId: string): Promise<EventForm> {
    const response = await fetch(`/api/events/${eventId}/form`, { cache: "no-store" });
    if (!response.ok) {
        throw new Error("No se pudo cargar el formulario de inscripción");
    }
    return response.json();
}

// Se inscribe con nombre y correo, sin cuenta
export type RegistrationPayload = {
    name: string;
    email: string;
    phone: string | null;
    privacyAccepted: boolean;
    answers: Record<string, FormAnswer>;
};

// emailSent: false si el correo no pudo salir la inscripcion si se quedara 
export type RegistrationResult = {
    folio: string;
    eventTitle: string;
    email: string;
    emailSent: boolean;
};

export type Participant = {
    id: string;
    folio: string;
    name: string;
    email: string;
    phone: string | null;
    registeredAt: string;
    answers: { fieldId: string; label: string; value: string; file: boolean }[];
    // Ya pagó en taquilla
    paid: boolean;
};

export async function registerToEvent(
    eventId: string,
    payload: RegistrationPayload,
    files: Record<string, File> = {},
): Promise<RegistrationResult> {
    const json = JSON.stringify(payload);
    let init: RequestInit = { method: "POST", headers: { "Content-Type": "application/json" }, body: json };
    if (Object.keys(files).length > 0) {
        const body = new FormData();
        body.append("data", new Blob([json], { type: "application/json" }));
        Object.entries(files).forEach(([fieldId, file]) => body.append(fieldId, file));
        // Sin Content-Type: el navegador pone el de multipart con su separador
        init = { method: "POST", body };
    }
    const response = await fetch(`/api/events/${eventId}/registrations`, init);
    const data = await response.json().catch(() => null);
    if (!response.ok) {
        // El backend responde { code, message, details: [{ field, message }] }
        const details = Array.isArray(data?.details) ? data.details.map((d: { message: string }) => d.message).join(" ") : "";
        throw new Error(details || data?.message || "No pudimos completar tu inscripción. Intenta de nuevo.");
    }
    return data as RegistrationResult;
}

// Solo la consola; se pide con la sesión porque el bucket es privado
export async function getParticipantDocument(eventId: string, participantId: string, fieldId: string): Promise<Blob> {
    const { data } = await api.get<Blob>(`/events/${eventId}/registrations/${participantId}/files/${fieldId}`, {
        responseType: "blob",
    });
    return data;
}

// Solo ADMIN y CONTROL
export async function getParticipants(eventId: string): Promise<Participant[]> {
    const { data } = await api.get<Participant[]>(`/events/${eventId}/registrations`);
    return data;
}
