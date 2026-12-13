import { useState, useEffect } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  Calendar,
  Users,
  MapPin,
  Clock,
  ArrowRight,
  Plus,
  Trash2,
  Lock,
} from 'lucide-react';
import { getPackageBySlug, getPackages } from '../api/packages';
import { createBooking } from '../api/bookings';
import { getDestinations } from '../api/destinations';
import { formatCurrency } from '../utils/formatCurrency';
import { ROOM_TYPES } from '../utils/constants';
import { useAuth } from '../hooks/useAuth';
import toast from 'react-hot-toast';

export default function Booking() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const isCustom = id === 'custom' || searchParams.get('custom') === '1';
  const customTotal = Number(searchParams.get('total')) || 45000;
  const customDays = Number(searchParams.get('days')) || 3;
  const customTravelers = Number(searchParams.get('travelers')) || 1;
  const customDestId = searchParams.get('dest');
  const customTitle = searchParams.get('title') || 'Personalized Trip';

  const [loading, setLoading] = useState(true);
  const [pkg, setPkg] = useState(null);
  const [destination, setDestination] = useState(null);

  // Form Fields
  const [travelDate, setTravelDate] = useState('');
  const [returnDate, setReturnDate] = useState('');
  const [travelerCount, setTravelerCount] = useState(customTravelers || 1);
  const [roomType, setRoomType] = useState(ROOM_TYPES[0]);
  const [travelers, setTravelers] = useState([
    { name: user?.name || '', age: 28, gender: 'Male', idType: 'Passport', idNumber: '' },
  ]);

  const [isSubmitting, setIsSubmitting] = useState(false);

  // Set minimum travel date to tomorrow
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const minDateString = tomorrow.toISOString().split('T')[0];

  useEffect(() => {
    loadBookingSource();
  }, [id]);

  const loadBookingSource = async () => {
    setLoading(true);
    try {
      if (isCustom) {
        if (customDestId) {
          const res = await getDestinations();
          const found = (res.data.destinations || []).find((d) => d.id === Number(customDestId));
          setDestination(found);
        }
      } else {
        // ID could be numeric ID or slug
        const res = await getPackages({ limit: 50 });
        const found = (res.data.packages || []).find((p) => p.id === Number(id) || p.slug === id);
        if (found) {
          setPkg(found);
          setDestination(found.destination);
          setTravelerCount(1);
        }
      }
    } catch (err) {
      toast.error('Failed to load booking details');
    } finally {
      setLoading(false);
    }
  };

  const handleTravelerCountChange = (count) => {
    const num = Math.max(1, Number(count) || 1);
    setTravelerCount(num);

    const updated = [...travelers];
    while (updated.length < num) {
      updated.push({
        name: '',
        age: 25,
        gender: 'Other',
        idType: 'Passport',
        idNumber: '',
      });
    }
    while (updated.length > num) {
      updated.pop();
    }
    setTravelers(updated);
  };

  const handleTravelerFieldChange = (index, field, value) => {
    const updated = [...travelers];
    updated[index] = { ...updated[index], [field]: value };
    setTravelers(updated);
  };

  const calculateTotalPrice = () => {
    if (isCustom) {
      return customTotal;
    }
    const unitPrice = pkg ? (pkg.finalPrice || pkg.basePrice) : 30000;
    return unitPrice * travelerCount;
  };

  const handleSubmitBooking = async (e) => {
    e.preventDefault();

    if (!travelDate) {
      toast.error('Please choose a valid departure travel date');
      return;
    }

    const selectedDate = new Date(travelDate);
    const now = new Date();
    now.setHours(0, 0, 0, 0);

    if (selectedDate < now) {
      toast.error('Travel date must be in the future');
      return;
    }

    for (let i = 0; i < travelers.length; i++) {
      if (!travelers[i].name.trim()) {
        toast.error(`Please provide name for Traveler #${i + 1}`);
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const totalPrice = calculateTotalPrice();

      const payload = {
        packageId: pkg ? pkg.id : undefined,
        destinationId: destination ? destination.id : undefined,
        travelType: travelerCount > 2 ? 'GROUP' : travelerCount === 2 ? 'COUPLE' : 'SOLO',
        travelDate,
        returnDate: returnDate || undefined,
        travelerCount,
        roomType,
        totalPrice,
        travelers,
      };

      const res = await createBooking(payload);
      toast.success('Booking initiated! Proceeding to secure payment.');
      navigate(`/payment/${res.data.id}`);
    } catch (err) {
      toast.error(err.message || 'Failed to initialize booking');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-gray-500 text-sm">Preparing checkout...</p>
      </div>
    );
  }

  const finalTotal = calculateTotalPrice();

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Title */}
      <div>
        <span className="text-blue-600 font-semibold text-xs tracking-wider uppercase">
          Step 1 of 2: Secure Reservation
        </span>
        <h1 className="text-3xl font-extrabold text-gray-900 mt-1">
          Complete Your Travel Booking
        </h1>
        <p className="text-xs text-gray-500 mt-1">
          Provide traveler identification and travel dates. Your price is locked at this stage.
        </p>
      </div>

      <form onSubmit={handleSubmitBooking} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Form: Details (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Trip Summary Card */}
          <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-3">
            <h3 className="font-bold text-gray-900 text-base">Selected Package / Itinerary</h3>
            <div className="flex items-center justify-between">
              <div>
                <span className="font-extrabold text-base text-gray-900 block">
                  {pkg ? pkg.title : customTitle}
                </span>
                <span className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
                  <MapPin className="w-3.5 h-3.5 text-blue-600" />
                  {destination?.name || 'Selected Destination'}, {destination?.country}
                </span>
              </div>
              <span className="text-xs font-semibold px-3 py-1 bg-blue-50 text-blue-700 rounded-full">
                {pkg ? `${pkg.duration} Days` : `${customDays} Days`}
              </span>
            </div>
          </div>

          {/* Dates & Logistics */}
          <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-4">
            <h3 className="font-bold text-gray-900 text-base">Travel Dates & Room Selection</h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700 block">
                  Departure Date (Future dates only)
                </label>
                <input
                  type="date"
                  min={minDateString}
                  required
                  value={travelDate}
                  onChange={(e) => setTravelDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700 block">
                  Return Date (Optional)
                </label>
                <input
                  type="date"
                  min={travelDate || minDateString}
                  value={returnDate}
                  onChange={(e) => setReturnDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700 block">Traveler Count</label>
                <select
                  value={travelerCount}
                  onChange={(e) => handleTravelerCountChange(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                >
                  {[1, 2, 3, 4, 5, 6, 8, 10].map((num) => (
                    <option key={num} value={num}>
                      {num} Traveler{num > 1 ? 's' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700 block">Preferred Room Type</label>
                <select
                  value={roomType}
                  onChange={(e) => setRoomType(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                >
                  {ROOM_TYPES.map((rt) => (
                    <option key={rt} value={rt}>
                      {rt}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Traveler Details Form */}
          <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-4">
            <h3 className="font-bold text-gray-900 text-base">Traveler Identification</h3>

            <div className="space-y-4">
              {travelers.map((t, index) => (
                <div key={index} className="p-4 rounded-2xl bg-gray-50 border border-gray-100 space-y-3">
                  <span className="text-xs font-extrabold text-blue-600 uppercase tracking-wider block">
                    Traveler #{index + 1} {index === 0 && '(Lead Passenger)'}
                  </span>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2 space-y-1">
                      <label className="text-[11px] font-semibold text-gray-600">Full Name</label>
                      <input
                        type="text"
                        required
                        value={t.name}
                        onChange={(e) => handleTravelerFieldChange(index, 'name', e.target.value)}
                        placeholder="As shown on Government ID"
                        className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-gray-600">Age</label>
                      <input
                        type="number"
                        min="1"
                        max="100"
                        required
                        value={t.age}
                        onChange={(e) => handleTravelerFieldChange(index, 'age', e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-gray-600">Gender</label>
                      <select
                        value={t.gender}
                        onChange={(e) => handleTravelerFieldChange(index, 'gender', e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-gray-600">ID Document Type</label>
                      <select
                        value={t.idType}
                        onChange={(e) => handleTravelerFieldChange(index, 'idType', e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                      >
                        <option value="Passport">Passport</option>
                        <option value="Aadhaar">Aadhaar Card</option>
                        <option value="Driving License">Driving License</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-gray-600">ID / Doc Number</label>
                      <input
                        type="text"
                        value={t.idNumber}
                        onChange={(e) => handleTravelerFieldChange(index, 'idNumber', e.target.value)}
                        placeholder="e.g. Z1234567"
                        className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Summary & Confirm (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          <div className="sticky top-24 bg-white rounded-3xl p-6 sm:p-8 border border-gray-100 shadow-xl space-y-5">
            <h3 className="font-bold text-gray-900 text-lg">Price Lock Guarantee</h3>

            <div className="space-y-2.5 text-xs text-gray-600 divide-y divide-gray-100">
              <div className="flex justify-between py-1.5">
                <span>Total Travelers</span>
                <span className="font-bold text-gray-900">{travelerCount} Person(s)</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span>Room Configuration</span>
                <span className="font-medium text-gray-700">{roomType}</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span>Taxes & Service Surcharges</span>
                <span className="text-emerald-600 font-bold">Included</span>
              </div>
              <div className="flex justify-between py-2 text-sm font-bold text-gray-900">
                <span>Final Locked Price</span>
                <span className="text-2xl font-black text-blue-600">
                  {formatCurrency(finalTotal)}
                </span>
              </div>
            </div>

            <div className="bg-emerald-50 p-3.5 rounded-2xl border border-emerald-200 text-xs text-emerald-900 flex items-start gap-2">
              <Lock className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold block">Rate Locked</span>
                <span className="text-[11px] text-emerald-700">
                  This exact amount will be passed to the payment gateway. No hidden charges.
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-2xl text-sm font-bold shadow-lg shadow-blue-500/20 transition-all hover:scale-[1.02] flex items-center justify-center gap-2"
            >
              {isSubmitting ? 'Creating Reservation...' : 'Proceed to Payment'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
