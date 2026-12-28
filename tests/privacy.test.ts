import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { detectContactLeakage } from "../src/lib/privacy/leakageCheck.ts";
import {
  PUBLIC_PROPERTY_SELECT,
  toApproxCoordinate,
} from "../src/lib/privacy/sanitize.ts";

describe("Privacy & Anti-Leakage Controls", () => {
  it("flags phone numbers, emails, WhatsApp, and social links", () => {
    const flags = detectContactLeakage({
      description:
        "Call me at +91 98765 43210 or email owner@example.com or wa.me/919876543210 or instagram.com/myhandle",
    });
    const types = new Set(flags.map((f) => f.type));
    assert.ok(types.has("phone_number"));
    assert.ok(types.has("email_address"));
    assert.ok(types.has("whatsapp_link"));
    assert.ok(types.has("social_or_external_link"));
  });

  it("allows clean property descriptions without flags", () => {
    const flags = detectContactLeakage({
      title: "Spacious 3BHK Apartment in Andheri West",
      description:
        "Well-ventilated 3BHK with 2 balconies, covered parking, ₹65,00,000 asking price, and 24x7 security.",
    });
    assert.equal(flags.length, 0);
  });

  it("flags disguised phone numbers with special chars, emojis, Gujarati/Hindi digits, and spelled words", () => {
    const starFlags = detectContactLeakage({
      description: "Contact on 9*8*7*6*5*4*3*2*1*0 or 9/8/7/6/5/4/3/2/1/0",
    });
    assert.ok(starFlags.some((f) => f.type === "phone_number"));

    const emojiAndIndicFlags = detectContactLeakage({
      description: "9️⃣8️⃣7️⃣6️⃣5️⃣4️⃣3️⃣2️⃣1️⃣0️⃣ and ૯૮૭૬૫૪૩૨૧૦",
    });
    assert.ok(emojiAndIndicFlags.some((f) => f.type === "phone_number"));

    const spelledFlags = detectContactLeakage({
      description: "nine eight seven six five four three two one zero",
    });
    assert.ok(spelledFlags.some((f) => f.type === "phone_number"));

    const emailFlags = detectContactLeakage({
      description: "Mail owner [at] gmail [dot] com or insta: @propertydeal",
    });
    assert.ok(emailFlags.some((f) => f.type === "email_address"));
    assert.ok(emailFlags.some((f) => f.type === "social_or_external_link"));
  });

  it("rounds exact GPS coordinates to 2 decimal places", () => {
    assert.equal(toApproxCoordinate(19.136412), 19.14);
    assert.equal(toApproxCoordinate(72.829651), 72.83);
    assert.equal(toApproxCoordinate(null), null);
  });

  it("never includes private owner or exact address columns in PUBLIC_PROPERTY_SELECT", () => {
    const forbidden = [
      "owner_legal_name",
      "owner_mobile",
      "owner_email",
      "full_address",
      "exact_lat",
      "exact_lng",
      "google_maps_link",
    ];
    for (const col of forbidden) {
      assert.equal(PUBLIC_PROPERTY_SELECT.includes(col), false);
    }
  });
});
