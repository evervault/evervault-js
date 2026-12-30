import { describe, expect, it } from "vitest";
import { createBrand } from "../src/createBrand";
import { isCvcAccepted } from "../src/cvc";

const AMEX = "378282246310005";
const VISA = "4242424242424242";

describe("isCvcAccepted", () => {
  it.each([
    ["a 3-digit code with no number", "123", ""],
    ["a 4-digit code with no number", "1234", ""],
    ["a 3-digit code while a Visa number is incomplete", "123", "4242"],
    ["a 4-digit code while a Visa number is incomplete", "1234", "4242"],
    ["a 3-digit code while an Amex number is incomplete", "123", "378282"],
    ["a 3-digit code for a complete Visa", "123", VISA],
    ["a 4-digit code for a complete Amex", "1234", AMEX],
  ])("accepts %s", (_, cvc, number) => {
    expect(isCvcAccepted(cvc, number)).toBe(true);
  });

  it.each([
    ["a 2-digit code with no number", "12", ""],
    ["a 2-digit code while the number is incomplete", "12", "4242"],
    ["a 4-digit code for a complete Visa", "1234", VISA],
  ])("refuses %s", (_, cvc, number) => {
    expect(isCvcAccepted(cvc, number)).toBe(false);
  });

  it("refuses a 3-digit Amex code only once the number is complete", () => {
    const rules = { allow3DigitAmex: false };

    expect(isCvcAccepted("123", "378282", rules)).toBe(true);
    expect(isCvcAccepted("123", AMEX, rules)).toBe(false);
  });

  it("checks a custom brand's code lengths once its number is complete", () => {
    const acme = createBrand("acme-card", {
      numberValidationRules: {
        luhnCheck: true,
        ranges: [[88000, 88999]],
        lengths: [16],
      },
      securityCodeValidationRules: { lengths: [4] },
    });
    const rules = { customBrands: [acme] };

    expect(isCvcAccepted("123", "881000000000000", rules)).toBe(true);
    expect(isCvcAccepted("123", "8810000000000003", rules)).toBe(false);
    expect(isCvcAccepted("1234", "8810000000000003", rules)).toBe(true);
  });
});
