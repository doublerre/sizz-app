import type { LucideIcon } from 'lucide-react';
import { Accessibility, User, Users } from 'lucide-react';

export interface TicketType {
  key: string;
  label: string;
  detail: string;
  color: string;
  icon: LucideIcon;
}

export const TICKET_TYPES: TicketType[] = [
  { key: 'nino', label: 'Niño', detail: 'Entrada general', color: 'var(--color-success)', icon: Users },
  { key: 'nina', label: 'Niña', detail: 'Entrada general', color: 'var(--color-success)', icon: Users },
  { key: 'adolescente', label: 'Adolescente', detail: 'Entrada general', color: 'var(--color-primary)', icon: User },
  { key: 'adulto', label: 'Adulto', detail: 'Entrada general', color: 'var(--color-primary)', icon: User },
  { key: 'adulto-mayor', label: 'Adulto mayor', detail: 'Entrada general', color: 'var(--color-warning)', icon: Accessibility },
];

export function getTicketType(visitorTypeName: string) {
  const name = visitorTypeName.trim().toLocaleLowerCase('es-MX')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (name === 'nino') return TICKET_TYPES[0];
  if (name === 'nina') return TICKET_TYPES[1];
  if (name === 'adolescente') return TICKET_TYPES[2];
  if (name === 'adulto') return TICKET_TYPES[3];
  if (['adulto mayor', 'adultos mayores', 'adulto mayor de 60'].includes(name)) return TICKET_TYPES[4];
  return undefined;
}

export const TICKET_KEYS = TICKET_TYPES.map(({ key }) => key);
