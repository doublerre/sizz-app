import { QRCodeSVG } from 'qrcode.react';
import type { RegistrationCharge } from '../types/boxOffice';
import './Ticket.css';

export interface TicketReceipt {
  date: string;
  ticketTypes: { name: string; quantity: number }[];
  quantity: number;
  change: number;
  folio: string;
  total: number;
  cashAmount: number;
  cardAmount: number;
  visitDate: string;
  visitTime: string;
  email?: string;
  registration?: RegistrationCharge;
}

interface TicketProps {
  receipt: TicketReceipt;
  formatPrice: (amount: number) => string;
}

export function Ticket({ receipt, formatPrice }: TicketProps) {
  return (
    <section className="thermal-ticket" aria-label="Boleto de entrada">
      <img className="thermal-ticket__logo" src="/src/assets/logo_zigzag_main.png" alt="Zigzag" />
      <p className="thermal-ticket__subtitle">Centro Interactivo de Ciencia y Tecnología</p>
      <strong>ZACATECAS</strong>
      <div className="thermal-ticket__separator" />
      <h1>{receipt.registration ? 'PAGO DE EVENTO' : 'ENTRADA GENERAL'}</h1>

      {/* El pago de un evento no da acceso al museo: no lleva visitantes ni QR */}
      {receipt.registration ? (
        <div className="thermal-ticket__data">
          <span>EVENTO</span><strong>{receipt.registration.eventTitle}</strong>
          <span>INSCRIPCIÓN</span><strong>{receipt.registration.folio}</strong>
          <span>NOMBRE</span><strong>{receipt.registration.name}</strong>
        </div>
      ) : (
        <div className="thermal-ticket__data">
          <span>FECHA DE VISITA</span><strong>{receipt.visitDate}</strong>
          <span>ACCESO AUTORIZADO</span><strong>{receipt.quantity} visitantes</strong>
          <span>HORARIO</span><strong>{receipt.visitTime}</strong>
        </div>
      )}

      <div className="thermal-ticket__separator thermal-ticket__separator--light" />

      <div className="thermal-ticket__data">
        <span>FOLIO</span><strong>{receipt.folio}</strong>
        <span>TOTAL PAGADO</span><strong>{formatPrice(receipt.total)}</strong>
      </div>

      {!receipt.registration && (
        <>
          <div className="thermal-ticket__separator thermal-ticket__separator--light" />
          {/* Marcador visual temporal; posteriormente se reemplazará por un QR funcional. */}
          <div className="thermal-ticket__qr-placeholder" aria-label="Código QR del boleto">
            <QRCodeSVG value={receipt.folio} size={170} level="M" includeMargin />
          </div>
          <strong>PRESENTA ESTE CÓDIGO AL INGRESAR</strong>
          <p className="thermal-ticket__note">Escanea para validar este boleto.</p>

          <div className="thermal-ticket__separator thermal-ticket__separator--light" />
          <div className="thermal-ticket__terms">
            <strong>Incluye todas las experiencias generales.</strong>
            <p>Válido únicamente en la fecha indicada.</p>
            <p>Conserva este boleto durante tu visita.</p>
          </div>
        </>
      )}
      <div className="thermal-ticket__separator" />
      <strong>www.zigzag.gob.mx</strong>
      <p>Gracias por tu visita</p>
    </section>
  );
}

export default Ticket;
