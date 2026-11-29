import { formatCopFromCents } from "../../src/utils/formatCurrency";

describe("formatCopFromCents", () => {
  it("formats cents as whole Colombian pesos", () => {
    const formatted = formatCopFromCents(25000);

    expect(formatted).toContain("250");
    expect(formatted).not.toContain("250,00");
  });

  it("rounds cents to the nearest peso", () => {
    expect(formatCopFromCents(10049)).toBe(formatCopFromCents(10000));
    expect(formatCopFromCents(10050)).not.toBe(formatCopFromCents(10000));
  });

  it("formats negative amounts", () => {
    expect(formatCopFromCents(-12345)).toContain("123");
    expect(formatCopFromCents(-12345)).not.toBe(formatCopFromCents(12345));
  });

  it.each([Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    "treats non-finite value %s as zero",
    (amount) => {
      expect(formatCopFromCents(amount)).toBe(formatCopFromCents(0));
    },
  );
});
