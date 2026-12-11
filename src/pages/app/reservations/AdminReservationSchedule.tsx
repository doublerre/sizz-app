import { adminParametersService } from "@/services/admin.parameters.service";
import AdminSkeleton from "@/components/admin/AdminSkeleton";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, CalendarDays, CalendarPlus, CalendarRange, RefreshCw } from "lucide-react";
import DateInput from "@/components/DateInput";
import TableActions from "@/components/scholarships/TableActions";
import { useToast } from "@/context/useToast";
import { useApiResource } from "@/hooks/useApiResource";
import { reservationsService, type ScheduleTemplateRequest, type TimeSlotStatus, type TimeSlotHistoryResponse } from "@/services/reservations.service";
import { dateLabel } from "./reservations.data";
import { describeSlotChanges, slotActionLabels, slotStatusLabels } from "./reservation-history";
import "./reservations.css";

const weekdayNames = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
function localDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function dateOffset(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return localDate(date);
}

function localTime(value: string): string {
  return value.length === 5 ? `${value}:00` : value;
}

const scheduleViews = [
  { id: "slots", label: "Franjas", icon: CalendarDays },
  { id: "templates", label: "Plantillas semanales", icon: CalendarRange },
  { id: "adjustments", label: "Ajustar disponibilidad", icon: CalendarPlus },
] as const;

const slotStatusStyles: Record<TimeSlotStatus, string> = {
  AVAILABLE: "res-status--approved",
  CLOSED: "res-status--rejected",
  FULL: "res-status--pending",
};

