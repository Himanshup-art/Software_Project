import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Calendar,
  Users,
  Backpack,
  Heart,
  Brain,
  DollarSign,
  Sliders,
  Shield,
  Send,
  MapPin,
  Star,
} from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import StarRating from '../components/common/StarRating';
import PriceTag from '../components/common/PriceTag';

const popularDestinations = [
  {
    id: 1,
    slug: 'santorini',
    name: 'Santorini, Greece',
    image: '/images/santorini.jpg',
    rating: 4.8,
    startingPrice: 120000,
  },
  {
    id: 2,
    slug: 'bali',
    name: 'Bali, Indonesia',
    image: '/images/bali.jpg',
    rating: 4.7,
    startingPrice: 45000,
  },
  {
    id: 3,
    slug: 'tokyo',
    name: 'Tokyo, Japan',
    image: '/images/tokyo.jpg',
    rating: 4.9,
    startingPrice: 150000,
  },
  {
    id: 4,
    slug: 'goa',
    name: 'Goa, India',
    image: '/images/goa.jpg',
    rating: 4.6,
    startingPrice: 15000,
  },
];

const tripTypes = [
  {
    icon: Backpack,
    title: 'Solo Adventure',
    description: 'Explore the world at your own pace. Discover hidden gems and create unforgettable memories.',
    link: '/destinations?type=solo',
  },
  {
    icon: Heart,
    title: 'Couple Retreat',
    description: 'Romantic getaways designed for two. Beach sunsets, candlelight dinners, and shared adventures.',
    link: '/destinations?type=couple',
  },
  {
    icon: Users,
    title: 'Group Expedition',
    description: 'Fun-filled trips with friends and family. Group discounts and curated group activities.',
    link: '/destinations?type=group',
  },
];

const stats = [
  { value: '500+', label: 'Destinations' },
  { value: '10K+', label: 'Happy Travelers' },
  { value: '4.8★', label: 'Average Rating' },
  { value: '24/7', label: 'Support' },
];

const features = [
  {
    icon: Brain,
    title: 'AI-Powered Planning',
    description: 'Our smart algorithm crafts personalized itineraries based on your preferences, budget, and travel style.',
  },
  {
    icon: DollarSign,
    title: 'Best Prices',
    description: 'Get the most competitive prices with our price-lock guarantee and exclusive member discounts.',
  },
  {
    icon: Sliders,
    title: 'Fully Customizable',
    description: 'Tailor every aspect of your trip — accommodations, activities, transport, and dining.',
  },
  {
    icon: Shield,
    title: 'Secure Payments',
    description: 'Book with confidence using our encrypted payment gateway with full refund protection.',
  },
];

