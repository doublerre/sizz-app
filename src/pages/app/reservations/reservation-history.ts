import { dateLabel, timeLabel } from "./reservations.data.ts";

export const slotStatusLabels: Readonly<Record<string, string>> = {
  AVAILABLE: "Disponible",
  CLOSED: "Cerrada",
  FULL: "Sin cupo",
};

export const slotActionLabels: Readonly<Record<string, string>> = {
  EXCEPTION_CREATED: "Se añadió un horario extraordinario",
  RANGE_CLOSED: "Se cerró la franja como parte de un cierre de horarios",
  SLOT_UPDATED: "Se actualizó la franja",
  STATUS_CHANGE: "Cambió el estado de la franja",
};

export const reservationActionLabels: Readonly<Record<string, string>> = {
  RESERVATION_UPDATED: "Se actualizaron los datos de la reservación",
  RESCHEDULED: "Se reprogramó la visita",
};

function record(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function readChanges(value: string | null) {
  if (!value) return null;
  try {
    return record(JSON.parse(value));
  } catch {
    return null;
  }
}

function date(value: unknown) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? dateLabel(value) : undefined;
}

function time(value: unknown) {
  return typeof value === "string" && /^\d{2}:\d{2}/.test(value) ? timeLabel(value) : undefined;
}

function people(value: unknown) {
  return typeof value === "number" ? `${value} ${value === 1 ? "persona" : "personas"}` : undefined;
}

function slotStatus(value: unknown) {
  return typeof value === "string" && Object.hasOwn(slotStatusLabels, value) ? slotStatusLabels[value] : undefined;
}

function describeField(label: string, value: unknown, format: (value: unknown) => string | undefined) {
  const change = record(value);
  if (change) {
    const before = format(change.from);
    const after = format(change.to);
    if (before && after && before !== after) return `${label}: de ${before} a ${after}.`;
    return undefined;
  }
  const formatted = format(value);
  return formatted ? `${label}: ${formatted}.` : undefined;
}

export function describeSlotChanges(value: string | null): string[] {
  const changes = readChanges(value);
  if (!changes) return [];
  return [
    describeField("Fecha", changes.slotDate, date),
    describeField("Hora de inicio", changes.startTime, time),
    describeField("Hora de término", changes.endTime, time),
    describeField("Cupo máximo", changes.maxCapacity, people),
    describeField("Estado", changes.status, slotStatus),
  ].filter((line): line is string => Boolean(line));
}

function text(value: unknown) {
  if (value === null || value === "") return "sin dato";
  return typeof value === "string" ? value : undefined;
}

function visit(value: unknown) {
  const slot = record(value);
  if (!slot) return undefined;
  const day = date(slot.date);
  const start = time(slot.startTime);
  const end = time(slot.endTime);
  return day && start && end ? `${day}, de ${start} a ${end}` : undefined;
}

export function describeReservationChanges(value: string | null): string[] {
  const changes = readChanges(value);
  if (!changes) return [];
  return [
    describeField("Nombre de contacto", changes.contactName, text),
    describeField("Correo de contacto", changes.contactEmail, text),
    describeField("Teléfono de contacto", changes.contactPhone, text),
    describeField("Institución", changes.institution, text),
    describeField("Notas", changes.notes, text),
    describeField("Tamaño del grupo", changes.visitorCount, people),
    describeField("Horario de visita", changes.timeSlot, visit),
    changes.details ? "Se actualizó el desglose de visitantes." : undefined,
  ].filter((line): line is string => Boolean(line));
}
