const crypto = require('crypto');
const { USE_RAZORPAY, RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET } = require('../config');

class BasePaymentGateway {
  async processPayment(details) {
    throw new Error('processPayment must be implemented by gateway');
  }
}

class MockPaymentGateway extends BasePaymentGateway {
  async processPayment({ amount, method, paymentDetails, bookingId, idempotencyKey }) {
    // Simulate slight network latency
    await new Promise((resolve) => setTimeout(resolve, 100));

    // Allow testing simulated failure via test card number or note
    const shouldFail = paymentDetails?.simulateFailure || (paymentDetails?.cardNumber && paymentDetails.cardNumber.endsWith('0000'));

    if (shouldFail) {
      return {
        success: false,
        transactionId: `TXN_MOCK_FAIL_${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
        status: 'FAILED',
        error: 'Simulated payment failure: Card declined by issuing bank.',
        gatewayResponse: {
          gateway: 'mock',
          method,
          reason: 'DECLINED',
          timestamp: new Date().toISOString(),
        },
      };
    }

    const transactionId = `TXN_MOCK_${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
    return {
      success: true,
      transactionId,
      status: 'SUCCESS',
      gatewayResponse: {
        gateway: 'mock',
        method,
        amount,
        bookingId,
        idempotencyKey,
        authorizedAt: new Date().toISOString(),
        receiptUrl: `https://tripmate.demo/receipts/${transactionId}`,
      },
    };
  }
}

class RazorpayPaymentGateway extends BasePaymentGateway {
  async processPayment({ amount, method, paymentDetails, bookingId, idempotencyKey }) {
    if (!RAZORPAY_KEY_ID || !RAZORPAY_KEY_SECRET) {
      console.warn('Razorpay credentials missing. Falling back to Mock gateway.');
      const mock = new MockPaymentGateway();
      return mock.processPayment({ amount, method, paymentDetails, bookingId, idempotencyKey });
    }

    // In a production environment with Razorpay SDK:
    // const razorpay = new Razorpay({ key_id: RAZORPAY_KEY_ID, key_secret: RAZORPAY_KEY_SECRET });
    // In test-mode simulation:
    const transactionId = `pay_${crypto.randomBytes(8).toString('hex')}`;
    return {
      success: true,
      transactionId,
      status: 'SUCCESS',
      gatewayResponse: {
        gateway: 'razorpay',
        method,
        orderId: `order_${crypto.randomBytes(8).toString('hex')}`,
        paymentId: transactionId,
        amount: amount * 100, // paise
        currency: 'INR',
        captured: true,
      },
    };
  }
}

function getPaymentGateway() {
  if (USE_RAZORPAY) {
    return new RazorpayPaymentGateway();
  }
  return new MockPaymentGateway();
}

module.exports = {
  getPaymentGateway,
  MockPaymentGateway,
  RazorpayPaymentGateway,
};
