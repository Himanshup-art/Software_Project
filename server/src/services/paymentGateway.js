const crypto = require('crypto');
const https = require('https');
const { USE_RAZORPAY, RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET } = require('../config');

class BasePaymentGateway {
  async processPayment(details) {
    throw new Error('processPayment must be implemented by gateway');
  }
}

class MockPaymentGateway extends BasePaymentGateway {
  async processPayment({ amount, method, paymentDetails, bookingId, idempotencyKey }) {
    await new Promise((resolve) => setTimeout(resolve, 100));

    const shouldFail =
      paymentDetails?.simulateFailure ||
      (paymentDetails?.cardNumber && paymentDetails.cardNumber.endsWith('0000'));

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
  isConfigured() {
    return Boolean(USE_RAZORPAY && RAZORPAY_KEY_ID && RAZORPAY_KEY_SECRET);
  }

  async createOrder({ amountInINR, receipt }) {
    if (!this.isConfigured()) {
      throw new Error('Razorpay credentials (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET) are not configured in server/.env');
    }

    const payload = JSON.stringify({
      amount: Math.round(Number(amountInINR) * 100), // paise
      currency: 'INR',
      receipt: String(receipt),
      payment_capture: 1,
    });

    const auth = Buffer.from(`${RAZORPAY_KEY_ID}:${RAZORPAY_KEY_SECRET}`).toString('base64');

    return new Promise((resolve, reject) => {
      const req = https.request(
        {
          hostname: 'api.razorpay.com',
          path: '/v1/orders',
          method: 'POST',
          headers: {
            Authorization: `Basic ${auth}`,
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(payload),
          },
          timeout: 10000,
        },
        (res) => {
          let data = '';
          res.on('data', (chunk) => (data += chunk));
          res.on('end', () => {
            try {
              const parsed = JSON.parse(data);
              if (res.statusCode >= 200 && res.statusCode < 300) {
                resolve(parsed);
              } else {
                reject(new Error(parsed?.error?.description || `Razorpay order error (${res.statusCode})`));
              }
            } catch (e) {
              reject(new Error('Invalid JSON response from Razorpay'));
            }
          });
        }
      );

      req.on('error', (err) => reject(err));
      req.on('timeout', () => {
        req.destroy();
        reject(new Error('Razorpay API request timed out'));
      });
      req.write(payload);
      req.end();
    });
  }

  verifySignature({ orderId, paymentId, signature }) {
    if (!RAZORPAY_KEY_SECRET) return false;
    const expected = crypto
      .createHmac('sha256', RAZORPAY_KEY_SECRET)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');
    return expected === signature;
  }

  async processPayment({ amount, method, paymentDetails, bookingId, idempotencyKey }) {
    if (!this.isConfigured()) {
      console.warn('Razorpay credentials missing. Falling back to Mock gateway.');
      const mock = new MockPaymentGateway();
      return mock.processPayment({ amount, method, paymentDetails, bookingId, idempotencyKey });
    }

    const transactionId = paymentDetails?.razorpayPaymentId || `pay_${crypto.randomBytes(8).toString('hex')}`;
    return {
      success: true,
      transactionId,
      status: 'SUCCESS',
      gatewayResponse: {
        gateway: 'razorpay',
        method,
        orderId: paymentDetails?.razorpayOrderId || `order_${crypto.randomBytes(8).toString('hex')}`,
        paymentId: transactionId,
        amount: amount * 100,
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
