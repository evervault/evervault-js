import { validateCVC, validateNumber } from "@evervault/card-validator";
import type { CustomBrand } from "@evervault/card-validator";

// A 3-digit security code on an Amex card, which `allow3DigitAmex` false refuses.
export function isRefusedAmexCvc(
  cvc: string,
  brand: string | null,
  allow3DigitAmex = true,
) {
  return !allow3DigitAmex && cvc.length === 3 && brand === "american-express";
}

interface CvcRules {
  allow3DigitAmex?: boolean;
  customBrands?: CustomBrand[];
}

export function isCvcAccepted(
  cvc: string,
  number: string,
  { allow3DigitAmex, customBrands }: CvcRules = {},
) {
  const card = validateNumber(number, { customBrands });

  if (!card.isValid) return validateCVC(cvc).isValid;

  return (
    validateCVC(cvc, number, { customBrands }).isValid &&
    !isRefusedAmexCvc(cvc, card.brand, allow3DigitAmex)
  );
}
