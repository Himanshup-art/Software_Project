import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Calculator,
  User,
  Heart,
  Users,
  Sparkles,
  ArrowRight,
  TrendingDown,
  TrendingUp,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
} from 'lucide-react';
import { calculateBudget } from '../api/itineraries';
import { getDestinations } from '../api/destinations';
import { formatCurrency } from '../utils/formatCurrency';
import toast from 'react-hot-toast';

export default function BudgetPlanner() {
  const [searchParams] = useSearchParams();

  const [destinations, setDestinations] = useState([]);
  const [destinationId, setDestinationId] = useState(searchParams.get('dest') || '');
  const [travelType, setTravelType] = useState('GROUP');
  const [budget, setBudget] = useState(80000);
  const [durationDays, setDurationDays] = useState(5);
  const [groupSize, setGroupSize] = useState(4);
  const [hotelTier, setHotelTier] = useState('STANDARD');

  const [estimateData, setEstimateData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadDestinations();
  }, []);

  const loadDestinations = async () => {
    try {
      const res = await getDestinations({ limit: 50 });
      setDestinations(res.data.destinations || []);
      if (!destinationId && res.data.destinations?.length > 0) {
        setDestinationId(res.data.destinations[0].id);
      }
    } catch (err) {
      // ignore
    }
  };

  const handleRecalculate = async () => {
    if (!budget || Number(budget) <= 0) {
      toast.error('Please enter a positive budget amount');
      return;
    }

    if (travelType === 'GROUP' && (!groupSize || Number(groupSize) < 2)) {
      toast.error('Group trips require at least 2 travelers');
      return;
    }

    setLoading(true);
    try {
      const res = await calculateBudget({
        destinationId: destinationId ? Number(destinationId) : undefined,
        travelType,
        budget: Number(budget),
        durationDays: Number(durationDays),
        groupSize: travelType === 'GROUP' ? Number(groupSize) : travelType === 'COUPLE' ? 2 : 1,
        hotelTier,
      });
      setEstimateData(res.data);
    } catch (err) {
      toast.error(err.message || 'Calculation error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (destinationId && budget > 0) {
      handleRecalculate();
    }
  }, [travelType, durationDays, groupSize, hotelTier, destinationId]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      {/* Header */}
      <div>
        <span className="text-blue-600 font-semibold text-xs tracking-wider uppercase">
          Financial Intelligence
        </span>
        <h1 className="text-3xl font-extrabold text-gray-900 mt-1">
          Smart Budget & Group Expense Planner
        </h1>
        <p className="text-sm text-gray-600 mt-1">
          Estimate realistic itemized costs, split shared expenses equitably, and see whether your budget is on track.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Form (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-3xl p-6 sm:p-8 border border-gray-100 shadow-sm space-y-6">
          <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
            <Calculator className="w-5 h-5 text-blue-600" />
            Trip Configuration
          </h2>

          {/* Travel Type Select */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-gray-700 block">Travel Style</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'SOLO', label: 'Solo', icon: User },
                { id: 'COUPLE', label: 'Couple', icon: Heart },
                { id: 'GROUP', label: 'Group', icon: Users },
              ].map((t) => {
                const Icon = t.icon;
                const isSelected = travelType === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setTravelType(t.id);
                      if (t.id === 'GROUP' && groupSize < 2) setGroupSize(4);
                    }}
                    className={`p-3 rounded-2xl border text-center transition-all flex flex-col items-center gap-1.5 ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50 text-blue-900 font-bold shadow-sm'
                        : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${isSelected ? 'text-blue-600' : 'text-gray-500'}`} />
                    <span className="text-xs">{t.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Destination */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gray-700 block">Destination</label>
            <select
              value={destinationId}
              onChange={(e) => setDestinationId(e.target.value)}
              className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            >
              {destinations.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.country}) – from {formatCurrency(d.startingPrice)}
                </option>
              ))}
            </select>
          </div>

          {/* Target Budget Input */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center">
              <label className="text-xs font-bold text-gray-700">Target Budget (₹ INR)</label>
              <span className="text-[10px] text-gray-400">Total for all travelers</span>
            </div>
            <input
              type="number"
              min="1000"
              step="500"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              onBlur={handleRecalculate}
              placeholder="e.g. 75000"
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 font-semibold"
            />
          </div>

          {/* Duration & Group Size */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700">Duration (Days)</label>
              <input
                type="number"
                min="1"
                max="30"
                value={durationDays}
                onChange={(e) => setDurationDays(e.target.value)}
                className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {travelType === 'GROUP' ? (
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700">Group Size (People)</label>
                <input
                  type="number"
                  min="2"
                  max="50"
                  value={groupSize}
                  onChange={(e) => setGroupSize(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            ) : (
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-400">Group Size</label>
                <input
                  type="text"
                  disabled
                  value={travelType === 'COUPLE' ? '2 travelers' : '1 traveler'}
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-gray-100 bg-gray-50 text-gray-400"
                />
              </div>
            )}
          </div>

          {/* Hotel Tier */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gray-700">Accommodation Tier</label>
            <div className="grid grid-cols-3 gap-2">
              {['BUDGET', 'STANDARD', 'LUXURY'].map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setHotelTier(tier)}
                  className={`py-2 px-3 text-xs rounded-xl border font-medium transition-all ${
                    hotelTier === tier
                      ? 'border-blue-600 bg-blue-50 text-blue-700 font-bold'
                      : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  {tier}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={handleRecalculate}
            disabled={loading}
            className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-500/20 transition-all"
          >
            {loading ? 'Recalculating...' : 'Recalculate Estimates'}
          </button>
        </div>

        {/* Right Output Dashboard (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {estimateData ? (
            <>
              {/* Over / Under Budget Banner */}
              <div
                className={`p-6 rounded-3xl border shadow-sm ${
                  estimateData.status === 'over_budget'
                    ? 'bg-rose-50/80 border-rose-200 text-rose-950'
                    : estimateData.status === 'under_budget'
                    ? 'bg-emerald-50/80 border-emerald-200 text-emerald-950'
                    : 'bg-blue-50/80 border-blue-200 text-blue-950'
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider block opacity-75">
                      Budget Feasibility Status
                    </span>
                    <h3 className="text-xl font-black mt-0.5 flex items-center gap-2">
                      {estimateData.status === 'over_budget' ? (
                        <>
                          <AlertCircle className="w-5 h-5 text-rose-600" />
                          Exceeds Budget by {formatCurrency(Math.abs(estimateData.budgetDifference))}
                        </>
                      ) : estimateData.status === 'under_budget' ? (
                        <>
                          <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                          Under Budget by {formatCurrency(estimateData.budgetDifference)}
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-5 h-5 text-blue-600" />
                          Balanced Budget Match
                        </>
                      )}
                    </h3>
                    <p className="text-xs mt-2 leading-relaxed opacity-90">{estimateData.suggestion}</p>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-2xl font-black">
                      {estimateData.percentageUsed}%
                    </span>
                    <span className="text-[10px] block opacity-70">of budget used</span>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="w-full bg-white/60 h-2.5 rounded-full overflow-hidden mt-4">
                  <div
                    className={`h-full transition-all duration-500 ${
                      estimateData.percentageUsed > 100
                        ? 'bg-rose-500'
                        : estimateData.percentageUsed > 80
                        ? 'bg-blue-600'
                        : 'bg-emerald-500'
                    }`}
                    style={{ width: `${Math.min(100, estimateData.percentageUsed)}%` }}
                  />
                </div>
              </div>

              {/* Group Per-Person Split Card */}
              {estimateData.travelType === 'GROUP' && (
                <div className="bg-gradient-to-tr from-gray-900 to-indigo-950 text-white rounded-3xl p-6 sm:p-8 shadow-xl space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-blue-400 font-bold block">
                        Group Equalization Split
                      </span>
                      <h3 className="text-lg font-bold">Per-Person Expense Breakdown</h3>
                    </div>
                    <span className="text-xs bg-white/10 px-2.5 py-1 rounded-full text-gray-200">
                      {estimateData.groupSize} Travelers
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                    <div className="bg-white/10 p-4 rounded-2xl backdrop-blur-md">
                      <span className="text-[10px] text-gray-300 block uppercase">Shared per person</span>
                      <span className="text-base font-bold text-white">
                        {formatCurrency(estimateData.groupSplit.sharedPerPerson)}
                      </span>
                      <span className="text-[10px] text-gray-400 block mt-1">Rooms & shared transit</span>
                    </div>

                    <div className="bg-white/10 p-4 rounded-2xl backdrop-blur-md">
                      <span className="text-[10px] text-gray-300 block uppercase">Individual per person</span>
                      <span className="text-base font-bold text-white">
                        {formatCurrency(estimateData.groupSplit.individualPerPerson)}
                      </span>
                      <span className="text-[10px] text-gray-400 block mt-1">Activities & personal food</span>
                    </div>

                    <div className="bg-blue-600/60 p-4 rounded-2xl border border-blue-400/40">
                      <span className="text-[10px] text-blue-200 block uppercase font-bold">
                        Total est. per person
                      </span>
                      <span className="text-xl font-black text-white">
                        {formatCurrency(estimateData.groupSplit.estimatedCostPerPerson)}
                      </span>
                      <span className="text-[10px] text-blue-200 block mt-1">Estimate label</span>
                    </div>
                  </div>

                  <p className="text-[11px] text-gray-400 italic pt-1">
                    * Formula: {estimateData.groupSplit.formula}
                  </p>
                </div>
              )}

              {/* Itemized Estimate Breakdown */}
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-100 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-gray-900 text-base">
                    Itemized Cost Breakdown (All labeled estimates)
                  </h3>
                  <span className="text-[10px] text-gray-400 font-semibold uppercase">pre-booking estimate</span>
                </div>

                <div className="space-y-3">
                  {Object.entries(estimateData.itemizedEstimate).map(([key, item]) => (
                    <div
                      key={key}
                      className="p-3.5 rounded-2xl bg-gray-50 border border-gray-100 flex items-center justify-between text-xs"
                    >
                      <div>
                        <span className="font-bold text-gray-900 block">{item.title}</span>
                        <span className="text-[10px] text-gray-400">
                          {item.isShared ? 'Shared expense' : 'Individual expense'} · ~{formatCurrency(item.perPerson)} / person
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="font-extrabold text-sm text-gray-900">
                          {formatCurrency(item.total)}
                        </span>
                        <span className="text-[10px] text-blue-600 font-bold block uppercase">
                          ({item.label})
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="pt-4 border-t border-gray-100 flex items-center justify-between">
                  <span className="font-bold text-gray-900 text-sm">Grand Total Estimated Cost</span>
                  <span className="font-black text-blue-600 text-2xl">
                    {formatCurrency(estimateData.totalEstimatedCost)}
                  </span>
                </div>
              </div>

              {/* Action: Build AI Itinerary */}
              <div className="flex justify-end pt-2">
                <Link
                  to={`/trip-wizard?dest=${destinationId}&type=${travelType}&budget=${budget}&days=${durationDays}&group=${groupSize}`}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-lg shadow-blue-500/20 transition-all hover:scale-105"
                >
                  <Sparkles className="w-4 h-4" />
                  Generate AI Day-by-Day Itinerary for this Budget
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </>
          ) : (
            <div className="p-16 text-center bg-white rounded-3xl border border-gray-100 text-gray-400 text-sm">
              Enter your parameters on the left to calculate itemized cost estimates and group splits.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
