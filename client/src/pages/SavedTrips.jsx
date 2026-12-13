import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Trash2, MapPin, Clock, ArrowRight, Bookmark } from 'lucide-react';
import { getSavedItems, removeSavedItem } from '../api/savedItems';
import { formatCurrency } from '../utils/formatCurrency';
import toast from 'react-hot-toast';

export default function SavedTrips() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchItems();
  }, []);

  const fetchItems = async () => {
    setLoading(true);
    try {
      const res = await getSavedItems();
      setItems(res.data || []);
    } catch (err) {
      toast.error('Failed to load saved items');
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = async (id) => {
    try {
      await removeSavedItem(id);
      setItems(items.filter((item) => item.id !== id));
      toast.success('Removed from saved items');
    } catch (err) {
      toast.error('Could not remove item');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <span className="text-rose-500 font-semibold text-xs tracking-wider uppercase">
          Your Wishlist
        </span>
        <h1 className="text-3xl font-extrabold text-gray-900 mt-1">Saved Travel Items</h1>
        <p className="text-xs text-gray-500 mt-1">
          Quickly return to destinations, holiday packages, and itineraries you saved for later.
        </p>
      </div>

      {loading ? (
        <div className="text-center py-16">
          <div className="w-8 h-8 border-4 border-rose-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
          <p className="text-xs text-gray-500">Loading saved items...</p>
        </div>
      ) : items.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-3xl border border-gray-100 space-y-3">
          <Heart className="w-12 h-12 text-gray-300 mx-auto" />
          <h3 className="text-base font-bold text-gray-800">Your saved list is empty</h3>
          <p className="text-xs text-gray-500 max-w-sm mx-auto">
            Browse our destinations or packages and click the heart icon to save them here!
          </p>
          <Link
            to="/destinations"
            className="mt-2 inline-block px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold"
          >
            Explore Destinations
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((item) => {
            const dest = item.destination;
            const pkg = item.package;
            const itin = item.itinerary;

            return (
              <div
                key={item.id}
                className="bg-white rounded-3xl border border-gray-100 overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
              >
                <div>
                  {dest && (
                    <>
                      <div className="h-40 relative overflow-hidden bg-gray-100">
                        <img
                          src={dest.image}
                          alt={dest.name}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.target.src = 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=600&q=80';
                          }}
                        />
                        <span className="absolute top-3 left-3 bg-white/90 text-gray-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                          Destination
                        </span>
                      </div>
                      <div className="p-5">
                        <h3 className="font-bold text-base text-gray-900">{dest.name}</h3>
                        <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-blue-500" />
                          {dest.country} ({dest.region})
                        </p>
                        <span className="text-xs font-black text-blue-600 block mt-2">
                          From {formatCurrency(dest.startingPrice)}
                        </span>
                      </div>
                    </>
                  )}

                  {pkg && (
                    <div className="p-5 space-y-2">
                      <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wider bg-blue-50 px-2 py-0.5 rounded-md">
                        Package
                      </span>
                      <h3 className="font-bold text-base text-gray-900">{pkg.title}</h3>
                      <p className="text-xs text-gray-500 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-blue-500" />
                        {pkg.duration} Days · {pkg.destination?.name}
                      </p>
                      <span className="text-xs font-black text-blue-600 block">
                        {formatCurrency(pkg.basePrice)}
                      </span>
                    </div>
                  )}

                  {itin && (
                    <div className="p-5 space-y-2">
                      <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider bg-indigo-50 px-2 py-0.5 rounded-md">
                        Custom Itinerary
                      </span>
                      <h3 className="font-bold text-base text-gray-900">{itin.title}</h3>
                      <p className="text-xs text-gray-500">
                        {itin.travelType} · {itin.days?.length} Days
                      </p>
                      <span className="text-xs font-black text-blue-600 block">
                        Est. {formatCurrency(itin.totalCost)}
                      </span>
                    </div>
                  )}
                </div>

                <div className="p-5 pt-0 flex items-center justify-between border-t border-gray-50 mt-2">
                  <button
                    onClick={() => handleRemove(item.id)}
                    className="text-gray-400 hover:text-rose-600 text-xs font-medium flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove
                  </button>

                  {dest && (
                    <Link
                      to={`/destinations/${dest.slug}`}
                      className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1"
                    >
                      View Destination <ArrowRight className="w-3 h-3" />
                    </Link>
                  )}

                  {pkg && (
                    <Link
                      to={`/packages/${pkg.slug}`}
                      className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1"
                    >
                      View Package <ArrowRight className="w-3 h-3" />
                    </Link>
                  )}

                  {itin && (
                    <Link
                      to="/dashboard?tab=itineraries"
                      className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1"
                    >
                      View Itinerary <ArrowRight className="w-3 h-3" />
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
