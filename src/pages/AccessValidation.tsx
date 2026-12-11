import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { isAxiosError } from "axios";
import { Html5Qrcode, Html5QrcodeSupportedFormats } from "html5-qrcode";
import { Camera, CheckCircle2, CircleAlert, Loader2, QrCode, Ticket, XCircle, Minus, Plus } from "lucide-react";
import { Navigate, useLocation, useNavigate, useNavigationType } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { publicTicketService, type GuideCapacity, type GuideTicketState, type PublicTicket } from "../services/public-ticket.service";
import "./AccessValidation.css";
import AdminPageHeader from "@/components/admin/AdminPageHeader";

const READER_ID = "validate-access-reader";
type Phase = "idle" | "starting" | "scanning" | "loading" | "ready" | "error" | "invalid-qr";
type TicketState = "valid" | "cancelled" | "expired" | "upcoming";

const STATUS_LABEL: Record<TicketState, string> = {
  valid: "ACCESO VÁLIDO",
  cancelled: "BOLETO CANCELADO",
  expired: "BOLETO VENCIDO",
  upcoming: "VISITA PRÓXIMA",
};
const STATUS_TEXT: Record<TicketState, string> = {
  valid: "El boleto está vigente para la fecha de hoy.",
  cancelled: "La venta de este boleto fue cancelada.",
  expired: "La fecha de visita de este boleto ya pasó.",
  upcoming: "Este boleto es válido a partir de la fecha indicada.",
};

function getToday() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function getTicketState(ticket: PublicTicket): TicketState {
  if (ticket.status !== "COMPLETED") return "cancelled";
  if (ticket.visitDate < getToday()) return "expired";
  if (ticket.visitDate > getToday()) return "upcoming";
  return "valid";
}

function formatVisitDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "long", year: "numeric" })
    .format(new Date(year, month - 1, day));
}

function cameraErrorMessage(err: unknown): string {
  if (!window.isSecureContext) return "La cámara solo funciona con HTTPS. Abre el sistema desde una dirección segura.";
  const name = err instanceof Error ? err.name : "";
  if (name === "NotAllowedError" || String(err).includes("Permission"))
    return "No hay permiso para usar la cámara. Actívalo en los ajustes del navegador o escribe el código manualmente.";
  if (name === "NotFoundError") return "No encontramos una cámara en este dispositivo. Escribe el código manualmente.";
  return "No se pudo abrir la cámara. Cierra otras apps que la usen o escribe el código manualmente.";
}

export default function AccessValidation() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const { user } = useAuth();
  const isGuideRoute = location.pathname.startsWith("/guide/");
  const fromGuideShift = location.state?.fromGuideShift === true;
  const canRegisterAccess = isGuideRoute && navigationType === "PUSH" && fromGuideShift;

  if (isGuideRoute && (user?.role === "GUIDE" || fromGuideShift) && !canRegisterAccess) {
    return <Navigate to="/guide/guideshift" replace />;
  }

  return <AccessReader key={location.key} isGuideRoute={isGuideRoute} canRegisterAccess={canRegisterAccess} />;
}

