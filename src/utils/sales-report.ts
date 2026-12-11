import { getLocalDateKey, type SaleHistoryRecord } from "../services/sales-history.service";

import { centsToInput } from "./money";

import { formatMoney } from "./money";


export function exportSalesReport(records: SaleHistoryRecord[], reportName: "ventas" | "ingresos") {
    const rows = [
        ["Folio", "Fecha", "Hora", "Método de pago", "Efectivo", "Tarjeta", "Total", "Estado"],
        ...records.map(record => [
            record.folio,
            record.date,
            record.time,
            record.payment,
            centsToInput(record.cashAmount),
            centsToInput(record.cardAmount),
            centsToInput(record.total),
            formatMoney(record.cashAmount),
            formatMoney(record.cardAmount),
            formatMoney(record.total),
            record.status,
        ]),
    ];
    const csv = rows.map(row => row.map(value => `"${value.replaceAll('"', '""')}"`).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${reportName}-${getLocalDateKey()}.csv`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
}
