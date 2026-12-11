import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { isAxiosError } from 'axios';
import { useLocation, useNavigate } from 'react-router-dom';
import { Ticket } from 'lucide-react';
import { Sidebar } from '../components/SideBarBox';
import { getTicketType, TICKET_TYPES } from '../data/ticketTypes';
import { useAuth } from '../context/useAuth';
import { catalogService, type Tariff } from '../services/catalog.service';
import { salesHistoryService, type RegistrationLookup } from '../services/sales-history.service';
import type { SaleDraft } from '../types/boxOffice';
import { formatMoney } from '../utils/money';
import './NewSale.css';
import AdminPageHeader from '@/components/admin/AdminPageHeader';

function getToday() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Mexico_City" }).format();
}

function formatPrice(price: number) {
  return formatMoney(price);
}

function getRegistrationError(error: unknown) {
  if (isAxiosError<{ message?: string; detail?: string }>(error) && error.response?.status !== 500) {
    return error.response?.data?.message ?? error.response?.data?.detail ?? 'No se pudo buscar la inscripción.';
  }
  return 'No se pudo buscar la inscripción.';
}

//Datos de backend para las tarifas
export const NewSale = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const existingDraft = (location.state as SaleDraft | null) ?? null;
  const [visitDate] = useState(getToday());
  const [tariffs, setTariffs] = useState<Tariff[]>([]);
  const [quantities, setQuantities] = useState<Record<string, number>>(() =>
    Object.fromEntries(existingDraft?.items.map(({ tariffId, quantity }) => [tariffId, quantity]) ?? []),
  );
  const [isLoadingTariffs, setIsLoadingTariffs] = useState(true);
  const [tariffsError, setTariffsError] = useState<string | null>(null);
  const [folio, setFolio] = useState('');
  const [registration, setRegistration] = useState<RegistrationLookup | null>(null);
  const [registrationError, setRegistrationError] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  // Cada búsqueda lleva un número; si el folio cambia, las respuestas viejas se ignoran
  const searchId = useRef(0);

  const fetchTariffs = useCallback(() => catalogService.getTariffs(), []);

  useEffect(() => {
    let isActive = true;

    fetchTariffs()
      .then((loadedTariffs) => {
        if (isActive) setTariffs(loadedTariffs);
      })
      .catch(() => {
        if (isActive) {
          setTariffsError('No se pudieron cargar las tarifas. Verifica tu sesión y la conexión con el servidor.');
        }
      })
      .finally(() => {
        if (isActive) setIsLoadingTariffs(false);
      });

    return () => {
      isActive = false;
    };
  }, [fetchTariffs]);

  const retryLoadTariffs = () => {
    setIsLoadingTariffs(true);
    setTariffsError(null);

    fetchTariffs()
      .then(setTariffs)
      .catch(() => {
        setTariffsError('No se pudieron cargar las tarifas. Verifica tu sesión y la conexión con el servidor.');
      })
      .finally(() => setIsLoadingTariffs(false));
  };

  const today = getToday();
  const availableTariffs = tariffs.filter(
    ({ active, validFrom, validUntil, saleStartsOn, saleEndsOn }) =>
      active && validFrom <= visitDate && (!validUntil || validUntil >= visitDate)
      && (!saleStartsOn || saleStartsOn <= today) && (!saleEndsOn || saleEndsOn >= today),
  );

  const updateQuantity = (tariffId: string, delta: number) => {
    const limit = availableTariffs.find(({ id }) => id === tariffId)?.maxPerSale;
    setQuantities((prev) => ({
      ...prev,
      [tariffId]: Math.min(limit ?? Infinity, Math.max(0, (prev[tariffId] ?? 0) + delta)),
    }));
  };

  const saleItems = availableTariffs
    .filter(({ id }) => (quantities[id] ?? 0) > 0)
    .map((tariff) => ({
      tariffId: tariff.id,
      visitorTypeId: tariff.visitorTypeId,
      visitorTypeName: tariff.visitorTypeName,
      activityId: tariff.activityId,
      activityName: tariff.ticketName || tariff.activityName,
      quantity: quantities[tariff.id],
      unitPrice: tariff.price,
    }));
  const total = saleItems.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
  const ticketCount = saleItems.reduce((sum, item) => sum + item.quantity, 0);
  const categorizedTariffs = TICKET_TYPES.map((ticketType) => ({
    ticketType,
    tariffs: availableTariffs.filter(
      ({ visitorTypeName }) => getTicketType(visitorTypeName)?.key === ticketType.key,
    ),
  }));
  const unclassifiedTariffs = availableTariffs.filter(
    ({ visitorTypeName }) => !getTicketType(visitorTypeName),
  );
  const userName = user?.sub ?? '';
  const userRole = user?.role === 'ADMIN' ? 'Administrador' : user?.role ?? '';
  const isVisitDateValid = visitDate !== '' && visitDate >= getToday();

  const continueToCheckout = () => {
    if (!isVisitDateValid) return;

    const draft: SaleDraft = { visitDate, items: saleItems };
    navigate('/taquilla/checkout', { state: draft });
  };

  const searchRegistration = async (event: FormEvent) => {
    event.preventDefault();
    if (!folio.trim()) return;

    const id = ++searchId.current;
    setIsSearching(true);
    setRegistration(null);
    setRegistrationError(null);
    try {
      const found = await salesHistoryService.getRegistration(folio.trim());
      if (id === searchId.current) setRegistration(found);
    } catch (error) {
      if (id === searchId.current) setRegistrationError(getRegistrationError(error));
    } finally {
      if (id === searchId.current) setIsSearching(false);
    }
  };

  // Al editar el folio se descarta el resultado anterior y cualquier búsqueda en curso
  const changeFolio = (value: string) => {
    searchId.current++;
    setFolio(value);
    setRegistration(null);
    setRegistrationError(null);
    setIsSearching(false);
  };

  // Solo se cobra si el resultado es del folio que está escrito
  const registrationMatches = registration?.folio === folio.trim().toUpperCase();

  // La inscripción se cobra sola, sin boletos, con la misma pantalla de cobro
  const chargeRegistration = () => {
    if (!registration || !registrationMatches) return;

    const draft: SaleDraft = {
      visitDate,
      items: [{
        tariffId: registration.folio,
        visitorTypeId: null,
        visitorTypeName: 'Inscripción',
        activityId: null,
        activityName: registration.eventTitle,
        quantity: 1,
        unitPrice: registration.amountCents,
      }],
      registration: { folio: registration.folio, name: registration.name, eventTitle: registration.eventTitle },
    };
    navigate('/taquilla/checkout', { state: draft });
  };

  //Regresa el usuario y el rol desde el backend, se remplaza por los mocks 
  return (
    <div className="layout-container">
      <Sidebar userName={userName} userRole={userRole} />

      <main className="main-content">
        <AdminPageHeader>
          <div>
            <h1 className="admin-page-title">Nueva venta</h1>
            <p className="admin-page-subtitle">Selecciona las tarifas vigentes, las cantidades y la fecha de visita.</p>
          </div>
        </AdminPageHeader>

        <div className="sale-grid">
          <section className="form-card">
            <div className="section-block">
              <h3>1. Fecha de visita</h3>
              <div className="input-group">
                <label htmlFor="visit-date">Fecha</label> 
                <input
                  id="visit-date"
                  type="date"
                  value={visitDate}
                  disabled
                  aria-disabled="true"
                />
              </div>
            </div>

            <div className="section-block">
              <h3>2. Tipos de boleto</h3>

              <div className="tickets-list">
                {isLoadingTariffs && <p className="sale-state" role="status">Cargando tarifas…</p>}
                {tariffsError && (
                  <div className="sale-error" role="alert">
                    <p>{tariffsError}</p>
                    <button type="button" onClick={retryLoadTariffs}>Reintentar</button>
                  </div>
                )}

                {categorizedTariffs.map(({ ticketType, tariffs: typeTariffs }) => {
                  const Icon = ticketType.icon;

                  return (
                    <article className="ticket-card ticket-category-card" key={ticketType.key}>
                      <div className="ticket-info">
                        <div className="ticket-icon" style={{ backgroundColor: ticketType.color }}>
                          <Icon size={20} color="#ffffff" />
                        </div>
                        <div className="ticket-text">
                          <h4>{ticketType.label}</h4>
                          <span className="ticket-detail">{ticketType.detail}</span>
                        </div>
                      </div>

                      {/* Se agregan las tarifas con información del backend y se quitaron los mocks para el cálculo de tickets en venta. */}

                      {typeTariffs.length > 0 ? (
                        <div className="ticket-category-options">
                          {typeTariffs.map((tariff) => (
                            <div className="ticket-option" key={tariff.id}>
                              <span className="ticket-detail">{tariff.ticketName || tariff.activityName}</span>
                              <div className="ticket-controls">
                                <span className="ticket-price" style={{ color: ticketType.color }}>
                                  {formatPrice(tariff.price)}
                                </span>
                                <div className="counter-box">
                                  <button
                                    type="button"
                                    className="counter-btn counter-btn-minus"
                                    aria-label={`Reducir ${ticketType.label}`}
                                    onClick={() => updateQuantity(tariff.id, -1)}
                                    disabled={!quantities[tariff.id]}
                                  >
                                    -
                                  </button>
                                  <span>{quantities[tariff.id] ?? 0}</span>
                                  <button
                                    type="button"
                                    className="counter-btn counter-btn-plus"
                                    aria-label={`Aumentar ${ticketType.label}`}
                                    onClick={() => updateQuantity(tariff.id, 1)}
                                    disabled={tariff.maxPerSale != null && (quantities[tariff.id] ?? 0) >= tariff.maxPerSale}
                                  >
                                    +
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="ticket-unavailable">
                          {isLoadingTariffs
                            ? 'Consultando tarifa…'
                            : tariffsError
                              ? 'No se pudo consultar la tarifa.'
                              : 'Tarifa no configurada para esta fecha.'}
                        </p>
                      )}
                    </article>
                  );
                })}

                {unclassifiedTariffs.map((tariff) => (
                  <div key={tariff.id} className="ticket-card">
                    <div className="ticket-info">
                      <div className="ticket-icon" style={{ backgroundColor: 'var(--color-primary)' }}>
                        <Ticket size={20} color="#ffffff" />
                      </div>
                      <div className="ticket-text">
                        <h4>{tariff.visitorTypeName}</h4>
                        <span className="ticket-detail">{tariff.ticketName || tariff.activityName}</span>
                      </div>
                    </div>

                    <div className="ticket-controls">
                      <span className="ticket-price">{formatPrice(tariff.price)}</span>
                      <div className="counter-box">
                        <button
                          type="button"
                          className="counter-btn counter-btn-minus"
                          aria-label={`Reducir ${tariff.visitorTypeName}`}
                          onClick={() => updateQuantity(tariff.id, -1)}
                          disabled={!quantities[tariff.id]}
                        >
                          -
                        </button>
                        <span>{quantities[tariff.id] ?? 0}</span>
                        <button
                          type="button"
                          className="counter-btn counter-btn-plus"
                          aria-label={`Aumentar ${tariff.ticketName || tariff.visitorTypeName}`}
                          onClick={() => updateQuantity(tariff.id, 1)}
                          disabled={tariff.maxPerSale != null && (quantities[tariff.id] ?? 0) >= tariff.maxPerSale}
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="section-block">
              <h3>3. Inscripción a evento</h3>

              <form className="registration-search" onSubmit={searchRegistration}>
                <div className="input-group">
                  <label htmlFor="registration-folio">Folio de inscripción</label>
                  <input
                    id="registration-folio"
                    type="text"
                    placeholder="EV-20261211-0001"
                    value={folio}
                    onChange={(event) => changeFolio(event.target.value)}
                  />
                </div>
                <button type="submit" className="registration-search__btn" disabled={isSearching || !folio.trim()}>
                  {isSearching ? 'Buscando…' : 'Buscar'}
                </button>
              </form>

              {registrationError && <p className="sale-error registration-result" role="alert">{registrationError}</p>}

              {registration && registrationMatches && (
                <div className="ticket-card registration-result">
                  <div className="ticket-text">
                    <h4>{registration.eventTitle}</h4>
                    <span className="ticket-detail">{registration.folio} · {registration.name}</span>
                  </div>

                  {registration.saleFolio ? (
                    <span className="ticket-detail">Pagada · {registration.saleFolio}</span>
                  ) : registration.amountCents === 0 ? (
                    <span className="ticket-detail">Evento gratuito, no hay nada que cobrar</span>
                  ) : (
                    <div className="ticket-controls">
                      <span className="ticket-price">{formatPrice(registration.amountCents)}</span>
                      <button type="button" className="registration-search__btn" onClick={chargeRegistration}>
                        Cobrar
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>

          <aside className="summary-card">
            <h3>Resumen</h3>

            {/* En el resumen de venta se agrega el precio real de los boletos traído desde el backend. */}
            <div className="summary-items">
              {saleItems.length > 0 ? saleItems.map((item) => (
                <div className="summary-row" key={item.tariffId}>
                  <span>{item.quantity} × {item.visitorTypeName} · {item.activityName}</span>
                  <strong>{formatPrice(item.quantity * item.unitPrice)}</strong>
                </div>
              )) : <p className="sale-state">Selecciona tarifas para ver el resumen.</p>}
            </div>

            <hr className="summary-divider" />

            <div className="summary-row subtotal">
              <span>Boletos</span>
              <strong>{ticketCount}</strong>
            </div>

            <div className="summary-row total">
              <span>Total</span>
              <span className="total-amount">{formatPrice(total)}</span>
            </div>

            <div className="visit-badge">
              <small>Fecha de visita</small>
              <strong>{visitDate ? new Date(`${visitDate}T00:00:00`).toLocaleDateString('es-MX', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              }) : 'Selecciona una fecha'}</strong>
            </div>

            <button
              type="button"
              className="btn-primary"
              onClick={continueToCheckout}
              disabled={isLoadingTariffs || !!tariffsError || !isVisitDateValid || ticketCount === 0}
            >
              Continuar al cobro
            </button>
          </aside>
        </div>
      </main>
    </div>
  );
};

export default NewSale;
