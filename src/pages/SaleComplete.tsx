import { Check, Download, Mail } from 'lucide-react'; 
import { useLocation, useNavigate } from 'react-router-dom';
import { Sidebar } from '../components/SideBarBox';
import Ticket, { type TicketReceipt } from '../components/Ticket';
import { useAuth } from '../context/AuthContext';
import './SaleComplete.css';
import { formatMoney } from '../utils/money';
import AdminPageHeader from '@/components/admin/AdminPageHeader';

interface SaleCompleteProps {
  folio?: string;
  ticketCount?: string;
  ticketType?: string;
  totalPaid?: string;
  visitDate?: string;
  status?: string;
  email?: string;
  onPrint?: () => void;
  onSendEmail?: () => void;
  onDownloadPdf?: () => void;
  onNewSale?: () => void;
}

type PrintableReceipt = TicketReceipt;

interface SaleCompleteLocationState extends Partial<SaleCompleteProps> {
  receipt?: PrintableReceipt;
}

function formatPrice(price: number) {
  return formatMoney(price);
}

export const SaleComplete = ({
  folio = '_',
  ticketCount = '_',
  ticketType = '_',
  totalPaid = '_',
  visitDate = '_',
  status = '_',
  onPrint,
  onSendEmail,
  onDownloadPdf,
  onNewSale,
}: SaleCompleteProps) => {

  //Componentes de navegación y ubicación para obtener los datos de la venta completada
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const sale = location.state as SaleCompleteLocationState | null;
  const recipientEmail = sale?.email?.trim();
  const receipt = sale?.receipt;
  const displayFolio = sale?.folio ?? folio;
  const displayTicketCount = sale?.ticketCount ?? ticketCount;
  const displayTicketType = sale?.ticketType ?? ticketType;
  // El backend y el recibo manejan centavos enteros; esta pantalla los muestra en pesos.
  const displayTotalPaid = sale?.receipt
    ? formatPrice(sale.receipt.total)
    : sale?.totalPaid ?? totalPaid;
  const displayVisitDate = sale?.visitDate ?? visitDate;
  const displayStatus = sale?.status ?? status;
  const userName = user?.sub ?? '';
  const userRole = user?.role === 'ADMIN' ? 'Administrador' : user?.role ?? '';
  const handlePrint = onPrint ?? (receipt ? () => window.print() : undefined);
  const handleDownloadPdf = onDownloadPdf ?? handlePrint;

  return (
    <div className="layout-container">
      <Sidebar userName={userName} userRole={userRole} />

      <main className="main-content">
        <AdminPageHeader>
          <div>
            <h1 className="admin-page-title">Venta completada</h1>
            <p className="admin-page-subtitle">Los boletos se generaron correctamente.</p>
          </div>
        </AdminPageHeader>

        <div className="complete-wrapper">
          <section className="complete-card">
            <div className="success-icon">
              <Check size={28} />
            </div>

            <h2 className="complete-title">¡Venta realizada!</h2>
            <span className="complete-folio">Folio de venta {displayFolio}</span>

            <div className="sale-info-box">
              <div className="sale-info-text">
                <span className="sale-info-count">{displayTicketCount} boletos emitidos</span>
                <strong className="sale-info-amount">{displayTotalPaid}</strong>
                <span className="sale-info-detail">{displayTicketType} · Visita {displayVisitDate}</span>
              </div>
              <span className="status-badge">{displayStatus}</span>
            </div>

            <div className={`complete-actions ${recipientEmail ? 'with-email' : 'without-email'}`}>
              <button type="button" className="btn-primary" onClick={handlePrint}>
                Imprimir boletos
              </button>

              {recipientEmail && (
                <button
                  type="button"
                  className="btn-link"
                  onClick={onSendEmail}
                  title={`Enviar boletos a ${recipientEmail}`}
                >
                  <Mail size={16} />
                  Enviar boletos por correo
                </button>
              )}
              <button type="button" className="btn-link" onClick={handleDownloadPdf}>
                <Download size={16} />
                Descargar PDF
              </button>
            </div>

            <p className="note-box">
              Los boletos incluyen todas las experiencias disponibles durante la visita.
            </p>

            <button
              type="button"
              className="btn-newsale"
              onClick={() => {
                onNewSale?.();
                navigate('/taquilla/newSale');
              }}
            >
              Iniciar otra venta
            </button>
          </section>
        </div>
        {receipt && <Ticket receipt={receipt} formatPrice={formatPrice} />}
      </main>
    </div>
  );
};

export default SaleComplete;
