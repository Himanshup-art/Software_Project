import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  CreditCard,
  Smartphone,
  Building,
  ShieldCheck,
  Lock,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import { getBookingById } from '../api/bookings';
import {
  getPaymentConfig,
  createRazorpayOrder,
  verifyRazorpayPayment,
  processPayment,
} from '../api/payments';
import { formatCurrency } from '../utils/formatCurrency';
import { useAuth } from '../hooks/useAuth';
import toast from 'react-hot-toast';

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function Payment() {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [booking, setBooking] = useState(null);
  const [gatewayConfig, setGatewayConfig] = useState({ useRazorpay: false, mode: 'mock' });
  const [loading, setLoading] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState('UPI'); // 'UPI', 'CARD', 'NET_BANKING'

  // Payment details inputs
  const [upiId, setUpiId] = useState('traveler@okhdfcbank');
  const [cardNumber, setCardNumber] = useState('4532 8920 1290 8821');
  const [cardHolder, setCardHolder] = useState('ANANYA SHARMA');
  const [cardExpiry, setCardExpiry] = useState('11/28');
  const [cardCvv, setCardCvv] = useState('321');
  const [bankName, setBankName] = useState('HDFC Bank');
  const [simulateFailure, setSimulateFailure] = useState(false);

  // Idempotency Key (persistent per session/attempt)
  const [idempotencyKey, setIdempotencyKey] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentError, setPaymentError] = useState(null);

  useEffect(() => {
    // Generate fresh idempotency key
    setIdempotencyKey(`idemp_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`);
    fetchBooking();
    getPaymentConfig()
      .then((res) => setGatewayConfig(res.data))
      .catch(() => {});
  }, [bookingId]);

  const fetchBooking = async () => {
    setLoading(true);
    try {
      const res = await getBookingById(bookingId);
      setBooking(res.data);
      if (res.data.status === 'CONFIRMED') {
        toast.success('This booking is already confirmed!');
        navigate('/dashboard');
      }
    } catch (err) {
      toast.error('Booking not found');
    } finally {
      setLoading(false);
    }
  };

  const handleRazorpayCheckout = async () => {
    setIsProcessing(true);
    setPaymentError(null);
    try {
      const loaded = await loadRazorpayScript();
      if (!loaded) {
        throw new Error('Failed to load Razorpay Checkout SDK. Check your internet connection.');
      }

      const orderRes = await createRazorpayOrder(Number(bookingId));
      const { orderId, amount, currency, keyId, bookingRef, destinationName } = orderRes.data;

      const options = {
        key: keyId,
        amount,
        currency,
        name: 'TripMate Travel Agency',
        description: `${destinationName} (${bookingRef})`,
        order_id: orderId,
        prefill: {
          name: user?.name || cardHolder,
          email: user?.email || '',
          contact: user?.phone || '7414946357',
        },
        theme: { color: '#2563EB' },
        handler: async (response) => {
          try {
            const verifyRes = await verifyRazorpayPayment({
              bookingId: Number(bookingId),
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              idempotencyKey,
              method: paymentMethod,
            });
            if (verifyRes.data.success) {
              toast.success('Razorpay payment verified! Booking CONFIRMED.');
              navigate('/dashboard?tab=bookings');
            }
          } catch (err) {
            setPaymentError(err.message || 'Razorpay verification failed');
            toast.error(err.message || 'Payment verification failed');
          } finally {
            setIsProcessing(false);
          }
        },
        modal: {
          ondismiss: () => {
            setIsProcessing(false);
            toast('Payment cancelled. Your booking remains PENDING_PAYMENT.', { icon: 'ℹ️' });
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', (resp) => {
        setPaymentError(resp?.error?.description || 'Razorpay payment failed');
        toast.error(resp?.error?.description || 'Payment failed. You can retry.');
        setIsProcessing(false);
      });
      rzp.open();
    } catch (err) {
      setPaymentError(err.message || 'Could not initialize Razorpay');
      toast.error(err.message || 'Razorpay initialization failed');
      setIsProcessing(false);
    }
  };

  const handlePay = async (e) => {
    e.preventDefault();
    if (gatewayConfig.useRazorpay && !simulateFailure) {
      return handleRazorpayCheckout();
    }

    setIsProcessing(true);
    setPaymentError(null);

    try {
      const paymentDetails = {};
      if (paymentMethod === 'UPI') {
        paymentDetails.upiId = upiId;
      } else if (paymentMethod === 'CARD') {
        paymentDetails.cardNumber = cardNumber;
        paymentDetails.cardHolder = cardHolder;
        paymentDetails.cardExpiry = cardExpiry;
      } else {
        paymentDetails.bank = bankName;
      }

      if (simulateFailure) {
        paymentDetails.simulateFailure = true;
      }

      const res = await processPayment({
        bookingId: Number(bookingId),
        method: paymentMethod,
        idempotencyKey,
        paymentDetails,
      });

      if (res.data.success) {
        toast.success('Payment verified! Booking CONFIRMED.');
        navigate('/dashboard?tab=bookings');
      }
    } catch (err) {
      setPaymentError(err.message || 'Payment processing failed');
      toast.error(err.message || 'Payment failed. Please retry.');
      // Keep booking in PENDING_PAYMENT, generate new idempotency key for next try
      setIdempotencyKey(`idemp_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`);
    } finally {
      setIsProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-gray-500 text-sm">Connecting to secure gateway...</p>
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <h2 className="text-xl font-bold text-gray-900">Booking Record Not Found</h2>
        <Link to="/destinations" className="mt-4 inline-block text-blue-600 font-bold text-xs">
          Return to Destinations
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Title */}
      <div>
        <span className="text-emerald-600 font-semibold text-xs tracking-wider uppercase">
          Step 2 of 2: Secure Payment Gateway
        </span>
        <h1 className="text-3xl font-extrabold text-gray-900 mt-1">
          Verify & Complete Payment
        </h1>
        <p className="text-xs text-gray-500 mt-1">
          Booking Reference: <span className="font-mono font-bold text-gray-800">{booking.bookingRef}</span>
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Payment Method Forms (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 border border-gray-100 shadow-sm space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-gray-900">Select Payment Method</h2>
              <span className="text-[11px] text-gray-500">
                Gateway:{' '}
                <strong className={gatewayConfig.useRazorpay ? 'text-emerald-600' : 'text-blue-600'}>
                  {gatewayConfig.useRazorpay
                    ? 'Razorpay Checkout (UPI QR / Card / NetBanking)'
                    : 'Mock Sandbox Gateway'}
                </strong>
              </span>
            </div>
            <div className="flex items-center gap-1 text-[11px] text-gray-500 font-medium">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              <span>PCI-DSS Compliant</span>
            </div>
          </div>

          {/* Methods Tabs */}
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'UPI', label: 'UPI / QR', icon: Smartphone },
              { id: 'CARD', label: 'Card', icon: CreditCard },
              { id: 'NET_BANKING', label: 'Net Banking', icon: Building },
            ].map((m) => {
              const Icon = m.icon;
              const isSelected = paymentMethod === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPaymentMethod(m.id)}
                  className={`py-3 px-2 rounded-2xl border text-center transition-all flex flex-col items-center gap-1.5 ${
                    isSelected
                      ? 'border-blue-600 bg-blue-50 text-blue-900 font-bold shadow-sm'
                      : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isSelected ? 'text-blue-600' : 'text-gray-500'}`} />
                  <span className="text-xs">{m.label}</span>
                </button>
              );
            })}
          </div>

          {paymentError && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">Payment Error: </span>
                {paymentError}
                <span className="block mt-1 text-[11px] text-rose-600">
                  Your booking remains in PENDING_PAYMENT status. You may try again below.
                </span>
              </div>
            </div>
          )}

          <form onSubmit={handlePay} className="space-y-4 pt-1">
            {/* UPI Form */}
            {paymentMethod === 'UPI' && (
              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-700">Virtual Payment Address (VPA / UPI ID)</label>
                  <input
                    type="text"
                    required
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="username@okhdfcbank"
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="p-3 rounded-xl bg-gray-50 border border-gray-100 text-[11px] text-gray-500">
                  Instant notification will be sent to your UPI app (Google Pay, PhonePe, Paytm).
                </div>
              </div>
            )}

            {/* Card Form */}
            {paymentMethod === 'CARD' && (
              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-700">Card Number</label>
                  <input
                    type="text"
                    required
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    placeholder="4532 •••• •••• ••••"
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-700">Cardholder Name</label>
                  <input
                    type="text"
                    required
                    value={cardHolder}
                    onChange={(e) => setCardHolder(e.target.value)}
                    placeholder="Name as printed on card"
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 uppercase"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-700">Expiry (MM/YY)</label>
                    <input
                      type="text"
                      required
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(e.target.value)}
                      placeholder="12/28"
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-700">CVV / CVC</label>
                    <input
                      type="password"
                      maxLength="4"
                      required
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value)}
                      placeholder="•••"
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Net Banking Form */}
            {paymentMethod === 'NET_BANKING' && (
              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-700">Select Bank</label>
                  <select
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                  >
                    <option value="HDFC Bank">HDFC Bank</option>
                    <option value="State Bank of India">State Bank of India (SBI)</option>
                    <option value="ICICI Bank">ICICI Bank</option>
                    <option value="Axis Bank">Axis Bank</option>
                    <option value="Kotak Mahindra Bank">Kotak Mahindra Bank</option>
                  </select>
                </div>
              </div>
            )}

            {/* Test Simulation Mode: Checkbox to simulate failure */}
            <div className="pt-2 border-t border-gray-100">
              <label className="flex items-center gap-2 cursor-pointer text-xs text-gray-600">
                <input
                  type="checkbox"
                  checked={simulateFailure}
                  onChange={(e) => setSimulateFailure(e.target.checked)}
                  className="rounded text-blue-600 focus:ring-blue-500"
                />
                <span className="font-medium text-amber-700">
                  Simulate Bank Decline (Tests retry behavior & booking retention)
                </span>
              </label>
            </div>

            <button
              type="submit"
              disabled={isProcessing}
              className="w-full py-3.5 mt-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-2xl text-sm font-bold shadow-lg shadow-blue-500/20 transition-all flex items-center justify-center gap-2"
            >
              {isProcessing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Verifying with Gateway...
                </>
              ) : (
                <>
                  Pay {formatCurrency(booking.lockedPrice)}
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>

        {/* Right: Locked Order Total (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-3xl p-6 sm:p-7 border border-gray-100 shadow-xl space-y-5">
            <h3 className="font-bold text-gray-900 text-base">Booking Summary</h3>

            <div className="space-y-2 text-xs text-gray-600 divide-y divide-gray-100">
              <div className="flex justify-between py-1.5">
                <span>Destination</span>
                <span className="font-bold text-gray-900">{booking.destination?.name}</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span>Travelers</span>
                <span className="font-medium text-gray-700">{booking.travelerCount} Person(s)</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span>Travel Date</span>
                <span className="font-medium text-gray-700">
                  {new Date(booking.travelDate).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
              </div>
              <div className="flex justify-between py-2 text-sm font-bold text-gray-900">
                <span>Total Amount Due</span>
                <span className="text-2xl font-black text-blue-600">
                  {formatCurrency(booking.lockedPrice)}
                </span>
              </div>
            </div>

            <div className="bg-gray-50 p-3.5 rounded-2xl border border-gray-100 text-[11px] text-gray-500 space-y-1">
              <span className="font-semibold text-gray-700 block">Idempotency Token</span>
              <span className="font-mono text-[10px] text-gray-400 block truncate">
                {idempotencyKey}
              </span>
              <p className="text-[10px] text-gray-400">
                Prevents double charges in case of unexpected network drops or duplicate clicks.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
