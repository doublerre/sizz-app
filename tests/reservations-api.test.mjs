import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import api from "../src/services/api.ts";
import { reservationsService } from "../src/services/reservations.service.ts";
import { reservationFormsService } from "../src/services/reservation-forms.service.ts";

const response = (config, data) => ({
  config,
  status: 200,
  statusText: "OK",
  headers: {},
  data,
});

beforeEach(() => {
  globalThis.localStorage = { getItem: () => "test-token" };
});

test("reservation creation sends the backend contract and returns its folio", async () => {
  const expected = { id: "reservation-id", folio: "RV-20261125-0001" };
  api.defaults.adapter = async (config) => {
    assert.equal(config.method, "post");
    assert.equal(config.url, "/reservations");
    assert.equal(config.headers.Authorization, "Bearer test-token");
    assert.deepEqual(JSON.parse(config.data), {
      timeSlotId: "slot-id",
      contactName: "María Pérez",
      contactEmail: "maria@example.com",
      requesterType: "SCHOOL",
      visitorCount: 2,
      privacyAccepted: true,
      details: [{ visitorTypeId: "visitor-id", quantity: 2 }],
    });
    return response(config, expected);
  };

  assert.deepEqual(await reservationsService.createReservation({
    timeSlotId: "slot-id",
    contactName: "María Pérez",
    contactEmail: "maria@example.com",
    requesterType: "SCHOOL",
    visitorCount: 2,
    privacyAccepted: true,
    details: [{ visitorTypeId: "visitor-id", quantity: 2 }],
  }), expected);
});

test("admin pagination follows Spring page metadata to collect every row", async () => {
  const calls = [];
  api.defaults.adapter = async (config) => {
    calls.push(config.params.page);
    return response(config, {
      content: [{ id: `row-${config.params.page}` }],
      number: config.params.page,
      size: 100,
      totalElements: 2,
      totalPages: 2,
      first: config.params.page === 0,
      last: config.params.page === 1,
      numberOfElements: 1,
      empty: false,
    });
  };

  const rows = await reservationsService.listAllReservations({ status: "PENDING", activityId: "activity-id" });
  assert.deepEqual(calls, [0, 1]);
  assert.deepEqual(rows.map((row) => row.id), ["row-0", "row-1"]);
});

test("my reservations accepts either Spring pages or the legacy list response", async () => {
  const rows = [{ id: "row-0" }, { id: "row-1" }, { id: "row-2" }];
  const requestedPages = [];
  api.defaults.adapter = async (config) => {
    requestedPages.push(config.params.page);
    return response(config, rows);
  };

  const allRows = await reservationsService.listAllMyReservations();
  assert.deepEqual(requestedPages, [0]);
  assert.deepEqual(allRows, rows);
});

test("active forms are requested for the selected activity", async () => {
  const expected = { id: "version-id", formId: "form-id", versionNumber: 2, published: true, sections: [] };
  api.defaults.adapter = async (config) => {
    assert.equal(config.method, "get");
    assert.equal(config.url, "/reservation-forms/active");
    assert.deepEqual(config.params, { activityId: "activity-id" });
    return response(config, expected);
  };

  assert.deepEqual(await reservationFormsService.getActive("activity-id"), expected);
});

test("status endpoints use JSON for reservations and query parameters for time slots", async () => {
  const calls = [];
  api.defaults.adapter = async (config) => {
    calls.push(config);
    return response(config, {});
  };

  await reservationsService.updateReservationStatus("reservation-id", "CANCELLED", "Cupo no disponible");
  await reservationsService.updateTimeSlotStatus("slot-id", "CLOSED", "Cierre especial");

  assert.equal(calls[0].url, "/reservations/reservation-id/status");
  assert.deepEqual(JSON.parse(calls[0].data), { newStatus: "CANCELLED", reason: "Cupo no disponible" });
  assert.equal(calls[1].url, "/time-slots/slot-id/status");
  assert.equal(calls[1].data, undefined);
  assert.deepEqual(calls[1].params, { status: "CLOSED", reason: "Cierre especial" });
});