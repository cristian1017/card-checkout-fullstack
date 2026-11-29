import { useMemo, useState, type FormEvent } from 'react';
import { CreditCard, MapPin, X, AlertCircle } from 'lucide-react';
import { CardBrandBadge } from '../../components/CardBrandBadge';
import {
  detectCardBrand,
  isValidCvc,
  isValidExpiration,
  isValidLuhn,
  sanitizeCardNumber,
} from '../../utils/cardValidators';
import type { CustomerInput, DeliveryInput } from '../../services/checkoutApi';

export interface CardFormDraft {
  number: string;
  cardHolder: string;
  expMonth: string;
  expYear: string;
  cvc: string;
  installments: number;
}

interface CheckoutModalProps {
  isOpen: boolean;
  initialCustomer: CustomerInput;
  initialDelivery: DeliveryInput;
  initialCardDraft: CardFormDraft;
  isSubmitting?: boolean;
  serverError?: string | null;
  onClose: () => void;
  onSubmitCheckout: (payload: {
    customer: CustomerInput;
    delivery: DeliveryInput;
    cardDraft: CardFormDraft;
  }) => Promise<void> | void;
}

function formatCardNumberDisplay(digits: string): string {
  return digits.replace(/(.{4})/g, '$1 ').trim();
}

export function CheckoutModal({
  isOpen,
  initialCustomer,
  initialDelivery,
  initialCardDraft,
  isSubmitting = false,
  serverError = null,
  onClose,
  onSubmitCheckout,
}: CheckoutModalProps) {
  const [activeTab, setActiveTab] = useState<'card' | 'delivery'>('card');

  const [cardNumber, setCardNumber] = useState(
    sanitizeCardNumber(initialCardDraft.number),
  );
  const [cardHolder, setCardHolder] = useState(initialCardDraft.cardHolder);
  const [expMonth, setExpMonth] = useState(initialCardDraft.expMonth);
  const [expYear, setExpYear] = useState(initialCardDraft.expYear);
  const [cvc, setCvc] = useState(initialCardDraft.cvc);
  const [installments, setInstallments] = useState<number>(
    initialCardDraft.installments || 1,
  );

  const [fullName, setFullName] = useState(initialCustomer.fullName);
  const [email, setEmail] = useState(initialCustomer.email);
  const [phone, setPhone] = useState(initialCustomer.phone);
  const [address, setAddress] = useState(initialDelivery.address);
  const [city, setCity] = useState(initialDelivery.city);
  const [department, setDepartment] = useState(initialDelivery.department);
  const [postalCode, setPostalCode] = useState(
    initialDelivery.postalCode ?? '',
  );

  const [validationError, setValidationError] = useState<string | null>(null);

  const detectedBrand = useMemo(
    () => detectCardBrand(cardNumber),
    [cardNumber],
  );

  if (!isOpen) {
    return null;
  }

  const handleCardNumberChange = (rawValue: string) => {
    setValidationError(null);
    setCardNumber(sanitizeCardNumber(rawValue));
  };

  const handleExpiryChange = (rawValue: string) => {
    setValidationError(null);
    const digits = rawValue.replace(/\D/g, '').slice(0, 4);
    setExpMonth(digits.slice(0, 2));
    setExpYear(digits.slice(2, 4));
  };

  const expiryDisplay = `${expMonth}${expMonth.length === 2 || expYear.length > 0 ? '/' : ''}${expYear}`;

  const validateAll = (): string | null => {
    if (!isValidLuhn(cardNumber)) {
      setActiveTab('card');
      return 'Ingresa un número de tarjeta válido (verificación Luhn).';
    }
    if (cardHolder.trim().length < 6) {
      setActiveTab('card');
      return 'Ingresa el nombre del titular tal como aparece en la tarjeta (mínimo 6 caracteres).';
    }
    if (!isValidExpiration(expMonth, expYear)) {
      setActiveTab('card');
      return 'La fecha de vencimiento no es válida o ya está expirada.';
    }
    if (!isValidCvc(cvc, detectedBrand)) {
      setActiveTab('card');
      return 'Ingresa un código de seguridad (CVC) de 3 o 4 dígitos.';
    }
    if (installments < 1 || installments > 36) {
      setActiveTab('card');
      return 'Selecciona entre 1 y 36 cuotas.';
    }
    if (fullName.trim().length < 3) {
      setActiveTab('delivery');
      return 'Ingresa tu nombre completo para la entrega.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setActiveTab('delivery');
      return 'Ingresa un correo electrónico válido.';
    }
    if (phone.replace(/\D/g, '').length < 7) {
      setActiveTab('delivery');
      return 'Ingresa un número de teléfono válido.';
    }
    if (address.trim().length < 5) {
      setActiveTab('delivery');
      return 'Ingresa la dirección de entrega.';
    }
    if (city.trim().length < 2 || department.trim().length < 2) {
      setActiveTab('delivery');
      return 'Ingresa la ciudad y el departamento de envío.';
    }
    return null;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const error = validateAll();
    if (error) {
      setValidationError(error);
      return;
    }

    setValidationError(null);
    await onSubmitCheckout({
      customer: {
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
      },
      delivery: {
        address: address.trim(),
        city: city.trim(),
        department: department.trim(),
        postalCode: postalCode.trim() || undefined,
      },
      cardDraft: {
        number: cardNumber,
        cardHolder: cardHolder.trim(),
        expMonth,
        expYear,
        cvc,
        installments,
      },
    });
  };

  const displayError = validationError || serverError;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
      className="fixed inset-0 z-40 flex items-end justify-center bg-slate-950/60 p-0 sm:items-center sm:p-4"
    >
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto overflow-x-hidden overscroll-contain rounded-t-3xl bg-white p-4 text-slate-900 shadow-2xl sm:rounded-2xl sm:p-5">
        <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 id="checkout-modal-title" className="text-lg font-bold">
            Datos de pago y entrega
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Cerrar modal"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div
          role="tablist"
          className="mb-4 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'card'}
            onClick={() => setActiveTab('card')}
            className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg text-sm font-semibold transition ${
              activeTab === 'card'
                ? 'bg-white text-indigo-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <CreditCard className="h-4 w-4" aria-hidden="true" />
            <span>1. Tarjeta</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'delivery'}
            onClick={() => setActiveTab('delivery')}
            className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg text-sm font-semibold transition ${
              activeTab === 'delivery'
                ? 'bg-white text-indigo-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <MapPin className="h-4 w-4" aria-hidden="true" />
            <span>2. Entrega</span>
          </button>
        </div>

        {displayError && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span>{displayError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {activeTab === 'card' ? (
            <div className="space-y-3.5">
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label
                    htmlFor="card-number"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Número de tarjeta
                  </label>
                  <CardBrandBadge brand={detectedBrand} />
                </div>
                <input
                  id="card-number"
                  type="text"
                  inputMode="numeric"
                  autoComplete="cc-number"
                  placeholder="4242 4242 4242 4242"
                  value={formatCardNumberDisplay(cardNumber)}
                  onChange={(e) => handleCardNumberChange(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-base text-slate-900 focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="card-holder"
                  className="mb-1 block text-sm font-medium text-slate-700"
                >
                  Nombre del titular
                </label>
                <input
                  id="card-holder"
                  type="text"
                  autoComplete="cc-name"
                  placeholder="Como figura en la tarjeta"
                  value={cardHolder}
                  onChange={(e) => {
                    setValidationError(null);
                    setCardHolder(e.target.value);
                  }}
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-base text-slate-900 focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="card-expiry"
                    className="mb-1 block text-sm font-medium text-slate-700"
                  >
                    Vencimiento (MM/AA)
                  </label>
                  <input
                    id="card-expiry"
                    type="text"
                    inputMode="numeric"
                    autoComplete="cc-exp"
                    placeholder="12/28"
                    value={expiryDisplay}
                    onChange={(e) => handleExpiryChange(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-base text-slate-900 focus:border-indigo-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="card-cvc"
                    className="mb-1 block text-sm font-medium text-slate-700"
                  >
                    CVC / CVV
                  </label>
                  <input
                    id="card-cvc"
                    type="password"
                    inputMode="numeric"
                    autoComplete="cc-csc"
                    maxLength={4}
                    placeholder="123"
                    value={cvc}
                    onChange={(e) => {
                      setValidationError(null);
                      setCvc(e.target.value.replace(/\D/g, '').slice(0, 4));
                    }}
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-base text-slate-900 focus:border-indigo-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="card-installments"
                  className="mb-1 block text-sm font-medium text-slate-700"
                >
                  Cuotas
                </label>
                <select
                  id="card-installments"
                  value={installments}
                  onChange={(e) => setInstallments(Number(e.target.value))}
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 focus:border-indigo-600 focus:outline-none"
                >
                  {Array.from({ length: 36 }, (_, i) => i + 1).map((quota) => (
                    <option key={quota} value={quota}>
                      {quota} {quota === 1 ? 'cuota' : 'cuotas'}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() => setActiveTab('delivery')}
                className="min-h-[44px] w-full rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-base font-semibold text-indigo-700 transition hover:bg-indigo-100"
              >
                Continuar a entrega
              </button>
            </div>
          ) : (
            <div className="space-y-3.5">
              <div>
                <label
                  htmlFor="customer-fullname"
                  className="mb-1 block text-sm font-medium text-slate-700"
                >
                  Nombre completo
                </label>
                <input
                  id="customer-fullname"
                  type="text"
                  autoComplete="name"
                  placeholder="Ana Pérez"
                  value={fullName}
                  onChange={(e) => {
                    setValidationError(null);
                    setFullName(e.target.value);
                  }}
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-base text-slate-900 focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="customer-email"
                    className="mb-1 block text-sm font-medium text-slate-700"
                  >
                    Correo electrónico
                  </label>
                  <input
                    id="customer-email"
                    type="email"
                    autoComplete="email"
                    placeholder="ana@correo.com"
                    value={email}
                    onChange={(e) => {
                      setValidationError(null);
                      setEmail(e.target.value);
                    }}
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-base text-slate-900 focus:border-indigo-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="customer-phone"
                    className="mb-1 block text-sm font-medium text-slate-700"
                  >
                    Teléfono
                  </label>
                  <input
                    id="customer-phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="3001234567"
                    value={phone}
                    onChange={(e) => {
                      setValidationError(null);
                      setPhone(e.target.value);
                    }}
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-base text-slate-900 focus:border-indigo-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="delivery-address"
                  className="mb-1 block text-sm font-medium text-slate-700"
                >
                  Dirección de envío
                </label>
                <input
                  id="delivery-address"
                  type="text"
                  autoComplete="street-address"
                  placeholder="Calle 10 # 20-30"
                  value={address}
                  onChange={(e) => {
                    setValidationError(null);
                    setAddress(e.target.value);
                  }}
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-base text-slate-900 focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="delivery-city"
                    className="mb-1 block text-sm font-medium text-slate-700"
                  >
                    Ciudad
                  </label>
                  <input
                    id="delivery-city"
                    type="text"
                    autoComplete="address-level2"
                    placeholder="Medellín"
                    value={city}
                    onChange={(e) => {
                      setValidationError(null);
                      setCity(e.target.value);
                    }}
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-base text-slate-900 focus:border-indigo-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="delivery-department"
                    className="mb-1 block text-sm font-medium text-slate-700"
                  >
                    Departamento
                  </label>
                  <input
                    id="delivery-department"
                    type="text"
                    autoComplete="address-level1"
                    placeholder="Antioquia"
                    value={department}
                    onChange={(e) => {
                      setValidationError(null);
                      setDepartment(e.target.value);
                    }}
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-base text-slate-900 focus:border-indigo-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="delivery-postal"
                  className="mb-1 block text-sm font-medium text-slate-700"
                >
                  Código postal (opcional)
                </label>
                <input
                  id="delivery-postal"
                  type="text"
                  inputMode="numeric"
                  autoComplete="postal-code"
                  placeholder="050021"
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 text-base text-slate-900 focus:border-indigo-600 focus:outline-none"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="min-h-[48px] w-full rounded-xl bg-indigo-600 px-4 py-3 text-base font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            {isSubmitting ? 'Creando orden...' : 'Continuar al resumen'}
          </button>
        </form>
      </div>
    </div>
  );
}