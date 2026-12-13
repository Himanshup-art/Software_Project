import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Clock,
  MapPin,
  Check,
  X,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  HelpCircle,
  Plus,
  Minus,
  Settings2,
} from 'lucide-react';
import { getPackageBySlug, customizePackage } from '../api/packages';
import { formatCurrency } from '../utils/formatCurrency';
import toast from 'react-hot-toast';

export default function PackageDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();

  const [pkg, setPkg] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedOptions, setSelectedOptions] = useState({});
  const [customBreakdown, setCustomBreakdown] = useState(null);

  useEffect(() => {
    fetchPackage();
  }, [slug]);

  const fetchPackage = async () => {
    setLoading(true);
    try {
      const res = await getPackageBySlug(slug);
      setPkg(res.data);

      // Initialize selected options with defaults
      const initialOptions = {};
      (res.data.components || []).forEach((c) => {
        const options = Array.isArray(c.options) ? c.options : [];
        const defaultOpt = options.find((o) => o.isDefault) || options[0];
        if (defaultOpt) {
          initialOptions[c.id] = defaultOpt.id;
        }
      });
      setSelectedOptions(initialOptions);

      // Initial customize calculate
      const custRes = await customizePackage(res.data.id, initialOptions);
      setCustomBreakdown(custRes.data);
    } catch (err) {
      toast.error('Package not found');
    } finally {
      setLoading(false);
    }
  };

  const handleOptionChange = async (componentId, optionId) => {
    const updatedOptions = { ...selectedOptions, [componentId]: optionId };
    setSelectedOptions(updatedOptions);

    try {
      const custRes = await customizePackage(pkg.id, updatedOptions);
      setCustomBreakdown(custRes.data);
    } catch (err) {
      // ignore
    }
  };

  const handleProceedToBooking = () => {
    const price = customBreakdown?.customizedTotal || pkg.finalPrice || pkg.basePrice;
    navigate(`/booking/${pkg.id}?total=${price}&custom=1`);
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
        <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-gray-500 font-medium">Loading package configurations...</p>
      </div>
    );
  }

  if (!pkg) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h2 className="text-2xl font-bold text-gray-900">Package Not Found</h2>
        <Link to="/packages" className="mt-6 inline-block px-5 py-2.5 bg-blue-600 text-white font-semibold rounded-xl text-sm">
          Browse Packages
        </Link>
      </div>
    );
  }

  const inclusions = Array.isArray(pkg.inclusions) ? pkg.inclusions : [];
  const exclusions = Array.isArray(pkg.exclusions) ? pkg.exclusions : [];
  const components = Array.isArray(pkg.components) ? pkg.components : [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      {/* Header section */}
      <div className="bg-white rounded-3xl p-6 sm:p-10 border border-gray-100 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1 text-xs font-bold text-blue-600 bg-blue-50 px-3 py-1 rounded-full">
              <MapPin className="w-3.5 h-3.5" />
              {pkg.destination?.name || 'Destination'}
            </span>
            <span className="flex items-center gap-1 text-xs font-semibold text-gray-600 bg-gray-100 px-3 py-1 rounded-full">
              <Clock className="w-3.5 h-3.5 text-blue-500" />
              {pkg.duration} Days / {pkg.duration - 1} Nights
            </span>
            {pkg.discountPercent > 0 && (
              <span className="text-xs font-extrabold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                {pkg.discountPercent}% DISCOUNT
              </span>
            )}
          </div>

          <h1 className="text-2xl sm:text-4xl font-extrabold text-gray-900 tracking-tight">
            {pkg.title}
          </h1>
          <p className="text-sm text-gray-600 max-w-2xl leading-relaxed">{pkg.description}</p>
        </div>

        {/* Pricing badge */}
        <div className="bg-gray-50 p-6 rounded-2xl border border-gray-100 text-right shrink-0">
          <span className="text-[11px] text-gray-400 block uppercase font-medium">
            Customized Total (estimate)
          </span>
          <div className="text-3xl font-black text-blue-600 mt-0.5">
            {formatCurrency(customBreakdown?.customizedTotal ?? pkg.finalPrice)}
          </div>
          {customBreakdown && customBreakdown.priceDifference !== 0 && (
            <span
              className={`text-xs font-bold block mt-1 ${
                customBreakdown.priceDifference > 0 ? 'text-amber-600' : 'text-emerald-600'
              }`}
            >
              {customBreakdown.priceDifference > 0 ? '+' : ''}
              {formatCurrency(customBreakdown.priceDifference)} from base
            </span>
          )}
        </div>
      </div>

      {/* Main Grid: Customizer on Left, Inclusions & Summary on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: Customization Options */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-gray-100 shadow-sm space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                  <Settings2 className="w-5 h-5 text-blue-600" />
                  Customize Package Components
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Swap stays, transit, or activities. Price updates instantly.
                </p>
              </div>
            </div>

            {components.length === 0 ? (
              <p className="text-sm text-gray-400 py-6 text-center">
                This package includes standard fixed components.
              </p>
            ) : (
              <div className="space-y-6">
                {components.map((comp) => {
                  const options = Array.isArray(comp.options) ? comp.options : [];
                  const currentSelectedId = selectedOptions[comp.id];

                  return (
                    <div
                      key={comp.id}
                      className="p-5 rounded-2xl bg-gray-50/80 border border-gray-100 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wider block">
                            {comp.category}
                          </span>
                          <h3 className="font-bold text-base text-gray-900">{comp.name}</h3>
                          <p className="text-xs text-gray-500 mt-0.5">{comp.description}</p>
                        </div>
                        <span className="text-xs font-bold text-gray-700">
                          Base: {formatCurrency(comp.price)}
                        </span>
                      </div>

                      {/* Swappable Options */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                        {options.map((opt) => {
                          const isSelected = currentSelectedId === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => handleOptionChange(comp.id, opt.id)}
                              className={`p-3 rounded-xl border text-left transition-all text-xs flex items-center justify-between ${
                                isSelected
                                  ? 'bg-blue-50/90 border-blue-500 ring-1 ring-blue-500 text-blue-900 font-semibold shadow-sm'
                                  : 'bg-white border-gray-200 text-gray-700 hover:border-gray-300'
                              }`}
                            >
                              <span>{opt.name}</span>
                              <span
                                className={`font-bold ml-2 ${
                                  opt.priceDelta > 0
                                    ? 'text-amber-600'
                                    : opt.priceDelta < 0
                                    ? 'text-emerald-600'
                                    : 'text-gray-400'
                                }`}
                              >
                                {opt.priceDelta > 0 ? `+${formatCurrency(opt.priceDelta)}` : opt.priceDelta < 0 ? `-${formatCurrency(Math.abs(opt.priceDelta))}` : 'Included'}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Inclusions & Exclusions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm space-y-3">
              <h3 className="font-bold text-base text-gray-900 flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-500" />
                Package Inclusions
              </h3>
              <ul className="space-y-2 text-xs text-gray-600">
                {inclusions.map((inc, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                    <span>{inc}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm space-y-3">
              <h3 className="font-bold text-base text-gray-900 flex items-center gap-2">
                <X className="w-4 h-4 text-rose-500" />
                Package Exclusions
              </h3>
              <ul className="space-y-2 text-xs text-gray-600">
                {exclusions.map((exc, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <X className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                    <span>{exc}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Right: Booking Summary Card */}
        <div className="space-y-6">
          <div className="sticky top-24 bg-white rounded-2xl p-6 sm:p-7 border border-gray-100 shadow-xl space-y-5">
            <h3 className="font-bold text-gray-900 text-lg">Booking Summary</h3>

            <div className="space-y-2 text-xs text-gray-600 divide-y divide-gray-100">
              <div className="flex justify-between py-1.5">
                <span>Base Package</span>
                <span className="font-semibold">{formatCurrency(pkg.basePrice)}</span>
              </div>
              {pkg.discountPercent > 0 && (
                <div className="flex justify-between py-1.5 text-emerald-600 font-semibold">
                  <span>Discount ({pkg.discountPercent}%)</span>
                  <span>-{formatCurrency(pkg.basePrice - pkg.finalPrice)}</span>
                </div>
              )}
              {customBreakdown && customBreakdown.priceDifference !== 0 && (
                <div className="flex justify-between py-1.5 text-amber-700 font-semibold">
                  <span>Customization Additions</span>
                  <span>
                    {customBreakdown.priceDifference > 0 ? '+' : ''}
                    {formatCurrency(customBreakdown.priceDifference)}
                  </span>
                </div>
              )}
              <div className="flex justify-between py-2 text-sm font-bold text-gray-900">
                <span>Total Locked Estimate</span>
                <span className="text-blue-600 text-base">
                  {formatCurrency(customBreakdown?.customizedTotal ?? pkg.finalPrice)}
                </span>
              </div>
            </div>

            <div className="bg-blue-50/70 p-3.5 rounded-xl border border-blue-100 text-xs text-blue-900 space-y-1">
              <p className="font-bold flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-blue-600" />
                Price Lock Guarantee
              </p>
              <p className="text-[11px] text-blue-700 leading-relaxed">
                Your price is locked once you proceed to booking. No sudden fee hikes or surge charges.
              </p>
            </div>

            <button
              onClick={handleProceedToBooking}
              className="w-full py-3.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-lg shadow-blue-500/20 transition-all hover:scale-[1.02] flex items-center justify-center gap-2"
            >
              Proceed to Booking
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