function ScheduleDate({ id, label, value, onChange, min, max }: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  min?: string;
  max?: string;
}) {
  return (
    <div className="res-schedule-field">
      <label htmlFor={id}>{label}</label>
      <DateInput id={id} required value={value} min={min} max={max} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}

export default function AdminReservationSchedule() {
  const toast = useToast();
  const [view, setView] = useState<(typeof scheduleViews)[number]["id"]>("slots");
  const [adjustment, setAdjustment] = useState("generate");
  const [generating, setGenerating] = useState(false);
  const [generateFrom, setGenerateFrom] = useState(() => dateOffset(0));
  const [generateTo, setGenerateTo] = useState(() => dateOffset(30));
  const [selectedTemplateId, setSelectedTemplateId] = useState("");
  const [fromDate, setFromDate] = useState(dateOffset(0));
  const [toDate, setToDate] = useState(dateOffset(30));
  const [templateId, setTemplateId] = useState("");
  const [dayOfWeek, setDayOfWeek] = useState(1);
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("10:00");
  const [saving, setSaving] = useState(false);
  const [exceptionDate, setExceptionDate] = useState(dateOffset(1));
  const [exceptionStart, setExceptionStart] = useState("09:00");
  const [exceptionEnd, setExceptionEnd] = useState("10:00");
  const [exceptionCapacity, setExceptionCapacity] = useState<number | undefined>();
  const [closureFrom, setClosureFrom] = useState(dateOffset(1));
  const [closureTo, setClosureTo] = useState(dateOffset(1));
  const [closureReason, setClosureReason] = useState("");
  const [slotToEdit, setSlotToEdit] = useState("");
  const [slotStart, setSlotStart] = useState("");
  const [slotEnd, setSlotEnd] = useState("");
  const [slotCapacity, setSlotCapacity] = useState(1);
  const [slotReason, setSlotReason] = useState("");
  const [historySlot, setHistorySlot] = useState("");
  const [slotHistory, setSlotHistory] = useState<TimeSlotHistoryResponse[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState(false);
  const historyRequest = useRef(0);
  const slotEditorHeading = useRef<HTMLHeadingElement>(null);
  const historyHeading = useRef<HTMLHeadingElement>(null);
  const templateHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (view === "slots" && slotToEdit) slotEditorHeading.current?.focus();
  }, [slotToEdit, view]);

  useEffect(() => {
    if (view === "slots" && historySlot) historyHeading.current?.focus();
  }, [historySlot, view]);

  useEffect(() => {
    if (view === "templates" && templateId) templateHeading.current?.focus();
  }, [templateId, view]);

  const { data: maxCapacity, error: capacityError, reload: reloadCapacity } = useApiResource(adminParametersService.museumCapacity);
  const loadTemplates = useCallback(() => reservationsService.getScheduleTemplates(), []);
  const { data: templates, loading: templatesLoading, error: templatesError, reload: reloadTemplates } = useApiResource(loadTemplates);
  const loadSlots = useCallback(() => {
    if (!fromDate || !toDate || fromDate > toDate) return Promise.resolve([]);
    return reservationsService.getTimeSlots(fromDate, toDate);
  }, [fromDate, toDate]);
  const { data: slots, loading: slotsLoading, error: slotsError, reload: reloadSlots } = useApiResource(loadSlots);

  const resetTemplateForm = () => {
    setTemplateId("");
    setDayOfWeek(1);
    setStartTime("09:00");
    setEndTime("10:00");
  };

  const editTemplate = async (id: string) => {
    try {
      const template = await reservationsService.getScheduleTemplate(id);
      setTemplateId(template.id);
      setDayOfWeek(template.dayOfWeek);
      setStartTime(template.startTime.slice(0, 5));
      setEndTime(template.endTime.slice(0, 5));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo cargar la plantilla.");
    }
  };

  const saveTemplate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!maxCapacity) return;
    if (startTime >= endTime) {
      toast.error("La hora de fin debe ser posterior a la hora de inicio.");
      return;
    }
    setSaving(true);
    const request: ScheduleTemplateRequest = {
      dayOfWeek,
      startTime: localTime(startTime),
      endTime: localTime(endTime),
      maxCapacity,
      ...(templateId ? {} : { active: true }),
    };
    try {
      if (templateId) await reservationsService.updateScheduleTemplate(templateId, request);
      else await reservationsService.createScheduleTemplate(request);
      toast.success(templateId ? "Plantilla actualizada." : "Plantilla creada.");
      resetTemplateForm();
      reloadTemplates();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo guardar la plantilla.");
    } finally {
      setSaving(false);
    }
  };

  const deactivateTemplate = async (id: string) => {
    if (!window.confirm("¿Desactivar esta plantilla? Las franjas ya creadas no se eliminarán.")) return;
    try {
      await reservationsService.deactivateScheduleTemplate(id);
      toast.success("Plantilla desactivada.");
      if (templateId === id) resetTemplateForm();
      reloadTemplates();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo desactivar la plantilla.");
    }
  };

  const generateSlots = async () => {
    if (!generateFrom || !generateTo || generateFrom > generateTo) {
      toast.error("Selecciona un rango de fechas válido.");
      return;
    }
    const selected = templates?.find((template) => template.id === selectedTemplateId);
    if (!selected) {
      toast.error("Selecciona una plantilla activa para generar franjas.");
      return;
    }
    setGenerating(true);
    try {
      const generated = await reservationsService.generateSlots(selected.id, { fromDate: generateFrom, toDate: generateTo });
      toast.success(`Se generaron ${generated.length} franjas nuevas.`);
      if (fromDate === generateFrom && toDate === generateTo) reloadSlots();
      setFromDate(generateFrom);
      setToDate(generateTo);
      setView("slots");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudieron generar las franjas.");
    } finally {
      setGenerating(false);
    }
  };

  const changeSlotStatus = async (id: string, status: TimeSlotStatus) => {
    const reason = window.prompt("Motivo del cambio de estado (máximo 500 caracteres):");
    if (reason === null) return;
    try {
      await reservationsService.updateTimeSlotStatus(id, status, reason);
      toast.success("Estado de la franja actualizado.");
      reloadSlots();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo actualizar la franja.");
    }
  };

  const createException = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!maxCapacity || exceptionStart >= exceptionEnd) {
      toast.error("Selecciona un horario válido.");
      return;
    }
    setSaving(true);
    try {
      await reservationsService.createTimeSlotException({
        slotDate: exceptionDate,
        startTime: localTime(exceptionStart),
        endTime: localTime(exceptionEnd),
        maxCapacity: exceptionCapacity ?? maxCapacity,
      });
      toast.success("Se creó la franja extraordinaria.");
      reloadSlots();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo crear la franja extraordinaria.");
    } finally {
      setSaving(false);
    }
  };

  const closeRange = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (closureFrom > closureTo) {
      toast.error("Selecciona un rango de fechas válido.");
      return;
    }
    setSaving(true);
    try {
      const closed = await reservationsService.closeTimeSlots({
        fromDate: closureFrom,
        toDate: closureTo,
        reason: closureReason.trim(),
      });
      toast.success(`Se cerraron ${closed.length} franjas.`);
      setClosureReason("");
      reloadSlots();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo cerrar el rango.");
    } finally {
      setSaving(false);
    }
  };

  const editSlot = (slot: NonNullable<typeof slots>[number]) => {
    setHistorySlot("");
    setSlotToEdit(slot.slotId);
    setSlotStart(slot.startTime.slice(0, 5));
    setSlotEnd(slot.endTime.slice(0, 5));
    setSlotCapacity(slot.maxCapacity);
    setSlotReason("");
  };

  const saveSlot = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const original = slots?.find((slot) => slot.slotId === slotToEdit);
    if (!slotToEdit || !original || slotStart >= slotEnd) {
      toast.error("El horario de fin debe ser posterior al inicio.");
      return;
    }
    if (localTime(slotStart) === original.startTime && localTime(slotEnd) === original.endTime && slotCapacity === original.maxCapacity) {
      toast.info("No hay cambios para guardar.");
      return;
    }
    setSaving(true);
    try {
      await reservationsService.updateTimeSlot(slotToEdit, {
        startTime: localTime(slotStart),
        endTime: localTime(slotEnd),
        maxCapacity: slotCapacity,
        reason: slotReason.trim() || undefined,
      });
      toast.success("La franja se actualizó.");
      setSlotToEdit("");
      reloadSlots();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo actualizar la franja.");
    } finally {
      setSaving(false);
    }
  };

  const showSlotHistory = async (slotId: string) => {
    const request = ++historyRequest.current;
    setSlotToEdit("");
    setHistorySlot(slotId);
    setSlotHistory([]);
    setHistoryError(false);
    setHistoryLoading(true);
    try {
      const entries = await reservationsService.getTimeSlotHistory(slotId);
      if (request === historyRequest.current) setSlotHistory(entries);
    } catch {
      if (request === historyRequest.current) setHistoryError(true);
    } finally {
      if (request === historyRequest.current) setHistoryLoading(false);
    }
  };


  return (
    <div className="res-page">
      <AdminPageHeader>
        <div className="res-head__text">
          <h1 className="admin-page-title">Agenda de reservaciones</h1>
          <p className="admin-page-subtitle">Consulta horarios y cupos para las visitas.</p>
        </div>
        <div className="res-head__actions">
          <Link className="admin-page-action res-btn-secondary" to="/app/reservaciones"><ArrowLeft size={16} /> Reservaciones</Link>
        </div>
      </AdminPageHeader>

      <div className="admin-page-body res-content res-schedule-layout">
        {maxCapacity === 0 && <p role="alert">Define el aforo máximo del museo en <Link to="/app/configuracion">Configuración</Link>.</p>}
        {capacityError && <p role="alert">{capacityError} <button type="button" onClick={reloadCapacity}>Reintentar</button></p>}
        <nav className="res-schedule-nav" aria-label="Secciones de la agenda">
          {scheduleViews.map(({ id, label, icon: Icon }) => (
            <button key={id} type="button" aria-pressed={view === id} onClick={() => setView(id)}>
              <Icon size={16} aria-hidden="true" /> {label}
            </button>
          ))}
        </nav>

        {view === "slots" && (
          <section className="res-card" aria-labelledby="agenda-slots-title">
            <h2 className="res-detail-section-title" id="agenda-slots-title">Franjas de reservación</h2>
            <div className="res-schedule-generation res-schedule-filters">
              <ScheduleDate id="agenda-from" label="Desde" value={fromDate} onChange={setFromDate} max={toDate || undefined} />
              <ScheduleDate id="agenda-to" label="Hasta" value={toDate} onChange={setToDate} min={fromDate || undefined} />
              <button type="button" className="res-btn-secondary" onClick={reloadSlots}><RefreshCw size={14} /> Actualizar</button>
            </div>

            {(!fromDate || !toDate || fromDate > toDate) && <p className="res-empty" role="status">Selecciona un rango de fechas para consultar las franjas.</p>}
            {slotsLoading && <AdminSkeleton label="Cargando franjas…" />}
            {slotsError && <p className="res-empty" role="alert">{slotsError}</p>}
            {slotToEdit && <form className="res-schedule-form res-slot-editor" onSubmit={saveSlot}>
              <h3 className="res-detail-section-title" ref={slotEditorHeading} tabIndex={-1}>Editar franja</h3>
              <label>Inicio<input type="time" required value={slotStart} onChange={(event) => setSlotStart(event.target.value)} /></label>
              <label>Fin<input type="time" required value={slotEnd} onChange={(event) => setSlotEnd(event.target.value)} /></label>
              <label>Cupo<input type="number" min={Math.max(1, slots?.find((slot) => slot.slotId === slotToEdit)?.reservedCount ?? 0)} max={maxCapacity ?? undefined} required value={slotCapacity} onChange={(event) => setSlotCapacity(Number(event.target.value))} /></label>
              <label>Motivo<input maxLength={500} value={slotReason} onChange={(event) => setSlotReason(event.target.value)} /></label>
              <div className="res-schedule-actions">
                <button type="submit" className="res-btn-primary" disabled={saving}>{saving ? "Guardando…" : "Guardar franja"}</button>
                <button type="button" className="res-btn-secondary" onClick={() => setSlotToEdit("")}>Cancelar</button>
              </div>
            </form>}
            {historySlot && <section className="res-history">
              <h3 ref={historyHeading} tabIndex={-1}>Historial de franja</h3>
              <button type="button" className="res-btn-secondary" onClick={() => setHistorySlot("")}>Cerrar historial</button>
              {historyLoading ? <AdminSkeleton label="Cargando historial…" count={2} /> : historyError ? (
                <p role="alert">No se pudo cargar el historial de la franja.</p>
              ) : slotHistory.length === 0 ? <p>Sin cambios registrados.</p> : <ul>{slotHistory.map((entry) => <li key={entry.id}>
                <strong>{Object.hasOwn(slotActionLabels, entry.action) ? slotActionLabels[entry.action] : "Cambio en la franja"}</strong>
                <span>{new Date(entry.createdAt).toLocaleString("es-MX")}</span>
                {entry.reason && <small>{entry.reason}</small>}
                {describeSlotChanges(entry.changesJson).map((change) => <small key={change}>{change}</small>)}
              </li>)}</ul>}
            </section>}
            {!slotsLoading && !slotsError && Boolean(slots?.length) && (
            <div className="res-table-wrap">
              <table className="res-table">
                <thead><tr><th>Fecha</th><th>Horario</th><th>Cupo</th><th>Estado</th><th>Acción</th></tr></thead>
                <tbody>
                  {(slots ?? []).map((slot) => <tr key={slot.slotId}>
                    <td>{dateLabel(slot.slotDate)}</td>
                    <td>{slot.startTime.slice(0, 5)}–{slot.endTime.slice(0, 5)}</td>
                    <td>{slot.reservedCount}/{slot.maxCapacity} ({slot.slotsLeft} libres)</td>
                    <td><span className={`res-status ${slotStatusStyles[slot.status]}`}>{slotStatusLabels[slot.status]}</span></td>
                    <td>
                      <TableActions
                        name={`${slot.activityName ?? "franja"} · ${dateLabel(slot.slotDate)} · ${slot.startTime.slice(0, 5)}`}
                        triggerClassName="res-schedule-row-trigger"
                        popoverClassName="res-schedule-row-menu"
                      >
                        <button type="button" onClick={() => editSlot(slot)}>Editar horario y cupo</button>
                        <button type="button" onClick={() => void showSlotHistory(slot.slotId)}>Ver historial</button>
                        {slot.status !== "CLOSED" && slot.reservedCount === 0 && (
                          <button type="button" onClick={() => void changeSlotStatus(slot.slotId, "CLOSED")}>Cerrar franja</button>
                        )}
                        {slot.status !== "AVAILABLE" && slot.slotsLeft > 0 && (
                          <button type="button" onClick={() => void changeSlotStatus(slot.slotId, "AVAILABLE")}>Marcar disponible</button>
                        )}
                        {slot.status !== "FULL" && slot.reservedCount >= slot.maxCapacity && (
                          <button type="button" onClick={() => void changeSlotStatus(slot.slotId, "FULL")}>Marcar sin cupo</button>
                        )}
                      </TableActions>
                    </td>
                  </tr>)}
                </tbody>
              </table>
            </div>
            )}
            {fromDate && toDate && fromDate <= toDate && !slotsLoading && !slotsError && slots?.length === 0 && <p>No hay franjas en el rango seleccionado.</p>}
          </section>
        )}

        {view === "templates" && (
          <section className="res-card">
            <h2 ref={templateHeading} tabIndex={-1} className="res-detail-section-title">Plantillas semanales</h2>
            <p className="res-schedule-intro">Define los horarios que se repiten cada semana.</p>
            <form className="res-schedule-form" onSubmit={saveTemplate}>
              <label>Día de la semana
                <select value={dayOfWeek} onChange={(event) => setDayOfWeek(Number(event.target.value))}>
                  {weekdayNames.map((day, index) => <option key={day} value={index + 1}>{day}</option>)}
                </select>
              </label>
              <label>Hora de inicio<input type="time" required value={startTime} onChange={(event) => setStartTime(event.target.value)} /></label>
              <label>Hora de fin<input type="time" required value={endTime} onChange={(event) => setEndTime(event.target.value)} /></label>
              <label>Cupo máximo<input type="number" readOnly value={maxCapacity ?? ""} /></label>
              <div className="res-schedule-actions">
                <button className="res-btn-primary" type="submit" disabled={saving || !maxCapacity}>{saving ? "Guardando…" : templateId ? "Actualizar plantilla" : "Crear plantilla"}</button>
                {templateId && <button className="res-btn-secondary" type="button" onClick={resetTemplateForm}>Cancelar edición</button>}
              </div>
            </form>

            <div className="res-schedule-list-header">
              <h3>Plantillas activas</h3>
              <button type="button" className="res-btn-secondary" onClick={reloadTemplates} aria-label="Actualizar plantillas"><RefreshCw size={14} /></button>
            </div>
            {templatesLoading && <AdminSkeleton label="Cargando plantillas…" />}
            {templatesError && <p className="res-empty" role="alert">{templatesError}</p>}
            {!templatesLoading && templates?.map((template) => (
              <article className="res-template-row" key={template.id}>
                <div><strong>{weekdayNames[template.dayOfWeek - 1] ?? `Día ${template.dayOfWeek}`}</strong><span>{template.startTime.slice(0, 5)}–{template.endTime.slice(0, 5)} · cupo {template.maxCapacity}</span></div>
                <div className="res-template-actions">
                  <button type="button" className="res-btn-secondary" onClick={() => void editTemplate(template.id)}>Editar</button>
                  <button type="button" className="res-btn-secondary" onClick={() => void deactivateTemplate(template.id)}>Desactivar</button>
                </div>
              </article>
            ))}
            {!templatesLoading && !templatesError && templates?.length === 0 && <p>No hay plantillas activas.</p>}
          </section>
        )}

        {view === "adjustments" && (
          <section className="res-card" aria-labelledby="agenda-adjustments-title">
            <h2 className="res-detail-section-title" id="agenda-adjustments-title">Ajustar disponibilidad</h2>
            <div className="res-schedule-generation res-schedule-operation">
              <label>¿Qué necesitas hacer?
                <select value={adjustment} onChange={(event) => setAdjustment(event.target.value)}>
                  <option value="generate">Generar desde plantilla</option>
                  <option value="exception">Añadir un horario extraordinario</option>
                  <option value="close">Cerrar horarios en un rango</option>
                </select>
              </label>
            </div>
            {adjustment === "generate" && (
              <form className="res-schedule-generation" onSubmit={(event) => { event.preventDefault(); void generateSlots(); }}>
                <label>Plantilla
                  <select value={selectedTemplateId} onChange={(event) => setSelectedTemplateId(event.target.value)}>
                    <option value="">Selecciona plantilla</option>
                    {(templates ?? []).map((template) => <option key={template.id} value={template.id}>{weekdayNames[template.dayOfWeek - 1]} · {template.startTime.slice(0, 5)}–{template.endTime.slice(0, 5)}</option>)}
                  </select>
                </label>
                <ScheduleDate id="generate-from" label="Desde" value={generateFrom} onChange={setGenerateFrom} max={generateTo || undefined} />
                <ScheduleDate id="generate-to" label="Hasta" value={generateTo} onChange={setGenerateTo} min={generateFrom || undefined} />
                <button type="submit" className="res-btn-primary" disabled={generating || !selectedTemplateId || !generateFrom || !generateTo}>{generating ? "Generando…" : "Generar franjas"}</button>
              </form>
            )}
            {adjustment === "exception" && (
              <form className="res-schedule-form" onSubmit={createException}>
                <ScheduleDate id="exception-date" label="Fecha" value={exceptionDate} onChange={setExceptionDate} min={dateOffset(1)} />
                <label>Inicio<input type="time" required value={exceptionStart} onChange={(event) => setExceptionStart(event.target.value)} /></label>
                <label>Fin<input type="time" required value={exceptionEnd} onChange={(event) => setExceptionEnd(event.target.value)} /></label>
                <label>Cupo<input type="number" min={1} max={maxCapacity ?? undefined} required value={exceptionCapacity ?? maxCapacity ?? ""} onChange={(event) => setExceptionCapacity(Number(event.target.value))} /></label>
                <button type="submit" className="res-btn-primary" disabled={saving || !maxCapacity}>{saving ? "Guardando…" : "Añadir horario"}</button>
              </form>
            )}
            {adjustment === "close" && (
              <form className="res-schedule-form" onSubmit={closeRange}>
                <ScheduleDate id="closure-from" label="Desde" value={closureFrom} onChange={setClosureFrom} max={closureTo || undefined} />
                <ScheduleDate id="closure-to" label="Hasta" value={closureTo} onChange={setClosureTo} min={closureFrom || undefined} />
                <label>Motivo<input required maxLength={500} value={closureReason} onChange={(event) => setClosureReason(event.target.value)} /></label>
                <button type="submit" className="res-btn-secondary" disabled={saving}>{saving ? "Guardando…" : "Cerrar franjas"}</button>
              </form>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
