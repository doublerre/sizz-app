const MONEY_INPUT = /^\d*(?:[.,]\d{0,2})?$/;
const COMPLETE_MONEY = /^(?:\d+(?:[.,]\d{1,2})?|[.,]\d{1,2})$/;

export function isMoneyInput(value: string): boolean {
  return MONEY_INPUT.test(value);
}

export function toCents(value: string): number | null {
  const normalized = value.trim().replace(',', '.');
  if (!COMPLETE_MONEY.test(normalized)) return null;

  const [pesosPart = '0', centsPart = ''] = normalized.split('.');
  const pesos = Number(pesosPart || '0');
  const cents = Number((centsPart + '00').slice(0, 2));
  const result = pesos * 100 + cents;

  return Number.isSafeInteger(result) && result >= 0 ? result : null;
}

export function formatMoney(cents: number): string {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

export function centsToInput(cents: number): string {
  return (cents / 100).toFixed(2);
}
