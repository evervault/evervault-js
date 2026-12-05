import { describe, it, expect } from "vitest";
import { validateNumber, validateCVC } from "../index";
import type { CustomBrand } from "../types";

function deepFreeze<T>(value: T): T {
  if (typeof value === "object" && value !== null) {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}

// Frozen, so a mutation anywhere in validation would throw.
const rangeBrand: CustomBrand = deepFreeze({
  name: "range-brand",
  isLocal: true,
  numberValidationRules: {
    luhnCheck: false,
    ranges: [[88000, 88999]],
    lengths: [16],
  },
  securityCodeValidationRules: { lengths: [4] },
});

const prefixBrand: CustomBrand = deepFreeze({
  name: "prefix-brand",
  isLocal: true,
  numberValidationRules: {
    luhnCheck: false,
    ranges: [77],
    lengths: [16],
  },
  securityCodeValidationRules: { lengths: [3] },
});

const customBrands = deepFreeze([rangeBrand, prefixBrand]);

describe("validation with frozen brands", () => {
  it("matches a [min, max] range on a frozen brand", () => {
    const result = validateNumber("8810000000000000", { customBrands });
    expect(result.localBrands).toEqual(["range-brand"]);
    expect(result.isValid).toBe(true);
  });

  it("matches the ends of a range, and not the numbers just outside it", () => {
    const at = (bin: string) =>
      validateNumber(`${bin}00000000000`, { customBrands }).localBrands;

    expect(at("88000")).toEqual(["range-brand"]);
    expect(at("88999")).toEqual(["range-brand"]);
    expect(at("87999")).toEqual([]);
    expect(at("89000")).toEqual([]);
  });

  it("matches a numeric prefix on a frozen brand", () => {
    const result = validateNumber("7700000000000000", { customBrands });
    expect(result.localBrands).toEqual(["prefix-brand"]);
    expect(result.isValid).toBe(true);
  });

  it("does not match a number that has neither the prefix nor the range", () => {
    const result = validateNumber("6600000000000000", { customBrands });
    expect(result.localBrands).toEqual([]);
    expect(result.isValid).toBe(false);
  });

  it("gives the same result for frozen brands as for plain copies", () => {
    const plain: CustomBrand[] = JSON.parse(JSON.stringify(customBrands));

    for (const number of ["8810000000000000", "7700000000000000", "0"]) {
      expect(validateNumber(number, { customBrands })).toEqual(
        validateNumber(number, { customBrands: plain }),
      );
    }
  });

  it("checks the CVC length against a frozen brand", () => {
    const cvc = (value: string, number: string) =>
      validateCVC(value, number, { customBrands }).isValid;

    expect(cvc("1234", "8810000000000000")).toBe(true);
    expect(cvc("123", "8810000000000000")).toBe(false);
    expect(cvc("123", "7700000000000000")).toBe(true);
  });
});
