export interface SaleDraftItem {
  tariffId: string;
  visitorTypeId: string | null;
  visitorTypeName: string;
  activityId: string | null;
  activityName: string;
  quantity: number;
  unitPrice: number;
}

// Inscripción a evento que se cobra con su folio EV-
export interface RegistrationCharge {
  folio: string;
  name: string;
  eventTitle: string;
}

export interface SaleDraft {
  visitDate: string;
  items: SaleDraftItem[];
  registration?: RegistrationCharge;
}
