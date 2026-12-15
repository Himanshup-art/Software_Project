import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Plane, Mail, Lock, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card } from '../components/ui/Card';
import { useAuth } from '../hooks/useAuth';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const returnUrl = location.state?.returnUrl || '/';

  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const validate = () => {
    const errs = {};
    if (!form.email.trim()) {
      errs.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      errs.email = 'Enter a valid email address';
    }
    if (!form.password) {
      errs.password = 'Password is required';
    }
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    setLoading(true);
    try {
      const data = await login({ email: form.email, password: form.password });
      const role = data?.user?.role;
      if (returnUrl === '/' && role === 'ADMIN') {
        navigate('/admin', { replace: true });
      } else if (returnUrl === '/' && role === 'TOUR_GUIDE') {
        navigate('/guide', { replace: true });
      } else {
        navigate(returnUrl, { replace: true });
      }
    } catch (err) {
      // AuthContext already displays the error toast
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-blue-50 to-blue-100 px-4 py-12">
      <Card className="w-full max-w-md rounded-xl p-8 shadow-lg">
        {/* Logo */}
        <div className="mb-6 flex items-center justify-center gap-2 text-blue-600">
          <Plane className="h-8 w-8" />
          <span className="text-2xl font-bold">TripMate</span>
        </div>

        <h2 className="mb-6 text-center text-2xl font-bold text-gray-900">Welcome Back</h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Email */}
          <div>
            <label htmlFor="email" className="mb-1 block text-sm font-medium text-gray-700">
              Email
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={handleChange}
                className="pl-10"
              />
            </div>
            {errors.email && <p className="mt-1 text-sm text-red-500">{errors.email}</p>}
          </div>

          {/* Password */}
          <div>
            <label htmlFor="password" className="mb-1 block text-sm font-medium text-gray-700">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
              <Input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                value={form.password}
                onChange={handleChange}
                className="pl-10 pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
            {errors.password && <p className="mt-1 text-sm text-red-500">{errors.password}</p>}
          </div>

          {/* Submit */}
          <Button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-blue-600 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {loading ? 'Signing In…' : 'Sign In'}
          </Button>
        </form>

        {/* Demo Credentials */}
        <div className="mt-6 rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-gray-700 space-y-2">
          <p className="font-semibold text-blue-800">Demo Credentials (Click to auto-fill)</p>
          <div className="flex flex-col gap-1.5 text-xs">
            <button
              type="button"
              onClick={() => setForm({ email: 'admin@tripmate.com', password: 'Admin@123' })}
              className="text-left hover:text-blue-700 underline-offset-2 hover:underline"
            >
              <span className="font-semibold">Agency Admin:</span> admin@tripmate.com / Admin@123
            </button>
            <button
              type="button"
              onClick={() => setForm({ email: 'guide@tripmate.com', password: 'Guide@123' })}
              className="text-left hover:text-blue-700 underline-offset-2 hover:underline"
            >
              <span className="font-semibold">Tour Guide:</span> guide@tripmate.com / Guide@123
            </button>
            <button
              type="button"
              onClick={() => setForm({ email: 'user@tripmate.com', password: 'User@123' })}
              className="text-left hover:text-blue-700 underline-offset-2 hover:underline"
            >
              <span className="font-semibold">Traveler:</span> user@tripmate.com / User@123
            </button>
          </div>
        </div>

        {/* Register Link */}
        <p className="mt-6 text-center text-sm text-gray-600">
          Don&apos;t have an account?{' '}
          <Link to="/register" className="font-medium text-blue-600 hover:text-blue-700">
            Register
          </Link>
        </p>
      </Card>
    </div>
  );
}
