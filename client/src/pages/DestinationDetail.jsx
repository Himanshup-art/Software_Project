import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  MapPin,
  Star,
  Heart,
  Calendar,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Compass,
  Megaphone,
} from 'lucide-react';
import { getDestinationBySlug } from '../api/destinations';
import { getPublicGuideUpdates } from '../api/guide';
import { toggleSavedItem } from '../api/savedItems';
import { formatCurrency } from '../utils/formatCurrency';
import { useAuth } from '../hooks/useAuth';
import toast from 'react-hot-toast';

export default function DestinationDetail() {
  const { slug } = useParams();
  const { isAuthenticated } = useAuth();

  const [destination, setDestination] = useState(null);
  const [guideUpdates, setGuideUpdates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => {
    fetchDetail();
  }, [slug]);

  const fetchDetail = async () => {
    setLoading(true);
    try {
      const res = await getDestinationBySlug(slug);
      setDestination(res.data);
      setIsSaved(res.data.isSaved);
      if (res.data?.id) {
        const updRes = await getPublicGuideUpdates({ destinationId: res.data.id });
        setGuideUpdates(updRes.data || []);
      }
    } catch (err) {
      toast.error('Destination not found');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleSave = async () => {
    if (!isAuthenticated) {
      toast('Please log in to save destination', { icon: '🔒' });
      return;
    }
    try {
      const res = await toggleSavedItem({
        type: 'DESTINATION',
        destinationId: destination.id,
      });
      setIsSaved(res.data.saved);
      toast.success(res.data.saved ? 'Saved to favorites' : 'Removed from saved');
    } catch (err) {
      toast.error('Failed to update saved status');
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
        <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-gray-500 font-medium">Loading destination wonders...</p>
      </div>
    );
  }

  if (!destination) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h2 className="text-2xl font-bold text-gray-900">Destination Not Found</h2>
        <p className="text-gray-500 mt-2">The destination you are looking for does not exist or has been archived.</p>
        <Link to="/destinations" className="mt-6 inline-block px-5 py-2.5 bg-blue-600 text-white font-semibold rounded-xl text-sm">
          Browse Destinations
        </Link>
      </div>
    );
  }

  const attractions = Array.isArray(destination.attractions) ? destination.attractions : [];
  const packages = Array.isArray(destination.packages) ? destination.packages : [];
  const reviews = Array.isArray(destination.reviews) ? destination.reviews : [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      {/* Hero Banner */}
      <div className="relative rounded-3xl overflow-hidden shadow-xl min-h-[420px] flex items-end">
        <img
          src={destination.image}
          alt={destination.name}
          className="absolute inset-0 w-full h-full object-cover"
          onError={(e) => {
            e.target.src = 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80';
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-gray-950/90 via-gray-900/40 to-black/20" />

        <div className="relative z-10 p-6 sm:p-10 w-full flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <span className="bg-blue-600 text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                {destination.region}
              </span>
              <div className="flex items-center gap-1 bg-black/40 backdrop-blur-md px-3 py-1 rounded-full text-amber-400 text-xs font-bold">
                <Star className="w-3.5 h-3.5 fill-amber-400" />
                <span>{destination.rating ? destination.rating.toFixed(1) : 'New'} ({destination.reviewCount || reviews.length} reviews)</span>
              </div>
              {destination.weather && (
                <div className="flex items-center gap-1.5 bg-white/20 backdrop-blur-md text-white text-xs px-3 py-1 rounded-full">
                  <span>{destination.weather.icon}</span>
                  <span>{destination.weather.temp}°C</span>
                  <span className="opacity-80">· {destination.weather.condition}</span>
                </div>
              )}
            </div>

            <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
              {destination.name}
            </h1>
            <p className="text-gray-200 text-sm flex items-center gap-1.5 font-medium">
              <MapPin className="w-4 h-4 text-blue-400" />
              {destination.country}
            </p>
          </div>

          {/* Action CTAs */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={handleToggleSave}
              className="p-3 rounded-2xl bg-white/20 hover:bg-white/30 backdrop-blur-md text-white transition-all shadow-md"
              aria-label="Save Destination"
            >
              <Heart className={`w-5 h-5 ${isSaved ? 'fill-rose-500 text-rose-500' : 'text-white'}`} />
            </button>
            <Link
              to={`/trip-wizard?dest=${destination.id}`}
              className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm shadow-lg shadow-blue-500/30 transition-all hover:scale-105"
            >
              <Sparkles className="w-4 h-4" />
              Build AI Itinerary
            </Link>
          </div>
        </div>
      </div>

      {/* Main Grid: Description + Sights + Weather */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          {/* About */}
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-gray-100 shadow-sm">
            <h2 className="text-xl font-bold text-gray-900 mb-3">About {destination.name}</h2>
            <p className="text-gray-600 text-sm sm:text-base leading-relaxed whitespace-pre-line">
              {destination.description}
            </p>
          </div>

          {/* Key Attractions */}
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-gray-100 shadow-sm">
            <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
              <Compass className="w-5 h-5 text-blue-600" />
              Signature Highlights & Attractions
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {attractions.map((attraction, i) => (
                <div
                  key={i}
                  className="flex items-center gap-3 p-3.5 rounded-xl bg-gray-50 border border-gray-100 text-sm text-gray-800 font-medium"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>{attraction}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Ready-Made Packages */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  Ready-Made Travel Packages for {destination.name}
                </h2>
                <p className="text-xs text-gray-500">All packages are customizable to your personal preferences</p>
              </div>
            </div>

            {packages.length === 0 ? (
              <div className="p-8 text-center bg-white rounded-2xl border border-gray-100 text-gray-400 text-sm">
                No ready-made packages currently listed for this destination. You can build a customized itinerary using our AI Wizard!
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {packages.map((pkg) => (
                  <div
                    key={pkg.id}
                    className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-bold text-base text-gray-900">{pkg.title}</h3>
                        {pkg.discountPercent > 0 && (
                          <span className="bg-emerald-50 text-emerald-700 text-[10px] font-extrabold px-2 py-0.5 rounded-md">
                            {pkg.discountPercent}% OFF
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 mt-1 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-blue-500" />
                        {pkg.duration} Days / {pkg.duration - 1} Nights
                      </p>
                      <p className="text-xs text-gray-600 mt-2 line-clamp-2">{pkg.description}</p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between">
                      <div>
                        <span className="text-[10px] text-gray-400 block uppercase">Estimated price</span>
                        <span className="text-lg font-black text-blue-600">
                          {formatCurrency(pkg.basePrice)}
                        </span>
                      </div>
                      <Link
                        to={`/packages/${pkg.slug}`}
                        className="flex items-center gap-1 px-3 py-1.5 bg-blue-50 text-blue-600 font-semibold rounded-xl text-xs hover:bg-blue-600 hover:text-white transition-colors"
                      >
                        Customize & Book
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Sidebar: Quick Specs & Trip Planning Box */}
        <div className="space-y-6">
          <div className="bg-gradient-to-br from-blue-50 to-indigo-50/50 rounded-2xl p-6 border border-blue-100 shadow-sm space-y-4">
            <h3 className="font-bold text-gray-900 text-lg flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-blue-600" />
              Smart Planning Assistant
            </h3>
            <p className="text-xs text-gray-600 leading-relaxed">
              Don't want a fixed package? Our Smart Travel Planner dynamically creates a day-wise itinerary with stay, transit, and activities matching your exact budget and travel style (Solo, Couple, or Group).
            </p>
            <div className="pt-2">
              <Link
                to={`/trip-wizard?dest=${destination.id}`}
                className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-md shadow-blue-500/20 transition-all"
              >
                Launch AI Planner for {destination.name}
              </Link>
            </div>
            <div className="pt-1">
              <Link
                to={`/budget-planner?dest=${destination.id}`}
                className="w-full py-2 px-4 rounded-xl border border-blue-200 bg-white hover:bg-blue-50 text-blue-700 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors"
              >
                Calculate Group Split & Budget
              </Link>
            </div>
          </div>

          {/* Live Tour Guide Local Updates */}
          {guideUpdates.length > 0 && (
            <div className="bg-white rounded-2xl p-6 border border-amber-200 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-gray-900 text-base flex items-center gap-2">
                  <Megaphone className="w-4 h-4 text-amber-500" />
                  Live Tour Guide Advisories
                </h3>
                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-amber-50 text-amber-700">
                  Agency Verified
                </span>
              </div>
              <div className="space-y-2.5">
                {guideUpdates.map((u) => (
                  <div key={u.id} className="p-3 rounded-xl bg-amber-50/50 border border-amber-100 text-xs space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-gray-900">{u.title}</span>
                      <span className="text-[10px] font-semibold text-amber-700">
                        {u.updateType.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="text-gray-600">{u.message}</p>
                    <span className="text-[10px] text-gray-400 block">
                      Posted by {u.guide?.name || 'Agency Tour Guide'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Verified Traveler Reviews */}
          <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-gray-900 text-base">Traveler Reviews</h3>
              <span className="text-xs text-gray-500 font-medium">Verified Bookings</span>
            </div>

            {reviews.length === 0 ? (
              <p className="text-xs text-gray-400 py-4 text-center">
                No reviews yet for this destination. Be the first explorer to review after completing your journey!
              </p>
            ) : (
              <div className="space-y-3">
                {reviews.slice(0, 4).map((r) => (
                  <div key={r.id} className="p-3 bg-gray-50 rounded-xl space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-xs text-gray-900">
                        {r.user?.name || 'Explorer'}
                      </span>
                      <div className="flex items-center text-amber-500 text-xs">
                        {[...Array(5)].map((_, idx) => (
                          <Star
                            key={idx}
                            className={`w-3 h-3 ${
                              idx < r.rating ? 'fill-amber-400 text-amber-400' : 'text-gray-300'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    <p className="text-xs text-gray-600 leading-normal">{r.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
