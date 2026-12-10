import api from './api';

export interface PublicTicket {
  folio: string;
  visitors: number;
  visitDate: string;
  status: 'COMPLETED' | 'CANCELLED';
}

export interface GuideCapacity {
  date: string;
  current: number;
  capacity: number;
  entries: number;
  exits: number;
}

export interface GuideAccessResult {
  folio: string;
  action: 'ENTRY' | 'EXIT';
  visitors: number;
  capacity: GuideCapacity;
}

export interface GuideTicketState {
  action: 'ENTRY' | 'EXIT' | 'DONE';
  visitors: number;
}

export const publicTicketService = {
  getByFolio: async (folio: string): Promise<PublicTicket> => {
    const { data } = await api.get<PublicTicket>(
      `/public/tickets/${encodeURIComponent(folio)}`,
    );
    return data;
  },
  getGuideCapacity: async (): Promise<GuideCapacity> => {
    const { data } = await api.get<GuideCapacity>('/public/tickets/guide-capacity');
    return data;
  },
  registerGuideScan: async (folio: string, visitors: number): Promise<GuideAccessResult> => {
    const { data } = await api.post<GuideAccessResult>('/public/tickets/guide-access', { folio, visitors });
    return data;
  },
  getGuideTicketState: async (folio: string): Promise<GuideTicketState> => {
    const { data } = await api.get<GuideTicketState>(`/public/tickets/guide-access/${encodeURIComponent(folio)}`);
    return data;
  },
  updateGuideCapacity: async (capacity: number): Promise<GuideCapacity> => {
    const { data } = await api.put<GuideCapacity>('/admin/guide-capacity', { capacity });
    return data;
  },
};
