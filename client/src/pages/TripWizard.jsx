import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  ArrowRight,
  ArrowLeft,
  User,
  Heart,
  Users,
  MapPin,
  Clock,
  Plus,
  Trash2,
  Bookmark,
  Calendar,
  CheckCircle2,
  AlertTriangle,
  FileDown,
  RefreshCw,
} from 'lucide-react';
import { getDestinations } from '../api/destinations';
import { generateItinerary, saveItinerary } from '../api/itineraries';
import { formatCurrency } from '../utils/formatCurrency';
import { useAuth } from '../hooks/useAuth';
import toast from 'react-hot-toast';

export default function TripWizard() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  // Wizard Step: 1 -> 5
  const [currentStep, setCurrentStep] = useState(1);

  // Form State (Preserved on Back)
  const [travelType, setTravelType] = useState(searchParams.get('type') || 'SOLO');
  const [destinationId, setDestinationId] = useState(searchParams.get('dest') || '');
  const [budget, setBudget] = useState(Number(searchParams.get('budget')) || 50000);
  const [durationDays, setDurationDays] = useState(Number(searchParams.get('days')) || 3);
  const [groupSize, setGroupSize] = useState(Number(searchParams.get('group')) || 4);
  const [selectedInterests, setSelectedInterests] = useState(['Culture', 'Sightseeing', 'Food & Dining']);

  const [destinations, setDestinations] = useState([]);
  const [loadingDestinations, setLoadingDestinations] = useState(true);

  // Generated Itinerary
  const [generatedItinerary, setGeneratedItinerary] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const interestOptions = [
    'Culture & Heritage',
    'Beaches & Coastal',
    'Adventure & Trekking',
    'Food & Gastronomy',
    'Nightlife & Parties',
    'Nature & Wildlife',
    'Luxury & Wellness',
    'Photography & Scenic',
  ];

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
    } finally {
      setLoadingDestinations(false);
    }
  };

  const toggleInterest = (interest) => {
    if (selectedInterests.includes(interest)) {
      setSelectedInterests(selectedInterests.filter((i) => i !== interest));
    } else {
      setSelectedInterests([...selectedInterests, interest]);
    }
  };

  const handleNext = () => {
    if (currentStep === 1) {
      setCurrentStep(2);
    } else if (currentStep === 2) {
      if (!budget || Number(budget) <= 0) {
        toast.error('Please enter a valid positive budget');
        return;
      }
      if (travelType === 'GROUP' && Number(groupSize) < 2) {
        toast.error('Group trips require at least 2 people');
        return;
      }
      setCurrentStep(3);
    } else if (currentStep === 3) {
      if (!destinationId) {
        toast.error('Please choose a destination');
        return;
      }
      setCurrentStep(4);
    } else if (currentStep === 4) {
      handleGenerate();
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleGenerate = async () => {
    setIsGenerating(true);
    setCurrentStep(5);
    try {
      const res = await generateItinerary({
        destinationId: Number(destinationId),
        travelType,
        budget: Number(budget),
        days: Number(durationDays),
        interests: selectedInterests,
        groupSize: travelType === 'GROUP' ? Number(groupSize) : travelType === 'COUPLE' ? 2 : 1,
      });
      setGeneratedItinerary(res.data);
      if (res.data.isBudgetLow) {
        toast(res.data.advice, { icon: '⚠️', duration: 5000 });
      }
    } catch (err) {
      toast.error('Error generating itinerary. Switched to fallback mode.');
    } finally {
      setIsGenerating(false);
    }
  };

  // Editing Day-wise activities
  const handleRemoveActivity = (dayIndex, actIndex) => {
    if (!generatedItinerary) return;
    const updatedDays = [...generatedItinerary.days];
    const targetDay = { ...updatedDays[dayIndex] };
    const removedCost = targetDay.activities[actIndex]?.estimatedCost || 0;

    targetDay.activities = targetDay.activities.filter((_, i) => i !== actIndex);
    targetDay.dayCost = Math.max(0, targetDay.dayCost - removedCost);
    updatedDays[dayIndex] = targetDay;

    const newTotal = updatedDays.reduce((sum, d) => sum + d.dayCost, 0);

    setGeneratedItinerary({
      ...generatedItinerary,
      days: updatedDays,
      estimatedTotalCost: newTotal,
    });
    toast.success('Activity removed and costs recalculated');
  };

  const handleAddActivity = (dayIndex) => {
    if (!generatedItinerary) return;
    const newTitle = prompt('Enter new activity title:');
    if (!newTitle) return;
    const newCost = Number(prompt('Estimated cost in INR (₹):') || 500);

    const updatedDays = [...generatedItinerary.days];
    const targetDay = { ...updatedDays[dayIndex] };

    targetDay.activities = [
      ...targetDay.activities,
      {
        time: 'Flexible',
        title: newTitle,
        description: 'Custom activity added by you.',
        estimatedCost: newCost,
      },
    ];
    targetDay.dayCost += newCost;
    updatedDays[dayIndex] = targetDay;

    const newTotal = updatedDays.reduce((sum, d) => sum + d.dayCost, 0);

    setGeneratedItinerary({
      ...generatedItinerary,
      days: updatedDays,
      estimatedTotalCost: newTotal,
    });
    toast.success('Activity added and costs updated');
  };

  const handleSaveItinerary = async () => {
    if (!isAuthenticated) {
      toast('Please log in to save your itinerary', { icon: '🔒' });
      return;
    }
    setIsSaving(true);
    try {
      await saveItinerary({
        title: generatedItinerary.title,
        destinationId: Number(destinationId),
        travelType,
        budget: Number(budget),
        groupSize: travelType === 'GROUP' ? Number(groupSize) : travelType === 'COUPLE' ? 2 : 1,
        totalCost: generatedItinerary.estimatedTotalCost,
        days: generatedItinerary.days,
      });
      toast.success('Itinerary saved to your dashboard!');
    } catch (err) {
      toast.error('Failed to save itinerary');
    } finally {
      setIsSaving(false);
    }
  };

  const handleProceedToBooking = () => {
    const total = generatedItinerary.estimatedTotalCost;
    navigate(
      `/booking/custom?dest=${destinationId}&type=${travelType}&days=${durationDays}&travelers=${
        travelType === 'GROUP' ? groupSize : travelType === 'COUPLE' ? 2 : 1
      }&total=${total}&title=${encodeURIComponent(generatedItinerary.title)}`
    );
  };

  const stepsLabels = ['Travel Style', 'Budget & Size', 'Destination & Days', 'Interests', 'Your Itinerary'];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Wizard Header */}
      <div className="text-center space-y-2">
        <span className="inline-flex items-center gap-1.5 bg-blue-50 text-blue-700 text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
          <Sparkles className="w-3.5 h-3.5 text-blue-600" />
          AI Trip Planner
        </span>
        <h1 className="text-3xl sm:text-4xl font-black text-gray-900 tracking-tight">
          Personalized Journey Wizard
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 max-w-lg mx-auto">
          Tell us how you want to travel, and our intelligent generator crafts an optimal day-by-day plan with transparent cost estimates.
        </p>
      </div>

      {/* Step Progress Bar */}
      <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm">
        <div className="flex items-center justify-between relative">
          <div className="absolute top-1/2 left-0 right-0 h-1 bg-gray-100 -translate-y-1/2 z-0" />
          <div
            className="absolute top-1/2 left-0 h-1 bg-blue-600 -translate-y-1/2 z-0 transition-all duration-300"
            style={{ width: `${((currentStep - 1) / (stepsLabels.length - 1)) * 100}%` }}
          />

          {stepsLabels.map((label, index) => {
            const stepNum = index + 1;
            const isCompleted = stepNum < currentStep;
            const isCurrent = stepNum === currentStep;

            return (
              <div key={label} className="relative z-10 flex flex-col items-center">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                    isCurrent
                      ? 'bg-blue-600 text-white ring-4 ring-blue-100 shadow-md'
                      : isCompleted
                      ? 'bg-blue-600 text-white'
                      : 'bg-white text-gray-400 border border-gray-200'
                  }`}
                >
                  {isCompleted ? <CheckCircle2 className="w-4 h-4" /> : stepNum}
                </div>
                <span
                  className={`hidden sm:block text-[11px] font-semibold mt-1.5 ${
                    isCurrent ? 'text-blue-600' : 'text-gray-400'
                  }`}
                >
                  {label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Step 1: Travel Type */}
      {currentStep === 1 && (
        <div className="bg-white rounded-3xl p-6 sm:p-10 border border-gray-100 shadow-sm space-y-6">
          <div className="text-center">
            <h2 className="text-xl font-bold text-gray-900">Who is traveling with you?</h2>
            <p className="text-xs text-gray-500 mt-1">Select your travel style to customize recommendations.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              {
                id: 'SOLO',
                label: 'Solo Traveler',
                desc: 'Maximum flexibility, solo-friendly stays & walking routes',
                icon: User,
              },
              {
                id: 'COUPLE',
                label: 'Couple Getaway',
                desc: 'Romantic dining, private suites & serene scenic views',
                icon: Heart,
              },
              {
                id: 'GROUP',
                label: 'Group Adventure',
                desc: 'Shared villas, split costs & group-friendly tours',
                icon: Users,
              },
            ].map((t) => {
              const Icon = t.icon;
              const isSelected = travelType === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTravelType(t.id)}
                  className={`p-6 rounded-3xl border-2 text-left transition-all flex flex-col justify-between ${
                    isSelected
                      ? 'border-blue-600 bg-blue-50/50 shadow-md'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="w-12 h-12 rounded-2xl bg-white shadow-sm flex items-center justify-center mb-4">
                    <Icon className={`w-6 h-6 ${isSelected ? 'text-blue-600' : 'text-gray-500'}`} />
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900 text-base">{t.label}</h3>
                    <p className="text-xs text-gray-500 mt-1 leading-relaxed">{t.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Step 2: Budget & Group Size */}
      {currentStep === 2 && (
        <div className="bg-white rounded-3xl p-6 sm:p-10 border border-gray-100 shadow-sm space-y-6">
          <div className="text-center">
            <h2 className="text-xl font-bold text-gray-900">Set your budget & group details</h2>
            <p className="text-xs text-gray-500 mt-1">
              All costs will be structured to fit comfortably within this ceiling.
            </p>
          </div>

          <div className="max-w-md mx-auto space-y-5">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700 block">Total Target Budget (₹ INR)</label>
              <input
                type="number"
                min="1000"
                step="1000"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                placeholder="e.g. 50000"
                className="w-full px-4 py-3 text-base rounded-2xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold"
              />
              <span className="text-[11px] text-gray-400">Total estimated budget for the entire trip</span>
            </div>

            {travelType === 'GROUP' && (
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700 block">
                  Number of People in Group (min 2)
                </label>
                <input
                  type="number"
                  min="2"
                  max="40"
                  value={groupSize}
                  onChange={(e) => setGroupSize(e.target.value)}
                  className="w-full px-4 py-3 text-sm rounded-2xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <span className="text-[11px] text-blue-600 font-semibold">
                  Estimated split per person: ~{formatCurrency(budget / (Number(groupSize) || 2))}
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Step 3: Destination & Duration */}
      {currentStep === 3 && (
        <div className="bg-white rounded-3xl p-6 sm:p-10 border border-gray-100 shadow-sm space-y-6">
          <div className="text-center">
            <h2 className="text-xl font-bold text-gray-900">Destination & Trip Duration</h2>
            <p className="text-xs text-gray-500 mt-1">Where would you like to travel, and for how long?</p>
          </div>

          <div className="max-w-md mx-auto space-y-5">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700 block">Select Destination</label>
              <select
                value={destinationId}
                onChange={(e) => setDestinationId(e.target.value)}
                className="w-full px-4 py-3 text-sm rounded-2xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              >
                {destinations.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}, {d.country} ({d.region})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700 block">Duration in Days</label>
              <input
                type="number"
                min="1"
                max="14"
                value={durationDays}
                onChange={(e) => setDurationDays(e.target.value)}
                className="w-full px-4 py-3 text-sm rounded-2xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <span className="text-[11px] text-gray-400">1 to 14 days supported for AI generation</span>
            </div>
          </div>
        </div>
      )}

      {/* Step 4: Interests */}
      {currentStep === 4 && (
        <div className="bg-white rounded-3xl p-6 sm:p-10 border border-gray-100 shadow-sm space-y-6">
          <div className="text-center">
            <h2 className="text-xl font-bold text-gray-900">What are your favorite travel vibes?</h2>
            <p className="text-xs text-gray-500 mt-1">Select all that apply to guide the AI itinerary.</p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-2xl mx-auto">
            {interestOptions.map((interest) => {
              const isSelected = selectedInterests.includes(interest);
              return (
                <button
                  key={interest}
                  type="button"
                  onClick={() => toggleInterest(interest)}
                  className={`p-3.5 rounded-2xl border text-xs font-semibold text-center transition-all ${
                    isSelected
                      ? 'border-blue-600 bg-blue-50 text-blue-700 shadow-sm'
                      : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  {interest}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Step 5: Generated Itinerary View & Interactive Editing */}
      {currentStep === 5 && (
        <div className="space-y-6">
          {isGenerating ? (
            <div className="text-center py-20 bg-white rounded-3xl border border-gray-100 space-y-4">
              <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
              <h3 className="text-lg font-bold text-gray-900">
                Generating Personalized Day-Wise Itinerary...
              </h3>
              <p className="text-xs text-gray-500 max-w-sm mx-auto">
                Consulting travel intelligence, matching attractions, calculating stay rates and logistics.
              </p>
            </div>
          ) : generatedItinerary ? (
            <>
              {/* Header Box */}
              <div className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white rounded-3xl p-6 sm:p-8 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                  <span className="text-xs uppercase tracking-wider font-bold text-blue-200 block">
                    AI-Assisted Day-Wise Itinerary
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-black mt-1">
                    {generatedItinerary.title}
                  </h2>
                  <p className="text-xs sm:text-sm text-blue-100 mt-1 max-w-2xl">
                    {generatedItinerary.summary}
                  </p>
                </div>

                <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl text-right shrink-0">
                  <span className="text-[10px] text-blue-200 uppercase tracking-wider block font-bold">
                    Total Estimated Cost
                  </span>
                  <span className="text-2xl font-black text-white">
                    {formatCurrency(generatedItinerary.estimatedTotalCost)}
                  </span>
                  <span className="text-[10px] text-blue-200 block uppercase font-medium">
                    (estimate label)
                  </span>
                </div>
              </div>

              {/* Low budget advice if applicable */}
              {generatedItinerary.isBudgetLow && (
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">Budget Advice: </span>
                    {generatedItinerary.advice}
                  </div>
                </div>
              )}

              {/* Days List with Interactive Add/Remove */}
              <div className="space-y-4">
                {(generatedItinerary.days || []).map((day, dIdx) => (
                  <div
                    key={dIdx}
                    className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-100 pb-3">
                      <div>
                        <span className="text-blue-600 font-extrabold text-xs uppercase tracking-wider">
                          Day {day.dayNumber || dIdx + 1}
                        </span>
                        <h3 className="font-bold text-gray-900 text-base">{day.title}</h3>
                      </div>
                      <div className="text-right">
                        <span className="text-xs font-bold text-gray-800">
                          Day Estimate: {formatCurrency(day.dayCost)}
                        </span>
                        <span className="text-[10px] text-gray-400 block">
                          Stay: {day.stay} · Transit: {day.transport}
                        </span>
                      </div>
                    </div>

                    {/* Activities */}
                    <div className="space-y-2.5">
                      {(day.activities || []).map((act, aIdx) => (
                        <div
                          key={aIdx}
                          className="flex items-start justify-between gap-3 p-3 rounded-xl bg-gray-50/70 hover:bg-gray-50 transition-colors text-xs"
                        >
                          <div>
                            <span className="font-bold text-gray-900">
                              [{act.time || 'Activity'}] {act.title}
                            </span>
                            <p className="text-gray-500 mt-0.5">{act.description}</p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span className="font-bold text-gray-700">
                              {formatCurrency(act.estimatedCost)}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleRemoveActivity(dIdx, aIdx)}
                              className="p-1 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50"
                              title="Remove activity"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Add Activity button */}
                    <button
                      type="button"
                      onClick={() => handleAddActivity(dIdx)}
                      className="inline-flex items-center gap-1.5 text-xs text-blue-600 hover:text-blue-700 font-semibold"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Custom Activity to Day {dIdx + 1}
                    </button>
                  </div>
                ))}
              </div>

              {/* Action Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-4 pt-4">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleGenerate}
                    className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 text-xs font-semibold"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Regenerate
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveItinerary}
                    disabled={isSaving}
                    className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold"
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    {isSaving ? 'Saving...' : 'Save to Dashboard'}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleProceedToBooking}
                  className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-lg shadow-blue-500/20 transition-all hover:scale-105"
                >
                  Book This Custom Trip
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </>
          ) : null}
        </div>
      )}

      {/* Navigation Buttons for Steps 1 - 4 */}
      {currentStep < 5 && (
        <div className="flex items-center justify-between pt-4">
          <button
            type="button"
            onClick={handleBack}
            disabled={currentStep === 1}
            className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl border border-gray-200 bg-white text-gray-700 text-xs font-semibold disabled:opacity-40 hover:bg-gray-50 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back
          </button>

          <button
            type="button"
            onClick={handleNext}
            className="flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-500/20 transition-all hover:scale-105"
          >
            {currentStep === 4 ? 'Generate Itinerary' : 'Continue'}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
