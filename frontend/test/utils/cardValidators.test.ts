import {
  detectCardBrand,
  isValidCvc,
  isValidExpiration,
  isValidLuhn,
  sanitizeCardNumber,
} from "../../src/utils/cardValidators";

describe("sanitizeCardNumber", () => {
  it("removes non-digits and limits the result to 19 digits", () => {
    expect(sanitizeCardNumber(" 4242-ABCD 4242 4242 4242 4242 "))
      .toBe("4242424242424242424");
  });

  it("returns an empty string when there are no digits", () => {
    expect(sanitizeCardNumber("card number")).toBe("");
  });
});

describe("detectCardBrand", () => {
  it("returns null for an empty number", () => {
    expect(detectCardBrand("")).toBeNull();
    expect(detectCardBrand("letters only")).toBeNull();
  });

  it("detects Visa numbers", () => {
    expect(detectCardBrand("4242 4242")).toBe("VISA");
  });

  it("detects MasterCard 51-55 prefixes", () => {
    expect(detectCardBrand("5100")).toBe("MASTERCARD");
    expect(detectCardBrand("5500")).toBe("MASTERCARD");
  });

  it("detects MasterCard range boundaries 2221-2720", () => {
    expect(detectCardBrand("2221")).toBe("MASTERCARD");
    expect(detectCardBrand("2720")).toBe("MASTERCARD");
    expect(detectCardBrand("2220")).toBeNull();
    expect(detectCardBrand("2721")).toBeNull();
  });

  it("does not detect a range brand before four digits", () => {
    expect(detectCardBrand("222")).toBeNull();
  });
});

describe("isValidLuhn", () => {
  it("accepts valid card numbers", () => {
    expect(isValidLuhn("4242 4242 4242 4242")).toBe(true);
    expect(isValidLuhn("5555 5555 5555 4444")).toBe(true);
  });

  it("rejects numbers outside the supported length", () => {
    expect(isValidLuhn("424242424242")).toBe(false);
    expect(isValidLuhn("42424242424242424242")).toBe(false);
  });

  it("rejects a card number with an invalid checksum", () => {
    expect(isValidLuhn("4242424242424241")).toBe(false);
  });
});

describe("isValidExpiration", () => {
  const referenceDate = new Date(2026, 5, 15);

  it("accepts the current month and a future date", () => {
    expect(isValidExpiration("06", "26", referenceDate)).toBe(true);
    expect(isValidExpiration("12", "26", referenceDate)).toBe(true);
    expect(isValidExpiration("01", "27", referenceDate)).toBe(true);
  });

  it("rejects invalid months", () => {
    expect(isValidExpiration("0", "26", referenceDate)).toBe(false);
    expect(isValidExpiration("13", "26", referenceDate)).toBe(false);
    expect(isValidExpiration("1.5", "26", referenceDate)).toBe(false);
  });

  it("rejects invalid or incorrectly sized years", () => {
    expect(isValidExpiration("06", "2x", referenceDate)).toBe(false);
    expect(isValidExpiration("06", "6", referenceDate)).toBe(false);
    expect(isValidExpiration("06", "026", referenceDate)).toBe(false);
  });

  it("rejects dates in the past", () => {
    expect(isValidExpiration("12", "25", referenceDate)).toBe(false);
    expect(isValidExpiration("05", "26", referenceDate)).toBe(false);
  });
});

describe("isValidCvc", () => {
  it.each(["VISA", "MASTERCARD", null] as const)(
    "accepts three or four digits for brand %s",
    (brand) => {
      expect(isValidCvc("123", brand)).toBe(true);
      expect(isValidCvc("1234", brand)).toBe(true);
      expect(isValidCvc("12", brand)).toBe(false);
      expect(isValidCvc("12345", brand)).toBe(false);
      expect(isValidCvc("1a3", brand)).toBe(false);
    },
  );
});