export default function Home() {
  const navigate = useNavigate();
  const [destination, setDestination] = useState('');
  const [date, setDate] = useState('');
  const [travelers, setTravelers] = useState('2');
  const [email, setEmail] = useState('');

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (destination.trim()) params.set('search', destination.trim());
    if (date) params.set('date', date);
    if (travelers) params.set('travelers', travelers);
    navigate(`/destinations?${params.toString()}`);
  };

  return (
    <div className="min-h-screen">
      {/* ───── Hero Section ───── */}
      <section className="relative bg-gradient-to-r from-blue-600 to-blue-800 py-24 md:py-32">
        <div className="mx-auto max-w-7xl px-4 text-center text-white">
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl md:text-6xl">
            Discover Your Perfect Journey
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-blue-100">
            AI-powered travel planning that crafts personalized itineraries, finds the best deals, and turns your dream trips into reality.
          </p>

          {/* Search Card */}
          <form onSubmit={handleSearch} className="mx-auto mt-10 max-w-4xl rounded-xl bg-white p-4 shadow-xl md:p-6">
            <div className="grid gap-4 md:grid-cols-4">
              <div className="relative">
                <MapPin className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  list="popular-dest-list"
                  placeholder="Where to?"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  className="w-full rounded-lg border border-gray-200 py-3 pl-10 pr-4 text-gray-800 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                />
                <datalist id="popular-dest-list">
                  <option value="Santorini" />
                  <option value="Bali" />
                  <option value="Tokyo" />
                  <option value="Dubai" />
                  <option value="Goa" />
                  <option value="Manali" />
                  <option value="Jaipur" />
                  <option value="Kerala" />
                </datalist>
              </div>

              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-lg border border-gray-200 py-3 pl-10 pr-4 text-gray-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                />
              </div>

              <div className="relative">
                <Users className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                <select
                  value={travelers}
                  onChange={(e) => setTravelers(e.target.value)}
                  className="w-full appearance-none rounded-lg border border-gray-200 bg-white py-3 pl-10 pr-4 text-gray-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? 'Traveler' : 'Travelers'}
                    </option>
                  ))}
                </select>
              </div>

              <Button
                type="submit"
                className="flex items-center justify-center gap-2 rounded-lg bg-blue-600 py-3 text-white hover:bg-blue-700"
              >
                <Search className="h-5 w-5" />
                Search
              </Button>
            </div>
          </form>
        </div>
      </section>

      {/* ───── Popular Destinations ───── */}
      <section className="mx-auto max-w-7xl px-4 py-16">
        <h2 className="mb-8 text-center text-3xl font-bold text-gray-900">
          Popular Destinations
        </h2>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {popularDestinations.map((dest) => (
            <Link key={dest.id} to={`/destinations/${dest.slug}`} className="block">
            <Card className="group overflow-hidden rounded-xl transition hover:shadow-lg">
              <div className="relative h-48 overflow-hidden">
                <img
                  src={dest.image}
                  alt={dest.name}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
                />
              </div>
              <div className="p-4">
                <h3 className="text-lg font-semibold text-gray-900">{dest.name}</h3>
                <div className="mt-1">
                  <StarRating rating={dest.rating} />
                </div>
                <div className="mt-2">
                  <PriceTag price={dest.startingPrice} label="Starting from" />
                </div>
              </div>
            </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* ───── Trip Types ───── */}
      <section className="bg-gray-50 py-16">
        <div className="mx-auto max-w-7xl px-4">
          <h2 className="mb-8 text-center text-3xl font-bold text-gray-900">
            Plan Your Perfect Trip
          </h2>
          <div className="grid gap-6 md:grid-cols-3">
            {tripTypes.map((type) => (
              <Card key={type.title} className="rounded-xl p-6 text-center transition hover:shadow-lg">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blue-100 text-blue-600">
                  <type.icon className="h-8 w-8" />
                </div>
                <h3 className="mt-4 text-xl font-semibold text-gray-900">{type.title}</h3>
                <p className="mt-2 text-gray-600">{type.description}</p>
                <Link
                  to={type.link}
                  className="mt-4 inline-block font-medium text-blue-600 hover:text-blue-700"
                >
                  Plan Now →
                </Link>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* ───── Stats Strip ───── */}
      <section className="bg-blue-600 py-12 text-white">
        <div className="mx-auto max-w-7xl px-4">
          <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
            {stats.map((stat) => (
              <div key={stat.label} className="text-center">
                <p className="text-3xl font-extrabold md:text-4xl">{stat.value}</p>
                <p className="mt-1 text-blue-100">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ───── Why TripMate ───── */}
      <section className="mx-auto max-w-7xl px-4 py-16">
        <h2 className="mb-8 text-center text-3xl font-bold text-gray-900">
          Why TripMate?
        </h2>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature) => (
            <Card key={feature.title} className="rounded-xl p-6 text-center transition hover:shadow-lg">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-blue-100 text-blue-600">
                <feature.icon className="h-7 w-7" />
              </div>
              <h3 className="mt-4 text-lg font-semibold text-gray-900">{feature.title}</h3>
              <p className="mt-2 text-sm text-gray-600">{feature.description}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* ───── Newsletter CTA ───── */}
      <section className="bg-gradient-to-r from-blue-600 to-blue-800 py-16">
        <div className="mx-auto max-w-2xl px-4 text-center text-white">
          <h2 className="text-3xl font-bold">Get Travel Inspiration</h2>
          <p className="mt-2 text-blue-100">
            Subscribe to our newsletter and receive exclusive deals, travel tips, and destination guides.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg px-4 py-3 text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-300 sm:max-w-sm"
            />
            <Button className="flex items-center justify-center gap-2 rounded-lg bg-amber-500 px-6 py-3 font-semibold text-white hover:bg-amber-600">
              <Send className="h-5 w-5" />
              Subscribe
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
