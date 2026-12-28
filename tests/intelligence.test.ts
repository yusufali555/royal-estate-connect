import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buildLocalityIntelligence } from "../src/lib/intelligence/market.ts";

describe("Market Intelligence Aggregation Engine", () => {
  it("computes sale/rent rates, per-sqft, demand score, supply gap, and closing speed", () => {
    const rows = buildLocalityIntelligence({
      properties: [
        {
          id: "p1",
          city: "Ahmedabad",
          locality: "Juhapura",
          intent: "sale",
          asking_price: 6000000,
          carpet_area_sqft: 1500,
          plot_area_sq_yd: null,
          status: "published",
          created_at: "2026-12-01T00:00:00Z",
          published_at: "2026-12-01T00:00:00Z",
          updated_at: "2026-12-01T00:00:00Z",
        },
        {
          id: "p2",
          city: "Ahmedabad",
          locality: "juhapura",
          intent: "rent",
          asking_price: 25000,
          carpet_area_sqft: 1000,
          plot_area_sq_yd: null,
          status: "rented",
          created_at: "2026-12-01T00:00:00Z",
          published_at: "2026-12-01T00:00:00Z",
          updated_at: "2026-12-06T00:00:00Z",
        },
        {
          id: "p3",
          city: "Ahmedabad",
          locality: "Sarkhej",
          intent: "sale",
          asking_price: 10000000,
          carpet_area_sqft: null,
          plot_area_sq_yd: 200,
          status: "published",
          created_at: "2026-12-01T00:00:00Z",
          published_at: "2026-12-01T00:00:00Z",
          updated_at: "2026-12-01T00:00:00Z",
        },
      ],
      requirements: [
        {
          preferred_city: "Ahmedabad",
          preferred_locality: "Juhapura",
          intent: "sale",
          budget_max: 7000000,
          status: "submitted",
        },
        {
          preferred_city: "Ahmedabad",
          preferred_locality: "Juhapura",
          intent: "rent",
          budget_max: 30000,
          status: "submitted",
        },
      ],
      enquiries: [{ property_id: "p1" }, { property_id: "p1" }],
      siteVisits: [{ property_id: "p1" }],
      likes: [{ property_id: "p1" }],
      deals: [],
    });

    const juhapura = rows.find((r) => r.locality.toLowerCase() === "juhapura");
    assert.ok(juhapura);
    assert.equal(juhapura.saleAvgPrice, 6000000);
    assert.equal(juhapura.saleAvgPerSqFt, 4000);
    assert.equal(juhapura.rentAvgPrice, 25000);
    assert.equal(juhapura.rentAvgPerSqFt, 25);
    assert.equal(juhapura.totalReqCount, 2);
    assert.equal(juhapura.enquiriesCount, 2);
    assert.equal(juhapura.siteVisitsCount, 1);
    assert.equal(juhapura.likesCount, 1);
    assert.equal(juhapura.supplyGap, 1); // 2 reqs - 1 active listing
    assert.equal(juhapura.closedDealsCount, 1);
    assert.equal(juhapura.avgDaysToClose, 5);

    const sarkhej = rows.find((r) => r.locality === "Sarkhej");
    assert.ok(sarkhej);
    assert.equal(sarkhej.saleAvgPerSqYd, 50000);
  });
});
