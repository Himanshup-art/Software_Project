import { useState, useEffect } from 'react';
import {
  ShieldAlert,
  Users,
  Calendar,
  IndianRupee,
  MapPin,
  Package as PackageIcon,
  Plus,
  Trash2,
  Edit,
  Eye,
  EyeOff,
  CheckCircle,
  XCircle,
  Clock,
  Search,
} from 'lucide-react';
import {
  getStats,
  createDestination,
  updateDestination,
  deleteDestination,
  createPackage,
  updatePackage,
  deletePackage,
  updateBookingStatus,
  getAuditLogs,
  getAllReviews,
  getTourGuides,
  assignGuideToBooking,
} from '../../api/admin';
import { getDestinations } from '../../api/destinations';
import { getPackages } from '../../api/packages';
import { getBookings } from '../../api/bookings';
import { formatCurrency } from '../../utils/formatCurrency';
import { formatDateTime, formatDate } from '../../utils/formatDate';
import { STATUS_COLORS } from '../../utils/constants';
import toast from 'react-hot-toast';

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('overview'); // 'overview', 'destinations', 'packages', 'bookings', 'reviews', 'audit'

  const [stats, setStats] = useState(null);
  const [destinations, setDestinations] = useState([]);
  const [packages, setPackages] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [guides, setGuides] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  // New Destination Modal
  const [destModalOpen, setDestModalOpen] = useState(false);
  const [destForm, setDestForm] = useState({
    name: '',
    region: 'India',
    country: 'India',
    description: '',
    startingPrice: 20000,
    image: 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=600&q=80',
    attractions: 'Old Town Heritage, Sunset Beach, Night Market',
  });

  // New Package Modal
  const [pkgModalOpen, setPkgModalOpen] = useState(false);
  const [pkgForm, setPkgForm] = useState({
    destinationId: '',
    title: '',
    duration: 5,
    basePrice: 35000,
    discountPercent: 10,
    description: 'Comprehensive luxury travel package.',
    inclusions: 'Hotel Stay, Breakfast, Airport Transfer, City Tour',
    exclusions: 'Personal Expenses, Alcoholic Beverages, Flights',
  });

  useEffect(() => {
    loadTabData();
  }, [activeTab]);

  const loadTabData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'overview') {
        const res = await getStats();
        setStats(res.data);
      } else if (activeTab === 'destinations') {
        const res = await getDestinations({ limit: 100 });
        setDestinations(res.data.destinations || []);
      } else if (activeTab === 'packages') {
        const [pkgRes, destRes] = await Promise.all([
          getPackages({ limit: 100 }),
          getDestinations({ limit: 100 }),
        ]);
        setPackages(pkgRes.data.packages || []);
        setDestinations(destRes.data.destinations || []);
        if (destRes.data.destinations?.length > 0 && !pkgForm.destinationId) {
          setPkgForm((prev) => ({ ...prev, destinationId: destRes.data.destinations[0].id }));
        }
      } else if (activeTab === 'bookings') {
        const [res, guideRes] = await Promise.all([getBookings(), getTourGuides()]);
        setBookings(res.data || []);
        setGuides(guideRes.data || []);
      } else if (activeTab === 'reviews') {
        const res = await getAllReviews();
        setReviews(res.data || []);
      } else if (activeTab === 'audit') {
        const res = await getAuditLogs();
        setAuditLogs(res.data.logs || []);
      }
    } catch (err) {
      toast.error('Failed to load tab data');
    } finally {
      setLoading(false);
    }
  };

  // Destination Actions
  const handleCreateDestination = async (e) => {
    e.preventDefault();
    try {
      const attractionsArr = destForm.attractions
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      await createDestination({
        ...destForm,
        attractions: attractionsArr,
      });
      toast.success('Destination created successfully');
      setDestModalOpen(false);
      loadTabData();
    } catch (err) {
      toast.error(err.message || 'Failed to create destination');
    }
  };

  const handleToggleDestinationActive = async (dest) => {
    try {
      await updateDestination(dest.id, { isActive: !dest.isActive });
      toast.success(`Destination ${dest.isActive ? 'deactivated' : 'activated'}`);
      loadTabData();
    } catch (err) {
      toast.error('Failed to update status');
    }
  };

  const handleDeleteDestination = async (id) => {
    if (!confirm('Are you sure you want to delete this destination?')) return;
    try {
      await deleteDestination(id);
      toast.success('Destination deleted');
      loadTabData();
    } catch (err) {
      toast.error(err.message || 'Cannot delete item referenced by bookings. Deactivate it instead.');
    }
  };

  // Package Actions
  const handleCreatePackage = async (e) => {
    e.preventDefault();
    try {
      const incArr = pkgForm.inclusions.split(',').map((s) => s.trim()).filter(Boolean);
      const excArr = pkgForm.exclusions.split(',').map((s) => s.trim()).filter(Boolean);

      await createPackage({
        ...pkgForm,
        inclusions: incArr,
        exclusions: excArr,
        components: [
          {
            category: 'ACCOMMODATION',
            name: 'Hotel Accommodations',
            price: Math.round(pkgForm.basePrice * 0.4),
            isDefault: true,
            options: [
              { id: 'opt_std', name: 'Standard 3-Star Hotel', priceDelta: 0, isDefault: true },
              { id: 'opt_dlx', name: 'Deluxe 4-Star Resort Suite', priceDelta: 4500 },
              { id: 'opt_lux', name: '5-Star Ocean/Mountain Villa', priceDelta: 11000 },
            ],
          },
          {
            category: 'TRANSPORT',
            name: 'Local Ground Transit',
            price: Math.round(pkgForm.basePrice * 0.2),
            isDefault: true,
            options: [
              { id: 'opt_tr_shared', name: 'AC Tourist Coach / Van', priceDelta: 0, isDefault: true },
              { id: 'opt_tr_pvt', name: 'Private Dedicated Chauffeur Car', priceDelta: 3000 },
            ],
          },
          {
            category: 'ACTIVITY',
            name: 'Curated Sightseeing Pass',
            price: Math.round(pkgForm.basePrice * 0.2),
            isDefault: true,
            options: [
              { id: 'opt_act_basic', name: 'Standard Sights & Entry Tickets', priceDelta: 0, isDefault: true },
              { id: 'opt_act_vip', name: 'VIP Guided Tour & Adventure Excursions', priceDelta: 2500 },
            ],
          },
        ],
      });
      toast.success('Package created with customizable options');
      setPkgModalOpen(false);
      loadTabData();
    } catch (err) {
      toast.error(err.message || 'Failed to create package');
    }
  };

  const handleDeletePackage = async (id) => {
    if (!confirm('Are you sure you want to delete this package?')) return;
    try {
      await deletePackage(id);
      toast.success('Package deleted');
      loadTabData();
    } catch (err) {
      toast.error(err.message || 'Cannot delete item referenced by bookings. Deactivate it instead.');
    }
  };

  // Booking status update
  const handleUpdateBookingStatus = async (bookingId, newStatus) => {
    try {
      await updateBookingStatus(bookingId, newStatus);
      toast.success(`Booking status transitioned to ${newStatus}`);
      loadTabData();
    } catch (err) {
      toast.error(err.message || 'Invalid state transition rejected');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-amber-600 font-bold text-xs uppercase tracking-wider flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 text-amber-500" />
            Administrative Control Center
          </span>
          <h1 className="text-3xl font-extrabold text-gray-900 mt-1">TripMate Management Console</h1>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === 'destinations' && (
            <button
              onClick={() => setDestModalOpen(true)}
              className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-500/20"
            >
              <Plus className="w-4 h-4" /> Add Destination
            </button>
          )}
          {activeTab === 'packages' && (
            <button
              onClick={() => setPkgModalOpen(true)}
              className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-500/20"
            >
              <Plus className="w-4 h-4" /> Create Package
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 flex gap-2 sm:gap-6 overflow-x-auto text-xs font-bold">
        {[
          { id: 'overview', label: 'Overview Metrics' },
          { id: 'destinations', label: 'Destinations' },
          { id: 'packages', label: 'Packages' },
          { id: 'bookings', label: 'All Bookings' },
          { id: 'reviews', label: 'Moderate Reviews' },
          { id: 'audit', label: 'Audit Trail' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`pb-3 px-1 border-b-2 whitespace-nowrap transition-colors ${
              activeTab === tab.id
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && stats && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex items-center justify-between">
              <div>
                <span className="text-[11px] text-gray-400 font-bold uppercase">Total Revenue</span>
                <span className="text-2xl font-black text-emerald-600 block mt-1">
                  {formatCurrency(stats.totalRevenue)}
                </span>
                <span className="text-[10px] text-gray-400">Confirmed & Completed</span>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <IndianRupee className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex items-center justify-between">
              <div>
                <span className="text-[11px] text-gray-400 font-bold uppercase">Total Bookings</span>
                <span className="text-2xl font-black text-gray-900 block mt-1">
                  {stats.totalBookings}
                </span>
                <span className="text-[10px] text-gray-400">All reservations</span>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <Calendar className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex items-center justify-between">
              <div>
                <span className="text-[11px] text-gray-400 font-bold uppercase">Destinations</span>
                <span className="text-2xl font-black text-gray-900 block mt-1">
                  {stats.totalDestinations}
                </span>
                <span className="text-[10px] text-gray-400">Active catalog</span>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <MapPin className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex items-center justify-between">
              <div>
                <span className="text-[11px] text-gray-400 font-bold uppercase">Packages</span>
                <span className="text-2xl font-black text-gray-900 block mt-1">
                  {stats.totalPackages}
                </span>
                <span className="text-[10px] text-gray-400">Customizable tours</span>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <PackageIcon className="w-6 h-6" />
              </div>
            </div>
          </div>

          {/* Recent Bookings preview */}
          <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-4">
            <h3 className="font-extrabold text-base text-gray-900">Recent Customer Bookings</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-gray-100 text-gray-400 uppercase text-[10px]">
                    <th className="pb-3">Reference</th>
                    <th className="pb-3">Traveler</th>
                    <th className="pb-3">Destination</th>
                    <th className="pb-3">Locked Price</th>
                    <th className="pb-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {stats.recentBookings?.map((b) => (
                    <tr key={b.id} className="hover:bg-gray-50/50">
                      <td className="py-3 font-mono font-bold text-gray-900">{b.bookingRef}</td>
                      <td className="py-3 font-medium text-gray-800">{b.user?.name}</td>
                      <td className="py-3 text-gray-600">{b.destination?.name}</td>
                      <td className="py-3 font-black text-blue-600">{formatCurrency(b.lockedPrice)}</td>
                      <td className="py-3">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${STATUS_COLORS[b.status]}`}>
                          {b.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Destinations Management Tab */}
      {activeTab === 'destinations' && (
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50 text-gray-500 uppercase text-[10px]">
                  <th className="p-4">Destination</th>
                  <th className="p-4">Region / Country</th>
                  <th className="p-4">Starting Price</th>
                  <th className="p-4">Rating</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {destinations.map((d) => (
                  <tr key={d.id} className="hover:bg-gray-50/50">
                    <td className="p-4 font-bold text-gray-900">{d.name}</td>
                    <td className="p-4 text-gray-600">{d.region}, {d.country}</td>
                    <td className="p-4 font-black text-blue-600">{formatCurrency(d.startingPrice)}</td>
                    <td className="p-4 font-bold text-amber-500">★ {d.rating ? d.rating.toFixed(1) : 'New'}</td>
                    <td className="p-4">
                      <button
                        onClick={() => handleToggleDestinationActive(d)}
                        className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full ${
                          d.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {d.isActive ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="p-4 text-right">
                      <button
                        onClick={() => handleDeleteDestination(d.id)}
                        className="text-gray-400 hover:text-rose-600 p-1"
                        title="Delete (rejected if referenced)"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Packages Management Tab */}
      {activeTab === 'packages' && (
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50 text-gray-500 uppercase text-[10px]">
                  <th className="p-4">Package Title</th>
                  <th className="p-4">Destination</th>
                  <th className="p-4">Duration</th>
                  <th className="p-4">Base Price</th>
                  <th className="p-4">Discount</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {packages.map((p) => (
                  <tr key={p.id} className="hover:bg-gray-50/50">
                    <td className="p-4 font-bold text-gray-900">{p.title}</td>
                    <td className="p-4 text-gray-600">{p.destination?.name}</td>
                    <td className="p-4 font-medium">{p.duration} Days</td>
                    <td className="p-4 font-bold text-gray-900">{formatCurrency(p.basePrice)}</td>
                    <td className="p-4 text-emerald-600 font-bold">{p.discountPercent}% OFF</td>
                    <td className="p-4 text-right">
                      <button
                        onClick={() => handleDeletePackage(p.id)}
                        className="text-gray-400 hover:text-rose-600 p-1"
                        title="Delete (rejected if referenced)"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* All Bookings Tab */}
      {activeTab === 'bookings' && (
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50 text-gray-500 uppercase text-[10px]">
                  <th className="p-4">Ref</th>
                  <th className="p-4">Traveler</th>
                  <th className="p-4">Destination</th>
                  <th className="p-4">Departure</th>
                  <th className="p-4">Amount</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Tour Guide</th>
                  <th className="p-4">Change Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {bookings.map((b) => (
                  <tr key={b.id} className="hover:bg-gray-50/50">
                    <td className="p-4 font-mono font-bold text-gray-900">{b.bookingRef}</td>
                    <td className="p-4 font-medium">{b.user?.name}</td>
                    <td className="p-4 text-gray-600">{b.destination?.name}</td>
                    <td className="p-4 text-gray-600">{formatDate(b.travelDate)}</td>
                    <td className="p-4 font-black text-blue-600">{formatCurrency(b.lockedPrice)}</td>
                    <td className="p-4">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${STATUS_COLORS[b.status]}`}>
                        {b.status}
                      </span>
                    </td>
                    <td className="p-4">
                      <select
                        value={b.assignedGuideId || ''}
                        onChange={async (e) => {
                          try {
                            await assignGuideToBooking(b.id, e.target.value || null);
                            toast.success('Tour Guide assigned');
                            loadTabData();
                          } catch {
                            toast.error('Failed to assign guide');
                          }
                        }}
                        className="px-2 py-1 text-[11px] rounded-lg border border-gray-200 bg-white"
                      >
                        <option value="">Unassigned</option>
                        {guides.map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="p-4">
                      {/* State transition triggers */}
                      <div className="flex gap-1.5">
                        {b.status === 'PENDING_PAYMENT' && (
                          <button
                            onClick={() => handleUpdateBookingStatus(b.id, 'CONFIRMED')}
                            className="px-2 py-0.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-[10px] font-bold rounded"
                          >
                            Mark Confirmed
                          </button>
                        )}
                        {b.status === 'CONFIRMED' && (
                          <button
                            onClick={() => handleUpdateBookingStatus(b.id, 'COMPLETED')}
                            className="px-2 py-0.5 bg-blue-50 text-blue-700 hover:bg-blue-100 text-[10px] font-bold rounded"
                          >
                            Mark Completed
                          </button>
                        )}
                        {['PENDING_PAYMENT', 'CONFIRMED'].includes(b.status) && (
                          <button
                            onClick={() => handleUpdateBookingStatus(b.id, 'CANCELLED')}
                            className="px-2 py-0.5 bg-rose-50 text-rose-700 hover:bg-rose-100 text-[10px] font-bold rounded"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Reviews Tab */}
      {activeTab === 'reviews' && (
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50 text-gray-500 uppercase text-[10px]">
                  <th className="p-4">Destination</th>
                  <th className="p-4">User</th>
                  <th className="p-4">Rating</th>
                  <th className="p-4">Comment</th>
                  <th className="p-4">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {reviews.map((r) => (
                  <tr key={r.id} className="hover:bg-gray-50/50">
                    <td className="p-4 font-bold text-gray-900">{r.destination?.name}</td>
                    <td className="p-4 text-gray-700">{r.user?.name}</td>
                    <td className="p-4 font-bold text-amber-500">★ {r.rating} / 5</td>
                    <td className="p-4 text-gray-600 max-w-xs">{r.comment}</td>
                    <td className="p-4 text-gray-400">{formatDate(r.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Audit Log Tab */}
      {activeTab === 'audit' && (
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50 text-gray-500 uppercase text-[10px]">
                  <th className="p-4">Action</th>
                  <th className="p-4">Entity</th>
                  <th className="p-4">Entity ID</th>
                  <th className="p-4">IP Address</th>
                  <th className="p-4">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-gray-50/50">
                    <td className="p-4 font-bold text-blue-600">{log.action}</td>
                    <td className="p-4 font-medium text-gray-800">{log.entity}</td>
                    <td className="p-4 font-mono text-gray-500">{log.entityId || '–'}</td>
                    <td className="p-4 text-gray-400 font-mono">{log.ipAddress || '127.0.0.1'}</td>
                    <td className="p-4 text-gray-500">{formatDateTime(log.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal: New Destination */}
      {destModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 space-y-4 shadow-2xl">
            <h3 className="text-lg font-black text-gray-900">Add New Destination</h3>
            <form onSubmit={handleCreateDestination} className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-700">Destination Name</label>
                <input
                  type="text"
                  required
                  value={destForm.name}
                  onChange={(e) => setDestForm({ ...destForm, name: e.target.value })}
                  placeholder="e.g. Zurich"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-700">Region</label>
                  <input
                    type="text"
                    required
                    value={destForm.region}
                    onChange={(e) => setDestForm({ ...destForm, region: e.target.value })}
                    placeholder="e.g. Europe"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-700">Country</label>
                  <input
                    type="text"
                    required
                    value={destForm.country}
                    onChange={(e) => setDestForm({ ...destForm, country: e.target.value })}
                    placeholder="e.g. Switzerland"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-700">Starting Price (₹ INR)</label>
                <input
                  type="number"
                  required
                  value={destForm.startingPrice}
                  onChange={(e) => setDestForm({ ...destForm, startingPrice: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-700">Description</label>
                <textarea
                  rows="2"
                  value={destForm.description}
                  onChange={(e) => setDestForm({ ...destForm, description: e.target.value })}
                  placeholder="Overview of this travel destination..."
                  className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-700">Attractions (comma-separated)</label>
                <input
                  type="text"
                  value={destForm.attractions}
                  onChange={(e) => setDestForm({ ...destForm, attractions: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDestModalOpen(false)}
                  className="px-4 py-2 border border-gray-200 rounded-xl text-xs font-semibold text-gray-600 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold"
                >
                  Create Destination
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: New Package */}
      {pkgModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 space-y-4 shadow-2xl">
            <h3 className="text-lg font-black text-gray-900">Create Travel Package</h3>
            <form onSubmit={handleCreatePackage} className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-700">Target Destination</label>
                <select
                  value={pkgForm.destinationId}
                  onChange={(e) => setPkgForm({ ...pkgForm, destinationId: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                >
                  {destinations.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.country})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-700">Package Title</label>
                <input
                  type="text"
                  required
                  value={pkgForm.title}
                  onChange={(e) => setPkgForm({ ...pkgForm, title: e.target.value })}
                  placeholder="e.g. Royal Heritage 5-Day Retreat"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-700">Duration (Days)</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={pkgForm.duration}
                    onChange={(e) => setPkgForm({ ...pkgForm, duration: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-700">Base Price (₹)</label>
                  <input
                    type="number"
                    required
                    value={pkgForm.basePrice}
                    onChange={(e) => setPkgForm({ ...pkgForm, basePrice: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-700">Discount (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="90"
                    value={pkgForm.discountPercent}
                    onChange={(e) => setPkgForm({ ...pkgForm, discountPercent: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-700">Inclusions (comma-separated)</label>
                <input
                  type="text"
                  value={pkgForm.inclusions}
                  onChange={(e) => setPkgForm({ ...pkgForm, inclusions: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPkgModalOpen(false)}
                  className="px-4 py-2 border border-gray-200 rounded-xl text-xs font-semibold text-gray-600 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold"
                >
                  Publish Package
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
