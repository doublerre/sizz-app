import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createDefaultReservationForm,
  validateReservationFormAnswers,
} from "../src/services/reservation-forms.service.ts";

test("new form drafts receive independent sections and field identifiers", () => {
  const first = createDefaultReservationForm();
  const second = createDefaultReservationForm();
  assert.equal(first.active, true);
  assert.equal(first.activityId, null);
  first.sections[0].name = "Actualizada";
  assert.notEqual(first.sections[0].name, second.sections[0].name);
  assert.notEqual(first.sections[0].fields, second.sections[0].fields);
});

test("dynamic answers validate required values, options, booleans, and numbers", () => {
  const form = {
    ...createDefaultReservationForm(),
    sections: [{
      id: "section",
      name: "Sección",
      fields: [
        { id: "yes-no", label: "Sí o no", type: "YES_NO", required: true, options: [] },
        { id: "consent", label: "Consentimiento", type: "CHECKBOX", required: true, options: [] },
        { id: "level", label: "Nivel", type: "SINGLE_SELECT", required: true, options: ["Primaria", "Secundaria"] },
        { id: "count", label: "Cantidad", type: "NUMBER", required: false, options: [] },
        { id: "email", label: "Correo", type: "EMAIL", required: false, options: [] },
      ],
    }],
  };
  assert.deepEqual(validateReservationFormAnswers(form, {
    "yes-no": false,
    consent: true,
    level: "Primaria",
    count: 0,
    email: "persona@example.com",
  }), {});

  const errors = validateReservationFormAnswers(form, {
    "yes-no": "quizá",
    consent: false,
    level: "Preparatoria",
    count: Number.NaN,
    email: "correo-inválido",
  });
  assert.deepEqual(Object.keys(errors).sort(), ["consent", "count", "email", "level", "yes-no"]);
});

test("dynamic responses enforce configured lengths, numeric bounds, and reject unknown field ids", () => {
  const form = createDefaultReservationForm();
  form.sections = [{
    id: "section",
    name: "Sección",
    fields: [
      { id: "text", label: "Texto", type: "SHORT_TEXT", required: false, options: [], minLength: 2, maxLength: 4 },
      { id: "number", label: "Número", type: "NUMBER", required: false, options: [], minValue: 1, maxValue: 10 },
    ],
  }];
  assert.deepEqual(validateReservationFormAnswers(form, { text: "abc", number: 5 }), {});
  assert.deepEqual(validateReservationFormAnswers(form, { text: "x", number: 11, unknown: "value" }), {
    text: "La respuesta está fuera de la longitud permitida.",
    number: "El número está fuera del rango permitido.",
    _form: "El formulario cambió. Actualiza la página e intenta nuevamente.",
  });
});