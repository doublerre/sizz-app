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
  { key: 'niño', label: 'Niño', detail: 'Entrada general', color: 'var(--color-success)', icon: Users },
  { key: 'niña', label: 'Niña', detail: 'Entrada general', color: 'var(--color-success)', icon: Users },
  { key: 'adolescente', label: 'Adolescente', detail: 'Entrada general', color: 'var(--color-primary)', icon: User },
  { key: 'adulto', label: 'Adulto', detail: 'Entrada general', color: 'var(--color-primary)', icon: User },
  { key: 'adultos mayores', label: 'Adultos mayores', detail: 'Entrada general', color: 'var(--color-warning)', icon: Accessibility },
];

export function getTicketType(visitorTypeName: string) {
  const name = visitorTypeName.trim().toLocaleLowerCase('es-MX');
  return TICKET_TYPES.find(({ key }) => key === name || (key === 'adultos mayores' && name === 'adulto mayor'));
}

export const TICKET_KEYS = TICKET_TYPES.map(({ key }) => key);
