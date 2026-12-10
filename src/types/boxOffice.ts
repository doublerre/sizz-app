export interface SaleDraftItem {
  tariffId: string;
  visitorTypeId: string | null;
  visitorTypeName: string;
  activityId: string | null;
  activityName: string;
  quantity: number;
  unitPrice: number;
}

export interface SaleDraft {
  visitDate: string;
  items: SaleDraftItem[];
}
