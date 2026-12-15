import { useState, useEffect } from 'react';
import {
  Compass,
  Users,
  Calendar,
  MapPin,
  AlertTriangle,
  CloudRain,
  Sparkles,
  Megaphone,
  Plus,
  Trash2,
} from 'lucide-react';
import { getAssignedTrips, getPublicGuideUpdates, postLocalUpdate, deleteLocalUpdate } from '../../api/guide';
import { getDestinations } from '../../api/destinations';
import { formatDate, formatDateTime } from '../../utils/formatDate';
import { STATUS_COLORS } from '../../utils/constants';
import toast from 'react-hot-toast';

export default function GuideDashboard() {
  const [trips, setTrips] = useState([]);
  const [updates, setUpdates] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTrip, setSelectedTrip] = useState(null);

  const [updateForm, setUpdateForm] = useState({
    destinationId: '',
    updateType: 'WEATHER_ALERT',
    title: '',
    message: '',
  });
  const [posting, setPosting] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [tripsRes, updatesRes, destRes] = await Promise.all([
        getAssignedTrips(),
        getPublicGuideUpdates(),
        getDestinations({ limit: 50 }),
      ]);
      setTrips(tripsRes.data || []);
      setUpdates(updatesRes.data || []);
      const destList = destRes.data.destinations || [];
      setDestinations(destList);
      if (destList.length > 0 && !updateForm.destinationId) {
        setUpdateForm((prev) => ({ ...prev, destinationId: destList[0].id }));
      }
    } catch (err) {
      toast.error('Failed to load tour guide portal');
    } finally {
      setLoading(false);
    }
  };

  const handlePostUpdate = async (e) => {
    e.preventDefault();
    if (!updateForm.title.trim() || !updateForm.message.trim()) {
      toast.error('Please enter both title and message');
      return;
    }
    setPosting(true);
    try {
      await postLocalUpdate(updateForm);
      toast.success('Local update published to travelers!');
      setUpdateForm((prev) => ({ ...prev, title: '', message: '' }));
      loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to publish update');
    } finally {
      setPosting(false);
    }
  };

  const handleDeleteUpdate = async (id) => {
    try {
      await deleteLocalUpdate(id);
      toast.success('Update removed');
      loadData();
    } catch (err) {
      toast.error('Could not delete update');
    }
  };

  const badgeForType = (type) => {
    switch (type) {
      case 'WEATHER_ALERT':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'CLOSED_ATTRACTION':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'LOCAL_EVENT':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      default:
        return 'bg-blue-50 text-blue-700 border-blue-200';
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-100 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-blue-600 font-bold text-xs uppercase tracking-wider flex items-center gap-1.5">
            <Compass className="w-4 h-4 text-blue-600" />
            Agency Tour Guide Operations
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-gray-900 mt-1">
            Tour Guide Portal
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            View assigned agency trips, inspect tourist manifests, and broadcast live local advisories.
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs">
          <div className="bg-blue-50 px-4 py-2.5 rounded-2xl border border-blue-100 text-center">
            <span className="text-lg font-black text-blue-600 block">{trips.length}</span>
            <span className="text-[10px] font-bold text-blue-800 uppercase">Assigned Trips</span>
          </div>
          <div className="bg-amber-50 px-4 py-2.5 rounded-2xl border border-amber-100 text-center">
            <span className="text-lg font-black text-amber-600 block">{updates.length}</span>
            <span className="text-[10px] font-bold text-amber-800 uppercase">Active Alerts</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Assigned Trips & Tourist Manifest (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          <h2 className="text-lg font-extrabold text-gray-900 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-blue-600" />
            Assigned Trips & Tourist Details
          </h2>

          {loading ? (
            <div className="bg-white rounded-3xl p-10 text-center border border-gray-100 text-xs text-gray-500">
              Loading assigned trips...
            </div>
          ) : trips.length === 0 ? (
            <div className="bg-white rounded-3xl p-10 text-center border border-gray-100 text-xs text-gray-500">
              No trips assigned to you yet. Agency admins can assign bookings from the Admin Console.
            </div>
          ) : (
            <div className="space-y-4">
              {trips.map((trip) => (
                <div
                  key={trip.id}
                  className="bg-white rounded-3xl border border-gray-100 p-6 shadow-sm space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-100 pb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-black bg-gray-100 px-2 py-0.5 rounded">
                          {trip.bookingRef}
                        </span>
                        <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${STATUS_COLORS[trip.status]}`}>
                          {trip.status}
                        </span>
                      </div>
                      <h3 className="font-bold text-base text-gray-900 mt-1">
                        {trip.destination?.name}, {trip.destination?.country}
                        {trip.package ? ` — ${trip.package.title}` : ''}
                      </h3>
                    </div>
                    <span className="text-xs font-semibold text-blue-600">
                      {formatDate(trip.travelDate)}
                    </span>
                  </div>

                  {/* Lead Contact */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                    <div>
                      <span className="text-[10px] text-gray-400 block">Lead Traveler</span>
                      <span className="font-bold text-gray-900">{trip.user?.name}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-gray-400 block">Contact</span>
                      <span className="font-medium text-gray-700">{trip.user?.phone || trip.user?.email}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-gray-400 block">Group Size</span>
                      <span className="font-bold text-gray-900">{trip.travelerCount} Traveler(s)</span>
                    </div>
                  </div>

                  {/* Tourist Manifest */}
                  <div className="bg-gray-50 rounded-2xl p-4 space-y-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-blue-600" />
                      Tourist Manifest
                    </span>
                    <div className="divide-y divide-gray-200/60 text-xs">
                      {(trip.travelers || []).map((t) => (
                        <div key={t.id} className="py-1.5 flex items-center justify-between">
                          <span className="font-semibold text-gray-800">
                            {t.name} ({t.age} yrs, {t.gender})
                          </span>
                          <span className="text-[11px] text-gray-500 font-mono">
                            {t.idType || 'ID'}: {t.idNumber || 'Verified'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Post Local Update & Active Feed (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-4">
            <h2 className="text-base font-extrabold text-gray-900 flex items-center gap-2">
              <Megaphone className="w-5 h-5 text-amber-500" />
              Post Local Operational Update
            </h2>
            <form onSubmit={handlePostUpdate} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-gray-700">Destination</label>
                  <select
                    value={updateForm.destinationId}
                    onChange={(e) => setUpdateForm({ ...updateForm, destinationId: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {destinations.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-gray-700">Alert Type</label>
                  <select
                    value={updateForm.updateType}
                    onChange={(e) => setUpdateForm({ ...updateForm, updateType: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="WEATHER_ALERT">Weather Alert</option>
                    <option value="CLOSED_ATTRACTION">Closed Attraction</option>
                    <option value="LOCAL_EVENT">Local Event</option>
                    <option value="ADVISORY">General Advisory</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-gray-700">Headline</label>
                <input
                  type="text"
                  required
                  value={updateForm.title}
                  onChange={(e) => setUpdateForm({ ...updateForm, title: e.target.value })}
                  placeholder="e.g. Heavy Rain Alert at Solang Valley"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-gray-700">Advisory Details</label>
                <textarea
                  rows="3"
                  required
                  value={updateForm.message}
                  onChange={(e) => setUpdateForm({ ...updateForm, message: e.target.value })}
                  placeholder="Share actionable guidance for travelers..."
                  className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <button
                type="submit"
                disabled={posting}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-500/20 flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                {posting ? 'Publishing...' : 'Broadcast Update'}
              </button>
            </form>
          </div>

          {/* Live Updates Feed */}
          <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-3">
            <h3 className="text-sm font-extrabold text-gray-900">Published Local Updates</h3>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {updates.map((u) => (
                <div key={u.id} className="p-3.5 rounded-2xl bg-gray-50 border border-gray-100 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${badgeForType(u.updateType)}`}>
                      {u.updateType.replace('_', ' ')}
                    </span>
                    <button
                      onClick={() => handleDeleteUpdate(u.id)}
                      className="text-gray-400 hover:text-rose-600"
                      title="Delete update"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="font-bold text-gray-900">{u.title}</p>
                  <p className="text-gray-600">{u.message}</p>
                  <div className="flex items-center justify-between text-[10px] text-gray-400 pt-1">
                    <span>{u.destination?.name}</span>
                    <span>{formatDateTime(u.createdAt)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
