import { useState } from 'react';
import { Mail, Phone, MapPin, Send } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card } from '../components/ui/Card';

const contactInfo = [
  { icon: Mail, label: 'Email', value: 'contact@tripmate.com' },
  { icon: Phone, label: 'Phone', value: '+91 7414946357' },
  { icon: MapPin, label: 'Address', value: 'Pune, India' },
];

export default function Contact() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.subject || !form.message) {
      toast.error('Please fill in all fields');
      return;
    }
    setLoading(true);
    try {
      // TODO: POST to /api/contact
      await new Promise((r) => setTimeout(r, 800));
      toast.success('Message sent! We\'ll get back to you soon.');
      setForm({ name: '', email: '', subject: '', message: '' });
    } catch {
      toast.error('Failed to send message. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="mx-auto max-w-7xl px-4">
        <h1 className="mb-2 text-center text-3xl font-bold text-gray-900">Get in Touch</h1>
        <p className="mb-10 text-center text-gray-600">
          Have questions or need help planning your trip? We'd love to hear from you.
        </p>

        <div className="grid gap-8 md:grid-cols-2">
          {/* ── Contact Form ── */}
          <Card className="rounded-xl p-6 shadow-md">
            <h2 className="mb-4 text-xl font-semibold text-gray-900">Send a Message</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="name" className="mb-1 block text-sm font-medium text-gray-700">
                  Name
                </label>
                <Input
                  id="name"
                  name="name"
                  placeholder="Your name"
                  value={form.name}
                  onChange={handleChange}
                />
              </div>
              <div>
                <label htmlFor="email" className="mb-1 block text-sm font-medium text-gray-700">
                  Email
                </label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={handleChange}
                />
              </div>
              <div>
                <label htmlFor="subject" className="mb-1 block text-sm font-medium text-gray-700">
                  Subject
                </label>
                <Input
                  id="subject"
                  name="subject"
                  placeholder="How can we help?"
                  value={form.subject}
                  onChange={handleChange}
                />
              </div>
              <div>
                <label htmlFor="message" className="mb-1 block text-sm font-medium text-gray-700">
                  Message
                </label>
                <textarea
                  id="message"
                  name="message"
                  rows={5}
                  placeholder="Write your message…"
                  value={form.message}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-gray-200 px-4 py-3 text-gray-800 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                />
              </div>
              <Button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                <Send className="h-5 w-5" />
                {loading ? 'Sending…' : 'Send Message'}
              </Button>
            </form>
          </Card>

          {/* ── Info + Map ── */}
          <div className="space-y-6">
            {/* Info Cards */}
            {contactInfo.map((info) => (
              <Card key={info.label} className="flex items-center gap-4 rounded-xl p-5 shadow-md">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-600">
                  <info.icon className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-sm text-gray-500">{info.label}</p>
                  <p className="font-medium text-gray-900">{info.value}</p>
                </div>
              </Card>
            ))}

            {/* OpenStreetMap Embed - Pune, India */}
            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-md">
              <iframe
                title="TripMate Pune Office Map"
                src="https://www.openstreetmap.org/export/embed.html?bbox=73.7867%2C18.4604%2C73.9267%2C18.5804&layer=mapnik&marker=18.5204%2C73.8567"
                className="h-64 w-full border-0"
                loading="lazy"
              />
              <div className="flex items-center justify-between bg-gray-50 px-4 py-2 text-xs text-gray-600">
                <span>Pune, Maharashtra, India</span>
                <a
                  href="https://www.openstreetmap.org/?mlat=18.5204&mlon=73.8567#map=13/18.5204/73.8567"
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-blue-600 hover:underline"
                >
                  Open in OpenStreetMap
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
