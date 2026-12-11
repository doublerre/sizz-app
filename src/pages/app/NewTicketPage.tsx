import { adminParametersService } from "@/services/admin.parameters.service";
import AdminSkeleton from "@/components/admin/AdminSkeleton";
import { useCallback, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import DateInput from "@/components/DateInput";
import { useToast } from "@/context/useToast";
import { apiMessage, useApiResource } from "@/hooks/useApiResource";
import { catalogService, type CatalogOption, type Tariff } from "@/services/catalog.service";
import { centsToInput, formatMoney, isMoneyInput, toCents } from "@/utils/money";
import "./NewTicketPage.css";

const generalScope = "general";

function TariffOptions({ options, saved, generalLabel }: {
  options: CatalogOption[];
  saved?: { id: string; name: string };
  generalLabel?: string;
}) {
  const activeOptions = options.filter((option) => option.active);
  return (
    <>
      <option value="">Selecciona una opción</option>
      {generalLabel && <option value={generalScope}>{generalLabel}</option>}
      {saved && !activeOptions.some(({ id }) => id === saved.id) && (
        <option value={saved.id}>{saved.name} (inactivo)</option>
      )}
      {activeOptions.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
    </>
  );
}

const dateFormat = new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeZone: "UTC" });

function NewTicketPage({ tariff, visitorTypes, capacity }: {
  tariff: Tariff | null;
  capacity: number;
  visitorTypes: CatalogOption[];
}) {
  const navigate = useNavigate();
  const toast = useToast();
  const [visitorTypeId, setVisitorTypeId] = useState(tariff ? tariff.visitorTypeId ?? generalScope : "");
  const seasonSpecial = tariff?.seasonSpecial ?? false;
  const [ticketName, setTicketName] = useState(tariff?.ticketName ?? "");
  const [internalCode, setInternalCode] = useState(tariff?.internalCode ?? "");
  const [description, setDescription] = useState(tariff?.description ?? "");
  const totalCapacity = seasonSpecial ? tariff?.totalCapacity : capacity;
  const [maxPerSale, setMaxPerSale] = useState(tariff?.maxPerSale?.toString() ?? "");
  const [saleStartsOn, setSaleStartsOn] = useState(tariff?.saleStartsOn ?? "");
  const [saleEndsOn, setSaleEndsOn] = useState(tariff?.saleEndsOn ?? "");
  const [includesGeneralExperiences, setIncludesGeneralExperiences] = useState(tariff?.includesGeneralExperiences ?? false);
  // El precio se escribe en pesos y se guarda en centavos
  const [price, setPrice] = useState(tariff ? centsToInput(tariff.price) : "");
  const [validFrom, setValidFrom] = useState(tariff?.validFrom ?? "");
  const [validUntil, setValidUntil] = useState(tariff?.validUntil ?? "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const amount = toCents(price);
    if (amount === null || amount > 99_999_999) {
      setError("Escribe un precio válido en pesos, con hasta 2 decimales.");
      return;
    }
    if (validUntil && validUntil < validFrom) {
      setError("El fin de vigencia debe ser igual o posterior al inicio.");
      return;
    }
    if (totalCapacity && maxPerSale && Number(maxPerSale) > Number(totalCapacity)) {
      setError("El máximo por venta no puede exceder el cupo total.");
      return;
    }
    setError("");
    setSaving(true);
    try {
      const request = {
        activityId: tariff?.activityId ?? null,
        visitorTypeId: visitorTypeId === generalScope ? null : visitorTypeId,
        price: amount, validFrom, validUntil: validUntil || null,
        seasonSpecial, ticketName: ticketName.trim() || null,
        internalCode: internalCode.trim() || null, description: description.trim() || null,
        totalCapacity: totalCapacity ? Number(totalCapacity) : null,
        maxPerSale: maxPerSale ? Number(maxPerSale) : null,
        saleStartsOn: seasonSpecial ? saleStartsOn : null,
        saleEndsOn: seasonSpecial ? saleEndsOn : null,
        includesGeneralExperiences,
      };
      if (tariff) await catalogService.updateTariff(tariff.id, request);
      else await catalogService.createTariff(request);
      toast.success(tariff ? "Tarifa actualizada." : "Tarifa creada.");
      navigate("/app/tickets");
    } catch (failure) {
      setError(apiMessage(failure));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="tickets-admin__editor">
      <form className="tickets-admin__form-card" onSubmit={handleSubmit}>
        <h2 className="tickets-admin__form-heading">Información general</h2>
        {error && <p className="tickets-admin__form-error" role="alert">{error}</p>}
        <fieldset disabled={saving}>
          <div className="tickets-admin__form-grid tickets-admin__form-grid--audience">
            <label className="tickets-admin__field">
              <span>Nombre del boleto</span>
              <input required={seasonSpecial} maxLength={160} value={ticketName} onChange={(event) => setTicketName(event.target.value)} />
            </label>
            <label className="tickets-admin__field">
              <span>Código interno</span>
              <input required={seasonSpecial} maxLength={40} value={internalCode} onChange={(event) => setInternalCode(event.target.value)} />
            </label>
            <label className="tickets-admin__field tickets-admin__field--full">
              <span>Tipo de visitante</span>
              <select required value={visitorTypeId} onChange={(event) => setVisitorTypeId(event.target.value)}>
                <TariffOptions options={visitorTypes} generalLabel={seasonSpecial ? "Público general" : undefined} saved={tariff?.visitorTypeId ? { id: tariff.visitorTypeId, name: tariff.visitorTypeName } : undefined} />
              </select>
            </label>
            <label className="tickets-admin__field tickets-admin__field--full">
              <span>Descripción</span>
              <input maxLength={500} value={description} onChange={(event) => setDescription(event.target.value)} />
            </label>
          </div>
          <h3 className="tickets-admin__form-section-title">Precio y disponibilidad</h3>
          <div className="tickets-admin__form-grid tickets-admin__form-grid--pricing">
            <label className="tickets-admin__field">
              <span>Precio en pesos (MXN)</span>
              <input
                required
                type="text"
                inputMode="decimal"
                placeholder="0.00"
                value={price}
                onChange={(event) => isMoneyInput(event.target.value) && setPrice(event.target.value)}
              />
            </label>
            <label className="tickets-admin__field">
              <span>Cupo total</span>
              <input type="number" readOnly value={totalCapacity ?? ""} />
            </label>
            <label className="tickets-admin__field">
              <span>Máximo por venta</span>
              <input required={seasonSpecial} type="number" min={1} max={2147483647} step={1} value={maxPerSale} onChange={(event) => setMaxPerSale(event.target.value)} />
            </label>
          </div>
          {seasonSpecial && (
            <>
              <h3 className="tickets-admin__form-section-title">Fechas de venta</h3>
              <div className="tickets-admin__form-grid tickets-admin__form-grid--audience">
                <div className="tickets-admin__field">
                  <label htmlFor="ticket-saleStartsOn">Inicio de venta</label>
                  <DateInput id="ticket-saleStartsOn" required value={saleStartsOn} onChange={(event) => setSaleStartsOn(event.target.value)} />
                </div>
                <div className="tickets-admin__field">
                  <label htmlFor="ticket-saleEndsOn">Fin de venta</label>
                  <DateInput id="ticket-saleEndsOn" required min={saleStartsOn || undefined} value={saleEndsOn} onChange={(event) => setSaleEndsOn(event.target.value)} />
                </div>
              </div>
            </>
          )}
          <h3 className="tickets-admin__form-section-title">Vigencia de acceso</h3>
          <div className="tickets-admin__form-grid tickets-admin__form-grid--audience">
            <div className="tickets-admin__field">
              <label htmlFor="ticket-validFrom">Inicio de acceso</label>
              <DateInput id="ticket-validFrom" required value={validFrom} onChange={(event) => setValidFrom(event.target.value)} />
            </div>
            <div className="tickets-admin__field">
              <label htmlFor="ticket-validUntil">{seasonSpecial ? "Fin de acceso" : "Fin de acceso (opcional)"}</label>
              <DateInput id="ticket-validUntil" required={seasonSpecial} min={validFrom || undefined} value={validUntil} onChange={(event) => setValidUntil(event.target.value)} />
            </div>
          </div>
          <label className="tickets-admin__experience-option">
            <input type="checkbox" checked={includesGeneralExperiences} onChange={(event) => setIncludesGeneralExperiences(event.target.checked)} />
            <strong>Incluye experiencias generales</strong>
          </label>
          <div className="tickets-admin__form-actions">
            <Link className="tickets-admin__button tickets-admin__button--text" to="/app/tickets">Cancelar</Link>
            <button className="tickets-admin__button tickets-admin__button--primary" type="submit">
              {saving ? "Guardando…" : tariff ? "Guardar cambios" : "Guardar boleto"}
            </button>
          </div>
        </fieldset>
      </form>
      <aside className="tickets-admin__preview" aria-label="Vista previa">
        <h2>Vista previa</h2>
        <div className="tickets-admin__preview-ticket">
          <span className={`tickets-admin__status tickets-admin__status--${seasonSpecial ? "season" : "active"}`}>
            {seasonSpecial ? "Temporada" : "Permanente"}
          </span>
          <h3>{ticketName.trim() || tariff?.activityName || "Entrada general"}</h3>
          <strong>{toCents(price) !== null ? formatMoney(toCents(price)!) : "—"}</strong>
          {description.trim() && <p>{description}</p>}
          {validFrom && (
            <p>{dateFormat.format(new Date(validFrom))}{validUntil ? ` – ${dateFormat.format(new Date(validUntil))}` : ""}</p>
          )}
          {includesGeneralExperiences && <p>Incluye experiencias generales</p>}
          <span className={`tickets-admin__status tickets-admin__status--${tariff?.active === false ? "inactive" : "active"}`}>
            {tariff?.active === false ? "Inactivo" : "Activo"}
          </span>
        </div>
        {seasonSpecial && saleStartsOn && saleEndsOn && (
          <div className="tickets-admin__preview-window">
            <strong>Venta en taquilla</strong>
            <p>{dateFormat.format(new Date(saleStartsOn))} – {dateFormat.format(new Date(saleEndsOn))}</p>
          </div>
        )}
      </aside>
    </div>
  );
}

export function NewTicketRoute() {
  const { tariffId } = useParams();
  const load = useCallback(async () => {
    const [tariff, visitorTypes, capacity] = await Promise.all([
      tariffId ? catalogService.getTariff(tariffId) : Promise.resolve(null),
      catalogService.getVisitorTypes(),
      adminParametersService.museumCapacity(),
    ]);
    return { tariff, capacity, visitorTypes: visitorTypes.filter(option => ["NINO", "NINA", "ADOLESCENTE", "ADULTO", "ADULTO_MAYOR"].includes(option.code)) };
  }, [tariffId]);
  const { data, loading, error, reload } = useApiResource(load);

  if (loading) return <AdminSkeleton label="Cargando tarifa y catálogos…" variant="form" />;
  if (error) return <div role="alert">{error} <button type="button" onClick={reload}>Reintentar</button></div>;
  if (data && !data.capacity) return <p role="alert">Define el aforo máximo del museo en <Link to="/app/configuracion">Configuración</Link> para guardar boletos.</p>;
  return data && <NewTicketPage key={tariffId ?? "new"} {...data} />;
}
