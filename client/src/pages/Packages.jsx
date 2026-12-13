import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Clock,
  MapPin,
  Check,
  X,
  SlidersHorizontal,
  ArrowRight,
  Scale,
  Sparkles,
} from 'lucide-react';
import { getPackages } from '../api/packages';
import { formatCurrency } from '../utils/formatCurrency';
import toast from 'react-hot-toast';

export default function Packages() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [minDuration, setMinDuration] = useState('');
  const [maxDuration, setMaxDuration] = useState('');
  const [sort, setSort] = useState('price_asc');
  const [selectedForCompare, setSelectedForCompare] = useState([]);

  const fetchPackagesList = async () => {
    setLoading(true);
    try {
      const params = {};
      if (maxPrice) params.maxPrice = maxPrice;
      if (minDuration) params.minDuration = minDuration;
      if (maxDuration) params.maxDuration = maxDuration;
      if (sort) params.sort = sort;

      const res = await getPackages(params);
      setPackages(res.data.packages || []);
    } catch (err) {
      toast.error('Failed to load packages');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPackagesList();
  }, [sort]);

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    fetchPackagesList();
  };

  const toggleCompare = (pkgId) => {
    if (selectedForCompare.includes(pkgId)) {
      setSelectedForCompare(selectedForCompare.filter((id) => id !== pkgId));
    } else {
      if (selectedForCompare.length >= 3) {
        toast('You can compare at most 3 packages side by side', { icon: '⚠️' });
        return;
      }
      setSelectedForCompare([...selectedForCompare, pkgId]);
    }
  };

  const handleGoToCompare = () => {
    if (selectedForCompare.length < 2) {
      toast('Please select at least 2 packages to compare', { icon: 'ℹ️' });
      return;
    }
    navigate(`/packages/compare?ids=${selectedForCompare.join(',')}`);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 relative">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <span className="text-blue-600 font-semibold text-xs tracking-wider uppercase">
            Turnkey Holidays
          </span>
          <h1 className="text-3xl font-extrabold text-gray-900 mt-1">
            Ready-Made Travel Packages
          </h1>
          <p className="text-sm text-gray-600 mt-1">
            Carefully curated itineraries with guaranteed transparent pricing and customizable components.
          </p>
        </div>

        <Link
          to="/packages/compare"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 text-sm font-semibold shadow-sm transition-all"
        >
          <Scale className="w-4 h-4 text-blue-600" />
          Compare Packages
        </Link>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 mb-8">
        <form onSubmit={handleFilterSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <input
              type="number"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder="Max Price (₹)"
              className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <select
              value={minDuration}
              onChange={(e) => setMinDuration(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            >
              <option value="">Any Duration</option>
              <option value="3">3+ Days</option>
              <option value="5">5+ Days</option>
              <option value="7">7+ Days</option>
            </select>
          </div>

          <div>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            >
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="duration_asc">Duration: Short to Long</option>
              <option value="duration_desc">Duration: Long to Short</option>
            </select>
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 py-2 px-4 rounded-xl bg-blue-600 text-white font-medium text-sm hover:bg-blue-700 transition-colors shadow-sm"
            >
              Filter
            </button>
            {(maxPrice || minDuration) && (
              <button
                type="button"
                onClick={() => {
                  setMaxPrice('');
                  setMinDuration('');
                  fetchPackagesList();
                }}
                className="py-2 px-3 rounded-xl border border-gray-200 text-xs text-gray-600 hover:bg-gray-50"
              >
                Reset
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Packages Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="animate-pulse bg-white rounded-2xl p-5 border border-gray-100">
              <div className="h-4 bg-gray-200 rounded w-1/2 mb-3" />
              <div className="h-6 bg-gray-200 rounded w-3/4 mb-4" />
              <div className="h-16 bg-gray-100 rounded mb-4" />
              <div className="h-8 bg-gray-200 rounded" />
            </div>
          ))}
        </div>
      ) : packages.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-gray-100">
          <Clock className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-gray-800">No packages match criteria</h3>
          <p className="text-sm text-gray-500 mt-1 max-w-sm mx-auto">
            Try expanding your price range or explore custom itinerary building.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {packages.map((pkg) => {
            const isComparing = selectedForCompare.includes(pkg.id);
            const inclusions = Array.isArray(pkg.inclusions) ? pkg.inclusions : [];
            const exclusions = Array.isArray(pkg.exclusions) ? pkg.exclusions : [];

            return (
              <div
                key={pkg.id}
                className={`bg-white rounded-2xl border transition-all duration-200 flex flex-col justify-between overflow-hidden shadow-sm hover:shadow-lg ${
                  isComparing ? 'ring-2 ring-blue-500 border-blue-400' : 'border-gray-100'
                }`}
              >
                <div className="p-6">
                  {/* Top tags & Compare toggle */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="flex items-center gap-1 text-xs text-blue-600 font-bold bg-blue-50 px-2.5 py-1 rounded-full">
                      <MapPin className="w-3.5 h-3.5" />
                      {pkg.destination?.name || 'Destination'}
                    </span>

                    <button
                      type="button"
                      onClick={() => toggleCompare(pkg.id)}
                      className={`text-xs font-semibold px-2.5 py-1 rounded-full border transition-colors flex items-center gap-1 ${
                        isComparing
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      <Scale className="w-3 h-3" />
                      {isComparing ? 'Comparing' : 'Compare'}
                    </button>
                  </div>

                  <h3 className="font-extrabold text-gray-900 text-xl leading-snug hover:text-blue-600 transition-colors">
                    <Link to={`/packages/${pkg.slug}`}>{pkg.title}</Link>
                  </h3>

                  <div className="flex items-center gap-2 text-xs text-gray-500 mt-1.5 font-medium">
                    <Clock className="w-3.5 h-3.5 text-blue-500" />
                    <span>
                      {pkg.duration} Days / {pkg.duration - 1} Nights
                    </span>
                  </div>

                  <p className="text-xs text-gray-600 mt-3 line-clamp-2 leading-relaxed">
                    {pkg.description}
                  </p>

                  {/* Inclusions preview */}
                  <div className="mt-4 pt-3 border-t border-gray-50 space-y-1.5">
                    <span className="text-[11px] font-bold text-gray-700 block uppercase tracking-wider">
                      Inclusions
                    </span>
                    <ul className="space-y-1">
                      {inclusions.slice(0, 3).map((inc, i) => (
                        <li key={i} className="text-xs text-gray-600 flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          <span className="truncate">{inc}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Footer price & CTA */}
                <div className="px-6 py-4 bg-gray-50/80 border-t border-gray-100 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-gray-400 block uppercase tracking-wider">
                      Starting price (estimate)
                    </span>
                    <div className="flex items-baseline gap-2">
                      <span className="text-xl font-black text-gray-900">
                        {formatCurrency(pkg.finalPrice || pkg.basePrice)}
                      </span>
                      {pkg.discountPercent > 0 && (
                        <span className="text-xs text-gray-400 line-through">
                          {formatCurrency(pkg.basePrice)}
                        </span>
                      )}
                    </div>
                  </div>

                  <Link
                    to={`/packages/${pkg.slug}`}
                    className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-500/20 transition-all hover:scale-105"
                  >
                    Customize
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Floating Comparison Tray */}
      {selectedForCompare.length > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-gray-900 text-white px-6 py-3.5 rounded-2xl shadow-2xl flex items-center gap-5 border border-gray-800 animate-in slide-in-from-bottom-5">
          <div className="flex items-center gap-2">
            <Scale className="w-5 h-5 text-blue-400" />
            <span className="text-sm font-semibold">
              {selectedForCompare.length} package{selectedForCompare.length > 1 ? 's' : ''} selected
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleGoToCompare}
              disabled={selectedForCompare.length < 2}
              className="px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-bold transition-all"
            >
              Compare Side by Side
            </button>
            <button
              onClick={() => setSelectedForCompare([])}
              className="text-xs text-gray-400 hover:text-white"
            >
              Clear
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
