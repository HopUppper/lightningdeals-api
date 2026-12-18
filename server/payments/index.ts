import { PaymentProviderAdapter } from './provider';
import { PayUAdapter } from './adapters/payuAdapter';
import { CashfreeAdapter } from './adapters/cashfreeAdapter';
import { TestPaymentAdapter } from './adapters/testAdapter';

let currentAdapterInstance: PaymentProviderAdapter | null = null;

export function getPaymentProvider(): PaymentProviderAdapter {
  if (process.env.PAYMENT_TEST_MODE === 'true') {
    return new TestPaymentAdapter();
  }

  if (currentAdapterInstance) {
    return currentAdapterInstance;
  }

  const providerType = (process.env.PAYMENT_PROVIDER || '').toUpperCase();
  const isExplicitTestMode = process.env.PAYMENT_TEST_MODE === 'true';

  if (isExplicitTestMode) {
    currentAdapterInstance = new TestPaymentAdapter();
    return currentAdapterInstance;
  }

  // Respect explicit PAYMENT_PROVIDER env var first (so switching to CASHFREE works even if PAYU keys remain in env)
  if (providerType === 'CASHFREE') {
    currentAdapterInstance = new CashfreeAdapter();
    return currentAdapterInstance;
  }

  if (providerType === 'PAYU') {
    currentAdapterInstance = new PayUAdapter();
    return currentAdapterInstance;
  }

  // Auto-detect fallback when PAYMENT_PROVIDER is unset
  if (Boolean(process.env.CASHFREE_APP_ID) && Boolean(process.env.CASHFREE_SECRET_KEY)) {
    currentAdapterInstance = new CashfreeAdapter();
    return currentAdapterInstance;
  }

  if (Boolean(process.env.PAYU_MERCHANT_KEY)) {
    currentAdapterInstance = new PayUAdapter();
    return currentAdapterInstance;
  }

  currentAdapterInstance = new PayUAdapter();
  return currentAdapterInstance;
}

export function clearPaymentProviderCache() {
  currentAdapterInstance = null;
}

export * from './provider';
export * from './plans';
