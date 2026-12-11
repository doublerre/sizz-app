import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import api from "../src/services/api.ts";
import { salesHistoryService } from "../src/services/sales-history.service.ts";
import { formatMoney } from "../src/utils/money.ts";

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

test("event registration lookup keeps the cost in cents", async () => {
  api.defaults.adapter = async (config) => {
    assert.equal(config.method, "get");
    assert.equal(config.url, "/ticketboot/dashboard/registrations/EV-20261211-0001");
    return response(config, { folio: "EV-20261211-0001", amountCents: 4205, saleFolio: null });
  };

  const registration = await salesHistoryService.getRegistration("EV-20261211-0001");
  assert.equal(registration.amountCents, 4205);
  assert.equal(formatMoney(registration.amountCents).replace(/\s/g, ""), "$42.05");
});

test("event registration payment sends cents with explicit names", async () => {
  api.defaults.adapter = async (config) => {
    assert.equal(config.method, "post");
    assert.equal(config.url, "/ticketboot/dashboard/registrations/EV-20261211-0001/payment");
    assert.deepEqual(JSON.parse(config.data), {
      paymentMethod: "MIXED",
      cashAmountCents: 2000,
      cardAmountCents: 2205,
    });
    return response(config, { folio: "TQ-20261211-AB12CD34", total: 4205 });
  };

  const sale = await salesHistoryService.payRegistration("EV-20261211-0001", {
    paymentMethod: "MIXED",
    cashAmountCents: 2000,
    cardAmountCents: 2205,
  });
  assert.equal(sale.total, 4205);
});
