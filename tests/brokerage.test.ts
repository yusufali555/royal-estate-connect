import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { calculateBrokerageSplits } from "../src/lib/brokerage/calculator.ts";

describe("Brokerage Calculation Engine", () => {
  it("splits two_party 50/50 on ₹1,00,000", () => {
    const res = calculateBrokerageSplits("two_party", 100000);
    assert.equal(res.length, 2);
    assert.equal(res[0].allocatedAmount, 50000);
    assert.equal(res[1].allocatedAmount, 50000);
    assert.equal(
      res.reduce((s, r) => s + r.allocatedAmount, 0),
      100000
    );
  });

  it("splits three_party on ₹1,00,000 into 33333 / 33333 / 33334", () => {
    const res = calculateBrokerageSplits("three_party", 100000);
    assert.equal(res.length, 3);
    assert.equal(res[0].allocatedAmount, 33333);
    assert.equal(res[1].allocatedAmount, 33333);
    assert.equal(res[2].allocatedAmount, 33334);
    assert.equal(
      res.reduce((s, r) => s + r.allocatedAmount, 0),
      100000
    );
  });

  it("allocates 100% to platform for direct_mandate", () => {
    const res = calculateBrokerageSplits("direct_mandate", 250000);
    assert.equal(res.length, 1);
    assert.equal(res[0].isPlatform, true);
    assert.equal(res[0].allocatedAmount, 250000);
  });

  it("preserves exact sum for decimal brokerage amounts", () => {
    const res = calculateBrokerageSplits("three_party", 10000.01);
    const total = Number(
      res.reduce((s, r) => s + r.allocatedAmount, 0).toFixed(2)
    );
    assert.equal(total, 10000.01);
  });

  it("rejects custom percentages not summing to 100%", () => {
    assert.throws(() =>
      calculateBrokerageSplits("custom_percentage", 100000, [
        { label: "Platform", isPlatform: true, percentage: 40 },
        { label: "Partner", isPlatform: false, percentage: 40 },
      ])
    );
  });

  it("rejects fixed_fee allocations not matching total agreed brokerage", () => {
    assert.throws(() =>
      calculateBrokerageSplits("fixed_fee", 100000, [
        { label: "Platform", isPlatform: true, fixedAmount: 50000 },
        { label: "Partner", isPlatform: false, fixedAmount: 40000 },
      ])
    );
  });
});
