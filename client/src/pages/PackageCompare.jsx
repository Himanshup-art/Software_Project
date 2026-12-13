import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Scale, Check, X, ArrowRight, Clock, MapPin, Sparkles } from 'lucide-react';
import { getPackages, comparePackages } from '../api/packages';
import { formatCurrency } from '../utils/formatCurrency';
import toast from 'react-hot-toast';

export default function PackageCompare() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [allPackages, setAllPackages] = useState([]);
  const [comparedPackages, setComparedPackages] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAllPackages();
  }, []);

  const loadAllPackages = async () => {
    try {
      const res = await getPackages({ limit: 50 });
      const pkgs = res.data.packages || [];
      setAllPackages(pkgs);

      const idsParam = searchParams.get('ids');
      let initialIds = [];
      if (idsParam) {
        initialIds = idsParam.split(',').map(Number).filter(Boolean);
      } else if (pkgs.length >= 2) {
        initialIds = [pkgs[0].id, pkgs[1].id];
      }

      setSelectedIds(initialIds);
      if (initialIds.length > 0) {
        fetchComparison(initialIds);
      } else {
        setLoading(false);
      }
    } catch (err) {
      toast.error('Failed to load packages');
      setLoading(false);
    }
  };

  const fetchComparison = async (ids) => {
    if (ids.length === 0) {
      setComparedPackages([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await comparePackages(ids);
      setComparedPackages(res.data);
    } catch (err) {
      toast.error('Could not compare packages');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectPackage = (index, pkgId) => {
    const newIds = [...selectedIds];
    if (pkgId) {
      newIds[index] = Number(pkgId);
    } else {
      newIds.splice(index, 1);
    }
    const cleanIds = Array.from(new Set(newIds.filter(Boolean)));
    setSelectedIds(cleanIds);
    setSearchParams({ ids: cleanIds.join(',') });
    fetchComparison(cleanIds);
  };

  const handleAddSlot = () => {
    if (selectedIds.length >= 3) {
      toast('Max 3 packages for comparison');
      return;
    }
    const available = allPackages.find((p) => !selectedIds.includes(p.id));
    if (available) {
      const newIds = [...selectedIds, available.id];
      setSelectedIds(newIds);
      setSearchParams({ ids: newIds.join(',') });
      fetchComparison(newIds);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div>
        <span className="text-blue-600 font-semibold text-xs tracking-wider uppercase">
          Side-by-Side Analysis
        </span>
        <h1 className="text-3xl font-extrabold text-gray-900 mt-1">
          Compare Travel Packages
        </h1>
        <p className="text-sm text-gray-600 mt-1">
          Evaluate inclusions, stay tiers, duration, and prices to pick the best match for your journey.
        </p>
      </div>

      {/* Package Selector Dropdowns */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
        {[0, 1, 2].map((slotIndex) => {
          const currentId = selectedIds[slotIndex];
          return (
            <div key={slotIndex} className="space-y-1.5">
              <label className="text-xs font-semibold text-gray-700">
                Package #{slotIndex + 1}
              </label>
              <select
                value={currentId || ''}
                onChange={(e) => handleSelectPackage(slotIndex, e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              >
                <option value="">-- Choose package --</option>
                {allPackages.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} ({p.destination?.name})
                  </option>
                ))}
              </select>
            </div>
          );
        })}
      </div>

      {/* Comparison Matrix Table */}
      {loading ? (
        <div className="text-center py-16">
          <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-gray-500 text-sm">Compiling comparison metrics...</p>
        </div>
      ) : comparedPackages.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-gray-100">
          <Scale className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-600 text-sm font-medium">Select at least 2 packages above to compare.</p>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50/50">
                  <th className="p-4 sm:p-6 w-1/4 text-xs font-bold text-gray-500 uppercase tracking-wider">
                    Feature / Attribute
                  </th>
                  {comparedPackages.map((pkg) => (
                    <th key={pkg.id} className="p-4 sm:p-6 text-sm font-extrabold text-gray-900 w-1/3">
                      <div>
                        <span className="text-[10px] text-blue-600 font-bold uppercase tracking-wider block">
                          {pkg.destination?.name}
                        </span>
                        <span className="text-base font-extrabold">{pkg.title}</span>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-xs">
                {/* Price Row */}
                <tr>
                  <td className="p-4 sm:p-6 font-semibold text-gray-700">Estimated Price</td>
                  {comparedPackages.map((pkg) => (
                    <td key={pkg.id} className="p-4 sm:p-6">
                      <div className="text-lg font-black text-blue-600">
                        {formatCurrency(pkg.finalPrice || pkg.basePrice)}
                      </div>
                      {pkg.discountPercent > 0 && (
                        <span className="text-[11px] text-emerald-600 font-bold block">
                          {pkg.discountPercent}% OFF applied
                        </span>
                      )}
                    </td>
                  ))}
                </tr>

                {/* Duration */}
                <tr>
                  <td className="p-4 sm:p-6 font-semibold text-gray-700">Duration</td>
                  {comparedPackages.map((pkg) => (
                    <td key={pkg.id} className="p-4 sm:p-6 text-gray-800 font-medium">
                      {pkg.duration} Days / {pkg.duration - 1} Nights
                    </td>
                  ))}
                </tr>

                {/* Destination */}
                <tr>
                  <td className="p-4 sm:p-6 font-semibold text-gray-700">Location</td>
                  {comparedPackages.map((pkg) => (
                    <td key={pkg.id} className="p-4 sm:p-6 text-gray-800">
                      {pkg.destination?.name}, {pkg.destination?.country} ({pkg.destination?.region})
                    </td>
                  ))}
                </tr>

                {/* Inclusions */}
                <tr>
                  <td className="p-4 sm:p-6 font-semibold text-gray-700">Inclusions</td>
                  {comparedPackages.map((pkg) => {
                    const incs = Array.isArray(pkg.inclusions) ? pkg.inclusions : [];
                    return (
                      <td key={pkg.id} className="p-4 sm:p-6 space-y-1.5 align-top">
                        {incs.map((inc, i) => (
                          <div key={i} className="flex items-start gap-1.5 text-gray-700">
                            <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                            <span>{inc}</span>
                          </div>
                        ))}
                      </td>
                    );
                  })}
                </tr>

                {/* Exclusions */}
                <tr>
                  <td className="p-4 sm:p-6 font-semibold text-gray-700">Exclusions</td>
                  {comparedPackages.map((pkg) => {
                    const excs = Array.isArray(pkg.exclusions) ? pkg.exclusions : [];
                    return (
                      <td key={pkg.id} className="p-4 sm:p-6 space-y-1.5 align-top">
                        {excs.map((exc, i) => (
                          <div key={i} className="flex items-start gap-1.5 text-gray-500">
                            <X className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                            <span>{exc}</span>
                          </div>
                        ))}
                      </td>
                    );
                  })}
                </tr>

                {/* Action Row */}
                <tr>
                  <td className="p-4 sm:p-6 font-semibold text-gray-700">Actions</td>
                  {comparedPackages.map((pkg) => (
                    <td key={pkg.id} className="p-4 sm:p-6">
                      <Link
                        to={`/packages/${pkg.slug}`}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white font-bold text-xs hover:bg-blue-700 shadow-sm transition-all"
                      >
                        Customize & Book
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
