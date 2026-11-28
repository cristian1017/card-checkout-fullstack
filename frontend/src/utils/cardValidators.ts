export type DetectedCardBrand = 'VISA' | 'MASTERCARD' | null;

export function sanitizeCardNumber(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, 19);
}

export function detectCardBrand(cardNumber: string): DetectedCardBrand {
  const digits = sanitizeCardNumber(cardNumber);
  if (!digits) {
    return null;
  }
  if (/^4/.test(digits)) {
    return 'VISA';
  }
  // MasterCard: 51-55 o rango 2221-2720
  if (/^(5[1-5])/.test(digits)) {
    return 'MASTERCARD';
  }
  const firstFour = Number(digits.slice(0, 4));
  if (digits.length >= 4 && firstFour >= 2221 && firstFour <= 2720) {
    return 'MASTERCARD';
  }
  return null;
}

export function isValidLuhn(cardNumber: string): boolean {
  const digits = sanitizeCardNumber(cardNumber);
  if (digits.length < 13 || digits.length > 19) {
    return false;
  }

  let sum = 0;
  let shouldDouble = false;

  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let digit = Number(digits[i]);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }

  return sum % 10 === 0;
}

export function isValidExpiration(
  expMonth: string,
  expYear: string,
  referenceDate: Date = new Date(),
): boolean {
  const month = Number(expMonth);
  const yearRaw = Number(expYear);

  if (!Number.isInteger(month) || month < 1 || month > 12) {
    return false;
  }
  if (!Number.isInteger(yearRaw) || expYear.trim().length !== 2) {
    return false;
  }

  const fullYear = 2000 + yearRaw;
  const currentYear = referenceDate.getFullYear();
  const currentMonth = referenceDate.getMonth() + 1;

  if (fullYear < currentYear) {
    return false;
  }
  if (fullYear === currentYear && month < currentMonth) {
    return false;
  }
  return true;
}

export function isValidCvc(cvc: string, brand: DetectedCardBrand): boolean {
  const cleaned = cvc.replace(/\D/g, '');
  if (brand === 'MASTERCARD' || brand === 'VISA') {
    return /^\d{3,4}$/.test(cleaned);
  }
  return /^\d{3,4}$/.test(cleaned);
}