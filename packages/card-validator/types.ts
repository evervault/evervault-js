import { CardBrandName } from "types";

export type NumberValidationRules = {
  readonly luhnCheck: boolean;
  readonly ranges: ReadonlyArray<number | readonly [number, number]>;
  readonly lengths: readonly number[];
};

export type SecurityCodeValidationRules = {
  readonly lengths: readonly number[];
};

type BrandDefinition<
  N extends string = string,
  Local extends boolean = boolean,
> = {
  readonly name: N;
  readonly isLocal: Local;
  readonly numberValidationRules: NumberValidationRules;
  readonly securityCodeValidationRules: SecurityCodeValidationRules;
};

export type DefaultBrand = BrandDefinition<CardBrandName>;
export type CustomBrand = BrandDefinition<string, true>;

/** @deprecated Use {@link DefaultBrand} instead */
export type CardBrand = DefaultBrand;

/** @deprecated No longer used internally */
export type CardValidationOptions = {
  readonly acceptedBrands?: readonly CardBrandName[];
};

export type CardNumberValidationOptions = {
  readonly customBrands?: readonly CustomBrand[];
};

export type CardNumberValidationResult = {
  brand: CardBrandName | null;
  localBrands: string[];
  bin: string | null;
  lastFour: string | null;
  isValid: boolean;
};

export type CardExpiryValidationResult = {
  month: string | null;
  year: string | null;
  isValid: boolean;
};

export type CardCVCValidationResult = {
  cvc: string | null;
  isValid: boolean;
};