function AccessReader({ isGuideRoute, canRegisterAccess }: { isGuideRoute: boolean; canRegisterAccess: boolean }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [phase, setPhase] = useState<Phase>("idle");
  const [manual, setManual] = useState("");
  const [ticket, setTicket] = useState<PublicTicket | null>(null);
  const [visitorCount, setVisitorCount] = useState(0);
  const [capacity, setCapacity] = useState<GuideCapacity | null>(null);
  const [guideTicketState, setGuideTicketState] = useState<GuideTicketState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const startingRef = useRef(false);
  const handledRef = useRef(false);
  const mountedRef = useRef(true);
  const lookupIdRef = useRef(0);
  const registeringRef = useRef(false);
  const [isRegistering, setIsRegistering] = useState(false);

  const stopScanner = useCallback(async () => {
    const scanner = scannerRef.current;
    scannerRef.current = null;
    if (!scanner) return;
    try {
      if (scanner.isScanning) await scanner.stop();
      scanner.clear();
    } catch {
      // La cámara ya estaba detenida.
    }
  }, []);

  const lookup = useCallback(async (raw: string, fromScan = false) => {
    const folio = raw.trim().toUpperCase();
    if (!mountedRef.current || registeringRef.current || (!folio && !fromScan)) return;
    const lookupId = ++lookupIdRef.current;
    setError(null);
    setTicket(null);
    setCapacity(null);
    setGuideTicketState(null);
    if (fromScan && !/^[A-Z0-9-]+$/.test(folio)) {
      setPhase("invalid-qr");
      return;
    }
    setManual(folio);
    setPhase("loading");
    let found: PublicTicket | undefined;
    try {
      found = await publicTicketService.getByFolio(folio);
      if (!mountedRef.current || lookupId !== lookupIdRef.current) return;
      setTicket(found);
      setVisitorCount(found.visitors);
      if (canRegisterAccess && getTicketState(found) === "valid") {
        const [currentCapacity, currentState] = await Promise.all([
          publicTicketService.getGuideCapacity(), publicTicketService.getGuideTicketState(found.folio),
        ]);
        if (mountedRef.current && lookupId === lookupIdRef.current) {
          setCapacity(currentCapacity);
          setGuideTicketState(currentState);
          if (currentState.action !== "ENTRY") setVisitorCount(currentState.visitors);
        }
      }
      if (lookupId !== lookupIdRef.current) return;
      setPhase("ready");
    } catch (err) {
      if (!mountedRef.current || lookupId !== lookupIdRef.current) return;
      if (fromScan && !found && isAxiosError(err) && err.response?.status === 404) {
        setPhase("invalid-qr");
        return;
      }
      setError(err instanceof Error ? err.message : "No se pudo validar el boleto.");
      setPhase("error");
    }
  }, [canRegisterAccess]);

  const startScanner = useCallback(async () => {
    if (registeringRef.current || startingRef.current || scannerRef.current) return;
    startingRef.current = true;
    handledRef.current = false;
    setError(null);
    setTicket(null);
    setPhase("starting");
    try {
      const scanner = new Html5Qrcode(READER_ID, {
        verbose: false,
        formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
      });
      scannerRef.current = scanner;
      await scanner.start(
        { facingMode: "environment" },
        { fps: 10, aspectRatio: 1 },
        (decoded) => {
          if (handledRef.current) return;
          handledRef.current = true;
          void stopScanner().then(() => lookup(decoded, true));
        },
        () => {},
      );
      if (!mountedRef.current || scannerRef.current !== scanner) {
        if (scanner.isScanning) await scanner.stop();
        return;
      }
      setPhase("scanning");
    } catch (err) {
      scannerRef.current = null;
      if (mountedRef.current) {
        setError(cameraErrorMessage(err));
        setPhase("error");
      }
    } finally {
      startingRef.current = false;
    }
  }, [lookup, stopScanner]);

  useEffect(() => {
    mountedRef.current = true;
    const autoScan = new URLSearchParams(location.search).get("scan") === "1";
    const timer = window.setTimeout(() => autoScan && void startScanner(), 0);
    return () => {
      mountedRef.current = false;
      window.clearTimeout(timer);
      void stopScanner();
    };
  }, [location.search, startScanner, stopScanner]);

  const handleManual = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await stopScanner();
    void lookup(manual);
  };

  const registerAccess = async () => {
    if (registeringRef.current || !canRegisterAccess || !ticket || !guideTicketState || guideTicketState.action === "DONE" || phase !== "ready") return;
    registeringRef.current = true;
    setIsRegistering(true);
    setPhase("loading");
    setError(null);
    try {
      const result = await publicTicketService.registerGuideScan(ticket.folio, visitorCount);
      if (!mountedRef.current) return;
      window.localStorage.setItem("guide-next-action", result.action === "ENTRY" ? "EXIT" : "ENTRY");
      navigate("/guide/guideshift", { replace: true, state: { guideAccessResult: result } });
    } catch (err) {
      if (!mountedRef.current) return;
      setError(err instanceof Error ? err.message : "No se pudo registrar el acceso.");
      setPhase("ready");
    } finally {
      registeringRef.current = false;
      if (mountedRef.current) setIsRegistering(false);
    }
  };

  const cameraActive = phase === "scanning" || phase === "starting";
  const isLoading = phase === "loading";
  const ticketState = ticket ? getTicketState(ticket) : null;
  const isExit = guideTicketState?.action === "EXIT";
  const projectedCapacity = capacity ? Math.max(0, capacity.current + (isExit ? -visitorCount : visitorCount)) : null;
  const maximum = capacity?.capacity ?? null;
  const canAdmit = maximum !== null && projectedCapacity !== null && projectedCapacity <= maximum;


  return (
    <div className={`va${isGuideRoute ? " va--app" : ""}`}>
      <AdminPageHeader>
        <div>
          <h1 className="admin-page-title">Validación de acceso</h1>
          <p className="admin-page-subtitle">{canRegisterAccess ? "Escanea el QR o escribe el folio para registrar una entrada o salida." : "Escanea el QR y consulta la información del boleto."}</p>
        </div>
      </AdminPageHeader>

      <div className="va__content">
        <section className="va__card" aria-labelledby="va-scan-title">
          <h2 id="va-scan-title">Escanear código QR</h2>
          <p className="va__hint">Coloca el código dentro del recuadro.</p>

          <div className="va__viewport">
            <i className="va__corner va__corner--tl" /><i className="va__corner va__corner--tr" />
            <i className="va__corner va__corner--bl" /><i className="va__corner va__corner--br" />
            <div className="va__frame">
              <div id={READER_ID} className="va__reader" />
              {!cameraActive && (
                <div className="va__idle">
                  {isLoading ? <Loader2 size={34} className="va__spin" /> : <QrCode size={46} strokeWidth={1.5} />}
                  {!isLoading && (
                    <button type="button" className="va__camera-btn" onClick={() => void startScanner()}>
                      <Camera size={16} />{ticket || phase === "error" || phase === "invalid-qr" ? "Escanear otro" : "Abrir cámara"}
                    </button>
                  )}
                </div>
              )}
              {phase === "starting" && <div className="va__idle va__idle--overlay"><Loader2 size={34} className="va__spin" /></div>}
            </div>
          </div>

          <p className={`va__scan-status${ticket ? " va__scan-status--ok" : ""}`} role="status">
            {ticket ? "QR detectado" : phase === "scanning" ? "Apunta al código QR del boleto" : phase === "starting" ? "Abriendo cámara…" : "Cámara apagada"}
          </p>
          {cameraActive && <button type="button" className="va__link-btn" onClick={() => { void stopScanner().then(() => setPhase("idle")); }}>Cerrar cámara</button>}

          <form className="va__manual" onSubmit={handleManual}>
            <label htmlFor="va-manual">Código manual</label>
            <input
              id="va-manual"
              value={manual}
              onChange={(event) => {
                setManual(event.target.value);
                if (isRegistering) return;
                lookupIdRef.current += 1;
                setTicket(null);
                setGuideTicketState(null);
                setCapacity(null);
                setError(null);
                setPhase("idle");
              }}
              placeholder="V-20260813-0042" autoCapitalize="characters" autoComplete="off" autoCorrect="off" spellCheck={false}
              disabled={isRegistering}
            />
            <button type="submit" className="va__validate-btn" disabled={!manual.trim() || isLoading || isRegistering}>Validar código</button>
          </form>

          {phase === "error" && error && (
            <div className="va__alert va__alert--danger" role="alert"><XCircle size={20} /><div><strong>No se pudo validar</strong><p>{error}</p></div></div>
          )}
          {phase === "invalid-qr" && (
            <div className="va__alert va__alert--danger" role="alert"><XCircle size={20} /><strong>Código QR no válido, ya que es un código QR externo.</strong></div>
          )}
          {ticket && ticketState && (
            <div className={`va__alert va__alert--${ticketState === "valid" ? "success" : "danger"}`} role="status">
              {ticketState === "valid" ? <CheckCircle2 size={20} /> : <CircleAlert size={20} />}
              <div><strong>{STATUS_LABEL[ticketState]}</strong><p>{STATUS_TEXT[ticketState]}</p></div>
            </div>
          )}
          {canRegisterAccess && <button type="button" className="va__link-btn" onClick={() => navigate("/guide/guideshift", { replace: true })}>Volver a inicio de guías</button>}
        </section>

        <section className="va__card" aria-labelledby="va-data-title">
          {!ticket || !ticketState ? (
            <div className="va__empty">
              <Ticket size={40} strokeWidth={1.5} />
              <h2 id="va-data-title">Datos de la visita</h2>
              <p>Escanea un boleto o escribe su folio para consultar la fecha y los visitantes autorizados.</p>
            </div>
          ) : (
            <>
              <div className="va__data-head">
                <h2 id="va-data-title">Datos de la visita</h2>
                <span className={`va__badge va__badge--${ticketState}`}>{STATUS_LABEL[ticketState]}</span>
              </div>
              <p className="va__ticket-name">Boleto de entrada</p>
              <p className="va__folio">Folio {ticket.folio}</p>
              <dl className="va__facts">
                <div><dt>Fecha de visita</dt><dd>{formatVisitDate(ticket.visitDate)}</dd></div>
                <div><dt>Visitantes autorizados</dt><dd className="va__big">{ticket.visitors}</dd></div>
              </dl>
              {canRegisterAccess && ticketState === "valid" && guideTicketState && guideTicketState.action !== "DONE" && <>
                <h3>{isExit ? "Visitantes que salen" : "Visitantes que ingresan"}</h3>
                {isExit ? <p>{visitorCount} visitantes registrados al ingresar.</p> : <>
                  <p className="va__hint">Ajusta la cantidad observada en el acceso.</p>
                  <div className="va__stepper">
                    <button type="button" aria-label="Restar visitante" disabled={visitorCount <= 1 || isLoading} onClick={() => setVisitorCount(value => Math.max(1, value - 1))}><Minus size={18} /></button>
                    <output>{visitorCount}</output>
                    <button type="button" className="va__stepper-plus" aria-label="Sumar visitante" disabled={visitorCount >= ticket.visitors || isLoading} onClick={() => setVisitorCount(value => Math.min(ticket.visitors, value + 1))}><Plus size={18} /></button>
                    <span className="va__stepper-note">de {ticket.visitors} autorizados{visitorCount >= ticket.visitors && <em>No puede superar el boleto.</em>}</span>
                  </div>
                </>}
                {capacity && projectedCapacity !== null && <div className="va__capacity"><small>Aforo proyectado</small><div className="va__capacity-math"><span>{capacity.current}</span><b>{isExit ? "−" : "+"} {visitorCount}</b><i>=</i><strong>{projectedCapacity} / {maximum ?? "—"}</strong></div><p>{maximum === null ? "El aforo máximo del museo está pendiente de configurar." : `${Math.max(0, maximum - projectedCapacity)} lugares disponibles.`}</p></div>}
                <button type="button" className="va__register-btn" onClick={() => void registerAccess()} disabled={isRegistering || phase !== "ready" || (!isExit && !canAdmit)}>{isRegistering ? "Registrando…" : isExit ? `Registrar salida de ${visitorCount} visitantes` : `Registrar ingreso de ${visitorCount} visitantes`}</button>
                {phase === "ready" && error && <div className="va__alert va__alert--danger" role="alert"><CircleAlert size={20} /><div><strong>No se pudo registrar el acceso</strong><p>{error}</p></div></div>}
                <p className="va__footnote">Esta acción actualizará el aforo del museo.</p>
              </>}
              {canRegisterAccess && guideTicketState?.action === "DONE" && <div className="va__alert va__alert--danger" role="alert"><CircleAlert size={20} /><div><strong>Boleto ya utilizado</strong><p>Este folio ya registró entrada y salida; no puede escanearse otra vez.</p></div></div>}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
