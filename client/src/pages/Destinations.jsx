import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, MapPin, Star, Heart, SlidersHorizontal, ArrowUpDown, Sparkles } from 'lucide-react';
import { getDestinations } from '../api/destinations';
import { toggleSavedItem } from '../api/savedItems';
import { formatCurrency } from '../utils/formatCurrency';
import { useAuth } from '../hooks/useAuth';
import toast from 'react-hot-toast';

export default function Destinations() {
  const { isAuthenticated } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [region, setRegion] = useState(searchParams.get('region') || 'all');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [minRating, setMinRating] = useState('');
  const [savedIds, setSavedIds] = useState(new Set());

  const regions = [
    { id: 'all', label: 'All Regions' },
    { id: 'India', label: 'India' },
    { id: 'Asia', label: 'Asia' },
    { id: 'Europe', label: 'Europe' },
    { id: 'Middle East', label: 'Middle East' },
  ];

  const fetchDestinationsList = async () => {
    setLoading(true);
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (region && region !== 'all') params.region = region;
      if (maxPrice) params.maxPrice = maxPrice;
      if (minRating) params.minRating = minRating;

      const res = await getDestinations(params);
      setDestinations(res.data.destinations || []);

      const saved = new Set();
      (res.data.destinations || []).forEach((d) => {
        if (d.isSaved) saved.add(d.id);
      });
      setSavedIds(saved);
    } catch (err) {
      toast.error('Failed to load destinations');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDestinationsList();
  }, [region, minRating]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchDestinationsList();
  };

  const handleToggleSave = async (e, destinationId) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      toast('Please log in to save destinations', { icon: '🔒' });
      return;
    }
    try {
      const res = await toggleSavedItem({ type: 'DESTINATION', destinationId });
      const newSaved = new Set(savedIds);
      if (res.data.saved) {
        newSaved.add(destinationId);
        toast.success('Destination saved to your favorites');
      } else {
        newSaved.delete(destinationId);
        toast.success('Removed from saved');
      }
      setSavedIds(newSaved);
    } catch (err) {
      toast.error('Could not save destination');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <span className="text-blue-600 font-semibold text-xs tracking-wider uppercase">
            Curated Escapes
          </span>
          <h1 className="text-3xl font-extrabold text-gray-900 mt-1">
            Explore World Destinations
          </h1>
          <p className="text-sm text-gray-600 mt-1">
            Find the perfect backdrop for your solo, couple, or group holiday with real-time estimates.
          </p>
        </div>

        <Link
          to="/trip-wizard"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-sm font-semibold shadow-md shadow-blue-500/20 hover:scale-[1.02] transition-all"
        >
          <Sparkles className="w-4 h-4" />
          Plan with AI Wizard
        </Link>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 mb-8">
        <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Search text */}
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search destination, country, sights..."
              className="w-full pl-10 pr-3 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Region filter */}
          <div>
            <select
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            >
              {regions.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          {/* Max Budget filter */}
          <div>
            <input
              type="number"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder="Max Starting Price (₹)"
              className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Search Button */}
          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 py-2 px-4 rounded-xl bg-blue-600 text-white font-medium text-sm hover:bg-blue-700 transition-colors shadow-sm"
            >
              Filter
            </button>
            {(search || region !== 'all' || maxPrice || minRating) && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setRegion('all');
                  setMaxPrice('');
                  setMinRating('');
                }}
                className="py-2 px-3 rounded-xl border border-gray-200 text-xs text-gray-600 hover:bg-gray-50"
              >
                Reset
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Grid of Destinations */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="animate-pulse bg-white rounded-2xl p-4 border border-gray-100">
              <div className="h-48 bg-gray-200 rounded-xl mb-4" />
              <div className="h-4 bg-gray-200 rounded w-3/4 mb-2" />
              <div className="h-3 bg-gray-100 rounded w-1/2" />
            </div>
          ))}
        </div>
      ) : destinations.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-gray-100">
          <MapPin className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-gray-800">No destinations found</h3>
          <p className="text-sm text-gray-500 mt-1 max-w-sm mx-auto">
            Try adjusting your search filters or browse all regions.
          </p>
          <button
            onClick={() => {
              setSearch('');
              setRegion('all');
              setMaxPrice('');
              fetchDestinationsList();
            }}
            className="mt-4 px-4 py-2 bg-blue-50 text-blue-600 font-semibold rounded-xl text-sm hover:bg-blue-100"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {destinations.map((dest) => (
            <div
              key={dest.id}
              className="group bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col"
            >
              {/* Image & Badges */}
              <div className="relative h-48 overflow-hidden bg-gray-100">
                <img
                  src={dest.image}
                  alt={dest.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  onError={(e) => {
                    e.target.src = 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=600&q=80';
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

                {/* Region Tag */}
                <span className="absolute top-3 left-3 bg-white/90 backdrop-blur-md text-gray-800 text-[11px] font-bold px-2.5 py-1 rounded-full shadow-sm">
                  {dest.region}
                </span>

                {/* Save Heart Button */}
                <button
                  onClick={(e) => handleToggleSave(e, dest.id)}
                  className="absolute top-3 right-3 p-2 rounded-full bg-white/90 backdrop-blur-md text-gray-600 hover:text-rose-500 transition-colors shadow-sm"
                  aria-label="Save destination"
                >
                  <Heart
                    className={`w-4 h-4 ${
                      savedIds.has(dest.id)
                        ? 'fill-rose-500 text-rose-500'
                        : 'text-gray-600'
                    }`}
                  />
                </button>

                {/* Weather Pill */}
                {dest.weather && (
                  <div className="absolute bottom-3 left-3 flex items-center gap-1.5 text-white text-xs bg-black/40 backdrop-blur-md px-2.5 py-0.5 rounded-full">
                    <span>{dest.weather.icon}</span>
                    <span>{dest.weather.temp}°C</span>
                    <span className="opacity-80">· {dest.weather.condition}</span>
                  </div>
                )}
              </div>

              {/* Content */}
              <div className="p-4 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-bold text-gray-900 text-lg leading-snug group-hover:text-blue-600 transition-colors">
                      {dest.name}
                    </h3>
                    <div className="flex items-center gap-1 text-xs font-semibold text-amber-500 shrink-0">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      <span>{dest.rating ? dest.rating.toFixed(1) : 'New'}</span>
                    </div>
                  </div>

                  <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3 h-3 text-gray-400" />
                    {dest.country}
                  </p>

                  <p className="text-xs text-gray-600 mt-2 line-clamp-2 leading-relaxed">
                    {dest.description}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-gray-400 block uppercase tracking-wider">
                      Starts from
                    </span>
                    <span className="text-base font-extrabold text-blue-600">
                      {formatCurrency(dest.startingPrice)}
                    </span>
                  </div>

                  <Link
                    to={`/destinations/${dest.slug}`}
                    className="px-3.5 py-1.5 rounded-xl bg-blue-50 text-blue-600 text-xs font-bold hover:bg-blue-600 hover:text-white transition-all shadow-sm"
                  >
                    View Details
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
