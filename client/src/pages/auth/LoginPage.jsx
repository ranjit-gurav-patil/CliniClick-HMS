import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Mail, Lock, ShieldCheck, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { BrandLogo } from '../../components/brand/BrandLogo.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { loginUser, clearAuthError } from '../../features/auth/authSlice.js';
import { getHomePathForRole } from '../../constants/roles.js';

export function LoginPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { loading, error } = useSelector((state) => state.auth);
  const { branding } = useSelector((state) => state.ui);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    dispatch(clearAuthError());
  }, [dispatch]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const res = await dispatch(loginUser({ email, password }));
    if (loginUser.fulfilled.match(res)) {
      const user = res.payload.user;
      if (user?.mustChangePassword) {
        navigate('/change-password', { replace: true });
        return;
      }
      const target = location.state?.from || getHomePathForRole(user?.role);
      navigate(target, { replace: true });
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-slate-50">
      {/* Left Welcome Panel */}
      <div className="hidden lg:flex lg:col-span-6 bg-slate-950 text-white relative overflow-hidden flex-col justify-between p-12">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,_rgba(20,184,166,0.22),_transparent_55%),radial-gradient(ellipse_at_bottom_right,_rgba(14,165,233,0.16),_transparent_55%)] pointer-events-none" />
        <div className="relative">
          <Link to="/">
            <BrandLogo
              size="lg"
              variant="light"
              branding={branding}
              preferHospitalLogo={branding?.hasCustomLogo}
            />
          </Link>
        </div>

        <div className="relative max-w-md space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/15 border border-teal-400/30 text-teal-200 text-xs font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" />
            Private Hospital Portal
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight leading-snug">
            Everything doctors, staff, and patients need — in one calm workspace.
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            Once you sign in, you will automatically land on your own home screen with the departments,
            appointments, reports, and tools assigned to you.
          </p>
        </div>

        <div className="relative flex items-center justify-between text-xs text-slate-400 border-t border-slate-800 pt-6">
          <span>Confidential & Activity-Tracked Access</span>
          {branding?.hasCustomLogo && (
            <span>
              Powered by <strong className="text-teal-300">Dysonway HMS</strong>
            </span>
          )}
        </div>
      </div>

      {/* Right Login Form */}
      <div className="lg:col-span-6 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-7">
          <div className="lg:hidden flex justify-center">
            <BrandLogo
              size="md"
              branding={branding}
              preferHospitalLogo={branding?.hasCustomLogo}
            />
          </div>

          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-soft p-7 sm:p-8 space-y-6">
            <div>
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-brand-700 transition mb-4"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to home page
              </Link>
              <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">Sign in to your account</h2>
              <p className="text-sm text-slate-500 mt-1">
                Enter the email and password provided by your hospital.
              </p>
            </div>

            {error && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label="Email Address"
                type="email"
                required
                autoComplete="email"
                icon={Mail}
                placeholder="name@hospital.in"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />

              <div className="relative">
                <Input
                  label="Password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  icon={Lock}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-[34px] text-slate-400 hover:text-slate-700 p-1"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              <Button type="submit" size="lg" loading={loading} className="w-full mt-2">
                Sign In
              </Button>
            </form>

            <p className="text-[11px] text-slate-500 text-center leading-relaxed">
              Need help signing in or forgot your password? Please contact your hospital front desk or
              administrator.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
