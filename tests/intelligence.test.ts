import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildBuilderDemandReports,
  buildLocalityIntelligence,
  detectPriceOutliers,
} from "../src/lib/intelligence/market.ts";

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

  it("flags listings priced too high or too low compared to locality average", () => {
    const alerts = detectPriceOutliers([
      {
        id: "a1",
        public_listing_id: "PC-PUB-101",
        title: "Normal 3BHK",
        city: "Ahmedabad",
        locality: "Juhapura",
        intent: "sale",
        asking_price: 6000000,
        carpet_area_sqft: null,
        plot_area_sq_yd: null,
        status: "published",
        created_at: "2026-12-01T00:00:00Z",
        published_at: "2026-12-01T00:00:00Z",
        updated_at: "2026-12-01T00:00:00Z",
      },
      {
        id: "a2",
        public_listing_id: "PC-PUB-102",
        title: "Normal 3BHK 2",
        city: "Ahmedabad",
        locality: "Juhapura",
        intent: "sale",
        asking_price: 6200000,
        carpet_area_sqft: null,
        plot_area_sq_yd: null,
        status: "published",
        created_at: "2026-12-01T00:00:00Z",
        published_at: "2026-12-01T00:00:00Z",
        updated_at: "2026-12-01T00:00:00Z",
      },
      {
        id: "a3",
        public_listing_id: "PC-PUB-103",
        title: "Overpriced Villa",
        city: "Ahmedabad",
        locality: "Juhapura",
        intent: "sale",
        asking_price: 18000000,
        carpet_area_sqft: null,
        plot_area_sq_yd: null,
        status: "published",
        created_at: "2026-12-01T00:00:00Z",
        published_at: "2026-12-01T00:00:00Z",
        updated_at: "2026-12-01T00:00:00Z",
      },
      {
        id: "a4",
        public_listing_id: "PC-PUB-104",
        title: "Suspiciously Cheap Flat",
        city: "Ahmedabad",
        locality: "Juhapura",
        intent: "sale",
        asking_price: 1500000,
        carpet_area_sqft: null,
        plot_area_sq_yd: null,
        status: "published",
        created_at: "2026-12-01T00:00:00Z",
        published_at: "2026-12-01T00:00:00Z",
        updated_at: "2026-12-01T00:00:00Z",
      },
    ]);

    const high = alerts.find((a) => a.id === "a3");
    const low = alerts.find((a) => a.id === "a4");
    assert.ok(high);
    assert.equal(high.direction, "too_high");
    assert.ok(low);
    assert.equal(low.direction, "too_low");
  });

  it("weights last-90-day prices 3x higher and computes rising trend %", () => {
    const nowMs = new Date("2026-12-29T00:00:00Z").getTime();
    const rows = buildLocalityIntelligence({
      nowMs,
      properties: [
        {
          id: "old1",
          city: "Ahmedabad",
          locality: "Bopal",
          intent: "sale",
          asking_price: 5000000,
          carpet_area_sqft: null,
          plot_area_sq_yd: null,
          status: "published",
          created_at: "2026-01-01T00:00:00Z",
          published_at: "2026-01-01T00:00:00Z",
          updated_at: "2026-01-01T00:00:00Z",
        },
        {
          id: "new1",
          city: "Ahmedabad",
          locality: "Bopal",
          intent: "sale",
          asking_price: 7000000,
          carpet_area_sqft: null,
          plot_area_sq_yd: null,
          status: "published",
          created_at: "2026-12-15T00:00:00Z",
          published_at: "2026-12-15T00:00:00Z",
          updated_at: "2026-12-15T00:00:00Z",
        },
      ],
      requirements: [],
      enquiries: [],
      siteVisits: [],
      likes: [],
      deals: [],
    });

    const bopal = rows.find((r) => r.locality === "Bopal");
    assert.ok(bopal);
    // (50L*1 + 70L*3) / 4 = 65L
    assert.equal(bopal.saleAvgPrice, 6500000);
    // (70L - 50L) / 50L = +40%
    assert.equal(bopal.saleTrendPct, 40);
  });

  it("builds Admin-only Builder Demand Reports with unit mix & budget brackets", () => {
    const reports = buildBuilderDemandReports([
      {
        preferred_city: "Ahmedabad",
        preferred_locality: "Juhapura",
        intent: "sale",
        budget_max: 6500000,
        status: "submitted",
        property_category: "residential_apartment",
        bedrooms: 3,
        min_area_sqft: 1450,
      },
      {
        preferred_city: "Ahmedabad",
        preferred_locality: "Juhapura",
        intent: "sale",
        budget_max: 6800000,
        status: "submitted",
        property_category: "residential_apartment",
        bedrooms: 3,
        min_area_sqft: 1550,
      },
      {
        preferred_city: "Ahmedabad",
        preferred_locality: "Juhapura",
        intent: "rent",
        budget_max: 24000,
        status: "submitted",
        property_category: "residential_apartment",
        bedrooms: 2,
        min_area_sqft: 1100,
      },
    ]);

    const juhapura = reports.find((r) => r.locality === "Juhapura");
    assert.ok(juhapura);
    assert.equal(juhapura.totalReqs, 3);
    assert.equal(juhapura.avgRequestedSqFt, 1367);
    assert.equal(juhapura.topConfigurations[0]?.label, "3 BHK (Residential Apartment)");
    assert.equal(juhapura.topConfigurations[0]?.percent, 67);
    assert.equal(juhapura.saleBudgetBrackets[0]?.label, "₹40 Lakh – ₹75 Lakh");
  });
});
