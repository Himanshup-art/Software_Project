import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  Calendar,
  Clock,
  MapPin,
  FileDown,
  XCircle,
  Star,
  CheckCircle2,
  AlertCircle,
  Eye,
  Trash2,
  Edit3,
  Bookmark,
  Bell,
  ArrowRight,
} from 'lucide-react';
import { getBookings, cancelBooking } from '../api/bookings';
import { createReview, updateReview, deleteReview } from '../api/reviews';
import { getUserItineraries, downloadPdfUrl } from '../api/itineraries';
import { formatCurrency } from '../utils/formatCurrency';
import { formatDate } from '../utils/formatDate';
import { STATUS_COLORS } from '../utils/constants';
import { useAuth } from '../hooks/useAuth';
import toast from 'react-hot-toast';

export default function Dashboard() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'bookings';

  const [bookings, setBookings] = useState([]);
  const [itineraries, setItineraries] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filter: 'all', 'upcoming', 'past'
  const [timeframe, setTimeframe] = useState('all');

  // Cancel Modal State
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancellingBooking, setCancellingBooking] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [isCancelling, setIsCancelling] = useState(false);

  // Review Modal State
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [reviewBooking, setReviewBooking] = useState(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  useEffect(() => {
    fetchDashboardData();
  }, [timeframe]);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const params = {};
      if (timeframe !== 'all') params.timeframe = timeframe;

      const [bookingsRes, itinsRes] = await Promise.all([
        getBookings(params),
        getUserItineraries(),
      ]);

      setBookings(bookingsRes.data || []);
      setItineraries(itinsRes.data || []);
    } catch (err) {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenCancel = (booking) => {
    setCancellingBooking(booking);
    setCancelReason('');
    setCancelModalOpen(true);
  };

  const handleConfirmCancel = async (e) => {
    e.preventDefault();
    if (!cancelReason.trim()) {
      toast.error('Please enter a cancellation reason');
      return;
    }

    setIsCancelling(true);
    try {
      await cancelBooking(cancellingBooking.id, cancelReason.trim());
      toast.success('Booking cancelled successfully');
      setCancelModalOpen(false);
      fetchDashboardData();
    } catch (err) {
      toast.error(err.message || 'Could not cancel booking');
    } finally {
      setIsCancelling(false);
    }
  };

  const handleOpenReview = (booking) => {
    setReviewBooking(booking);
    if (booking.review) {
      setReviewRating(booking.review.rating);
      setReviewComment(booking.review.comment);
    } else {
      setReviewRating(5);
      setReviewComment('');
    }
    setReviewModalOpen(true);
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!reviewComment.trim()) {
      toast.error('Please enter a review comment');
      return;
    }

    setIsSubmittingReview(true);
    try {
      if (reviewBooking.review) {
        await updateReview(reviewBooking.review.id, {
          rating: reviewRating,
          comment: reviewComment,
        });
        toast.success('Review updated!');
      } else {
        await createReview({
          bookingId: reviewBooking.id,
          rating: reviewRating,
          comment: reviewComment,
        });
        toast.success('Thank you! Review published.');
      }
      setReviewModalOpen(false);
      fetchDashboardData();
    } catch (err) {
      toast.error(err.message || 'Failed to submit review');
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    if (!confirm('Are you sure you want to delete your review?')) return;
    try {
      await deleteReview(reviewId);
      toast.success('Review removed');
      fetchDashboardData();
    } catch (err) {
      toast.error('Could not delete review');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Welcome Bar */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-100 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-blue-600 font-semibold text-xs tracking-wider uppercase">
            Traveler Dashboard
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-gray-900 mt-0.5">
            Welcome, {user?.name || 'Explorer'}
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Manage your active bookings, download itineraries, and track payment receipts.
          </p>
        </div>

        <div className="flex gap-2">
          <Link
            to="/trip-wizard"
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-500/20 transition-all"
          >
            + Plan New Trip
          </Link>
          <Link
            to="/saved"
            className="px-4 py-2 border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 rounded-xl text-xs font-semibold"
          >
            Saved Items
          </Link>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 flex items-center justify-between">
        <div className="flex gap-8">
          <button
            onClick={() => setSearchParams({ tab: 'bookings' })}
            className={`pb-3 text-sm font-bold border-b-2 transition-colors ${
              activeTab === 'bookings'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-800'
            }`}
          >
            My Bookings ({bookings.length})
          </button>
          <button
            onClick={() => setSearchParams({ tab: 'itineraries' })}
            className={`pb-3 text-sm font-bold border-b-2 transition-colors ${
              activeTab === 'itineraries'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-800'
            }`}
          >
            Saved Itineraries ({itineraries.length})
          </button>
        </div>

        {activeTab === 'bookings' && (
          <div className="flex items-center gap-2 pb-2">
            <span className="text-xs text-gray-400">Filter:</span>
            {['all', 'upcoming', 'past'].map((tf) => (
              <button
                key={tf}
                onClick={() => setTimeframe(tf)}
                className={`px-3 py-1 text-xs rounded-full capitalize font-medium ${
                  timeframe === tf
                    ? 'bg-blue-50 text-blue-700 font-bold'
                    : 'text-gray-500 hover:bg-gray-100'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Bookings Tab */}
      {activeTab === 'bookings' && (
        <div className="space-y-4">
          {loading ? (
            <div className="text-center py-16">
              <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              <p className="text-xs text-gray-500">Loading your reservations...</p>
            </div>
          ) : bookings.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-3xl border border-gray-100 space-y-3">
              <Calendar className="w-10 h-10 text-gray-300 mx-auto" />
              <h3 className="text-base font-bold text-gray-800">No bookings in this view</h3>
              <p className="text-xs text-gray-500 max-w-sm mx-auto">
                Ready to take off? Choose a ready-made package or build an AI-assisted custom itinerary!
              </p>
              <Link
                to="/destinations"
                className="mt-2 inline-block px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold"
              >
                Explore Destinations
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {bookings.map((booking) => {
                const statusColor = STATUS_COLORS[booking.status] || 'bg-gray-100 text-gray-700';
                const canCancel = ['PENDING_PAYMENT', 'CONFIRMED'].includes(booking.status);
                const canPay = booking.status === 'PENDING_PAYMENT';
                const isCompleted = booking.status === 'COMPLETED';

                return (
                  <div
                    key={booking.id}
                    className="bg-white rounded-3xl border border-gray-100 p-6 shadow-sm hover:shadow-md transition-shadow space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-black text-gray-900 bg-gray-100 px-2 py-0.5 rounded-md">
                            {booking.bookingRef}
                          </span>
                          <span
                            className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border ${statusColor}`}
                          >
                            {booking.status}
                          </span>
                        </div>
                        <h3 className="text-lg font-black text-gray-900 mt-1">
                          {booking.destination?.name || 'Custom Trip'}
                          {booking.package && ` – ${booking.package.title}`}
                        </h3>
                      </div>

                      <div className="text-right">
                        <span className="text-[10px] text-gray-400 uppercase font-medium block">
                          Locked Amount
                        </span>
                        <span className="text-xl font-black text-blue-600">
                          {formatCurrency(booking.lockedPrice)}
                        </span>
                      </div>
                    </div>

                    {/* Details row */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs text-gray-600">
                      <div>
                        <span className="text-gray-400 block text-[10px]">Travel Date</span>
                        <span className="font-semibold text-gray-900">
                          {formatDate(booking.travelDate)}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-400 block text-[10px]">Travelers</span>
                        <span className="font-semibold text-gray-900">
                          {booking.travelerCount} Person(s)
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-400 block text-[10px]">Room Type</span>
                        <span className="font-semibold text-gray-900 truncate block">
                          {booking.roomType || 'Standard'}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-400 block text-[10px]">Booked On</span>
                        <span className="font-semibold text-gray-900">
                          {formatDate(booking.createdAt)}
                        </span>
                      </div>
                    </div>

                    {/* Status History mini-trail */}
                    {booking.statusHistory?.length > 0 && (
                      <div className="p-3 rounded-xl bg-gray-50 text-[11px] text-gray-600 flex items-center gap-2 overflow-x-auto">
                        <Clock className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                        <span className="font-semibold text-gray-500">History:</span>
                        {booking.statusHistory.map((h, i) => (
                          <span key={i} className="flex items-center gap-1 shrink-0">
                            <span className="font-medium text-gray-700">{h.toStatus}</span>
                            {i < booking.statusHistory.length - 1 && (
                              <ArrowRight className="w-3 h-3 text-gray-300" />
                            )}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Cancellation reason if cancelled */}
                    {booking.status === 'CANCELLED' && booking.cancellationReason && (
                      <div className="p-3 rounded-xl bg-rose-50 border border-rose-100 text-xs text-rose-800">
                        <span className="font-bold">Cancellation Reason: </span>
                        {booking.cancellationReason}
                      </div>
                    )}

                    {/* Review display if completed */}
                    {isCompleted && booking.review && (
                      <div className="p-3.5 rounded-xl bg-amber-50/60 border border-amber-100 text-xs text-amber-900 space-y-1">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1 font-bold text-amber-800">
                            <span>Your Rating: {booking.review.rating} / 5</span>
                            <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleOpenReview(booking)}
                              className="text-blue-600 hover:underline text-[11px] font-semibold flex items-center gap-0.5"
                            >
                              <Edit3 className="w-3 h-3" /> Edit
                            </button>
                            <button
                              onClick={() => handleDeleteReview(booking.review.id)}
                              className="text-rose-600 hover:underline text-[11px] font-semibold flex items-center gap-0.5"
                            >
                              <Trash2 className="w-3 h-3" /> Delete
                            </button>
                          </div>
                        </div>
                        <p className="text-gray-700 italic">"{booking.review.comment}"</p>
                      </div>
                    )}

                    {/* Actions Toolbar */}
                    <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        {canPay && (
                          <Link
                            to={`/payment/${booking.id}`}
                            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-500/20"
                          >
                            Complete Payment
                          </Link>
                        )}

                        {isCompleted && !booking.review && (
                          <button
                            onClick={() => handleOpenReview(booking)}
                            className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold flex items-center gap-1"
                          >
                            <Star className="w-3.5 h-3.5" />
                            Write Review
                          </button>
                        )}

                        {booking.itineraryId && (
                          <a
                            href={downloadPdfUrl(booking.itineraryId)}
                            target="_blank"
                            rel="noreferrer"
                            className="px-3.5 py-2 border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 rounded-xl text-xs font-semibold flex items-center gap-1.5"
                          >
                            <FileDown className="w-3.5 h-3.5 text-blue-600" />
                            Download Itinerary PDF
                          </a>
                        )}
                      </div>

                      {canCancel && (
                        <button
                          onClick={() => handleOpenCancel(booking)}
                          className="px-3.5 py-2 border border-rose-200 text-rose-600 hover:bg-rose-50 rounded-xl text-xs font-semibold transition-colors"
                        >
                          Cancel Booking
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Itineraries Tab */}
      {activeTab === 'itineraries' && (
        <div className="space-y-4">
          {itineraries.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-3xl border border-gray-100 space-y-3">
              <Bookmark className="w-10 h-10 text-gray-300 mx-auto" />
              <h3 className="text-base font-bold text-gray-800">No saved custom itineraries</h3>
              <p className="text-xs text-gray-500 max-w-sm mx-auto">
                Use our AI Trip Wizard to generate and save your own tailored journeys.
              </p>
              <Link
                to="/trip-wizard"
                className="mt-2 inline-block px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold"
              >
                Open Trip Wizard
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {itineraries.map((itin) => (
                <div
                  key={itin.id}
                  className="bg-white rounded-3xl border border-gray-100 p-6 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wider bg-blue-50 px-2 py-0.5 rounded-md">
                      {itin.travelType} · {itin.days?.length || 1} Days
                    </span>
                    <h3 className="font-extrabold text-base text-gray-900">{itin.title}</h3>
                    <p className="text-xs text-gray-500">
                      Destination: {itin.destination?.name || 'Custom'}
                    </p>
                    <span className="text-sm font-black text-gray-900 block pt-1">
                      Estimated Cost: {formatCurrency(itin.totalCost)}
                    </span>
                  </div>

                  <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between">
                    <a
                      href={downloadPdfUrl(itin.id)}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1"
                    >
                      <FileDown className="w-3.5 h-3.5" />
                      Download PDF
                    </a>

                    <Link
                      to={`/booking/custom?dest=${itin.destinationId}&type=${itin.travelType}&days=${itin.days?.length}&total=${itin.totalCost}&title=${encodeURIComponent(itin.title)}`}
                      className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold"
                    >
                      Book Trip
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Cancellation Confirmation Modal */}
      {cancelModalOpen && cancellingBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 space-y-4 shadow-2xl">
            <h3 className="text-lg font-black text-gray-900">Confirm Booking Cancellation</h3>
            <p className="text-xs text-gray-600 leading-relaxed">
              Are you sure you want to cancel booking <span className="font-mono font-bold">{cancellingBooking.bookingRef}</span>? This action updates the booking status to CANCELLED.
            </p>

            <form onSubmit={handleConfirmCancel} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-700">Reason for Cancellation</label>
                <textarea
                  required
                  rows="3"
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="e.g. Schedule conflict, family emergency, destination change"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCancelModalOpen(false)}
                  className="px-4 py-2 border border-gray-200 rounded-xl text-xs font-semibold text-gray-600 hover:bg-gray-50"
                >
                  Keep Booking
                </button>
                <button
                  type="submit"
                  disabled={isCancelling}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold"
                >
                  {isCancelling ? 'Cancelling...' : 'Confirm Cancellation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Review Modal */}
      {reviewModalOpen && reviewBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 space-y-4 shadow-2xl">
            <h3 className="text-lg font-black text-gray-900">
              {reviewBooking.review ? 'Edit Trip Review' : 'Rate & Review Your Experience'}
            </h3>
            <p className="text-xs text-gray-500">
              Trip to <span className="font-bold">{reviewBooking.destination?.name}</span> (Ref: {reviewBooking.bookingRef})
            </p>

            <form onSubmit={handleSubmitReview} className="space-y-4">
              {/* Star Selector */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-700">Your Rating (1 to 5 Stars)</label>
                <div className="flex gap-2 pt-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      className="p-1 hover:scale-110 transition-transform"
                    >
                      <Star
                        className={`w-6 h-6 ${
                          star <= reviewRating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-gray-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-700">Your Feedback</label>
                <textarea
                  required
                  rows="4"
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Tell other travelers about your stay, activities, and overall experience..."
                  className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReviewModalOpen(false)}
                  className="px-4 py-2 border border-gray-200 rounded-xl text-xs font-semibold text-gray-600 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingReview}
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold shadow-md shadow-amber-500/20"
                >
                  {isSubmittingReview ? 'Submitting...' : 'Post Review'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
