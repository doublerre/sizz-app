import type { ReservationAnswers } from "../../../services/reservation-forms.service.ts";

export function describeAnswers(answers: ReservationAnswers, labels: ReadonlyMap<string, string>) {
    return Object.entries(answers).map(([id, answer], index) => {
        const value = Array.isArray(answer) ? answer.join(", ") : typeof answer === "boolean" ? (answer ? "Sí" : "No") : String(answer);
        return `${labels.get(id) ?? `Pregunta ${index + 1}`}: ${value}`;
    }).join("\n");
}

export function escapeCsvCell(cell: string) {
    const text = /^[\s\uFEFF]*[=+@-]|^[\t\r\n]/u.test(cell) ? `'${cell}` : cell;
    return `"${text.replaceAll('"', '""')}"`;
}
