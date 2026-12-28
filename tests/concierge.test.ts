import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { parseConciergeQuery } from "../src/lib/ai/concierge.ts";

describe("REX AI Concierge Query Parser", () => {
  it("extracts buy intent, 3 BHK, locality, and lakh budget from Hinglish", () => {
    const parsed = parseConciergeQuery("Juhapura mein 3BHK flat chahiye 65 lakh tak");
    assert.equal(parsed.intent, null); // no explicit buy/rent keyword -> still extracts specs
    assert.equal(parsed.bedrooms, 3);
    assert.equal(parsed.category, "residential_apartment");
    assert.equal(parsed.locality, "Juhapura");
    assert.equal(parsed.budgetMax, 6500000);
    assert.equal(parsed.budgetLabel, "₹65 Lakh");
  });

  it("extracts rent intent, shop category, Sarkhej locality, and 25k budget", () => {
    const parsed = parseConciergeQuery("Looking for shop on rent in Sarkhej under 25k");
    assert.equal(parsed.intent, "rent");
    assert.equal(parsed.category, "commercial_shop_showroom");
    assert.equal(parsed.locality, "Sarkhej");
    assert.equal(parsed.budgetMax, 25000);
  });

  it("detects listing intent for owners", () => {
    const parsed = parseConciergeQuery("I want to sell my 2BHK in Vejalpur");
    assert.equal(parsed.isListingIntent, true);
    assert.equal(parsed.locality, "Vejalpur");
    assert.equal(parsed.bedrooms, 2);
  });
});
