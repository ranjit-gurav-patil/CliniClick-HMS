import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Lock, ShieldAlert, Eye, EyeOff, CheckCircle2, Circle } from 'lucide-react';
import { BrandLogo } from '../../components/brand/BrandLogo.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { api, getApiErrorMessage } from '../../api/axios.js';
import { markPasswordChanged, logoutUser } from '../../features/auth/authSlice.js';
import { addToast } from '../../features/ui/uiSlice.js';
import { getHomePathForRole } from '../../constants/roles.js';

function PasswordField({ label, value, onChange, show, onToggle, required = true, placeholder = '' }) {
  return (
    <div className="relative">
      <Input
        label={label}
        type={show ? 'text' : 'password'}
        required={required}
        icon={Lock}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        className="pr-10"
      />
      <button
        type="button"
        onClick={onToggle}
        className="absolute right-3 top-[34px] text-slate-400 hover:text-slate-700 p-1"
        aria-label={show ? `Hide ${label}` : `Show ${label}`}
      >
        {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
      </button>
    </div>
  );
}

export function ChangePasswordPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth.user);
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [visible, setVisible] = useState({ current: false, next: false, confirm: false });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState([]);

  const rules = [
    { label: 'At least 8 characters', ok: form.newPassword.length >= 8 },
    { label: 'One uppercase letter (A-Z)', ok: /[A-Z]/.test(form.newPassword) },
    { label: 'One lowercase letter (a-z)', ok: /[a-z]/.test(form.newPassword) },
    { label: 'One number (0-9)', ok: /\d/.test(form.newPassword) },
    {
      label: 'Different from current password',
      ok: Boolean(form.newPassword) && form.newPassword !== form.currentPassword,
    },
    {
      label: 'Matches confirm password',
      ok: Boolean(form.confirmPassword) && form.newPassword === form.confirmPassword,
    },
  ];

  const allRulesValid = rules.every((r) => r.ok);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setFieldErrors([]);

    if (!allRulesValid) {
      const failing = rules.filter((r) => !r.ok).map((r) => r.label);
      setError('Please meet all password requirements below.');
      setFieldErrors(failing);
      return;
    }

    setLoading(true);
    try {
      const res = await api.post('/auth/change-password', {
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });
      dispatch(markPasswordChanged({ accessToken: res.data?.data?.accessToken }));
      dispatch(addToast({ type: 'success', title: 'Password Updated', message: 'Your account is now secured.' }));
      navigate(getHomePathForRole(user?.role), { replace: true });
    } catch (err) {
      const serverErrors = err?.response?.data?.errors;
      setError(getApiErrorMessage(err, 'Could not update password.'));
      if (Array.isArray(serverErrors) && serverErrors.length > 0) {
        setFieldErrors(serverErrors.map((item) => item.message));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200/80 shadow-soft p-8 space-y-6">
        <div className="flex justify-center">
          <BrandLogo size="md" />
        </div>

        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-900">
            <p className="font-bold">Password update required</p>
            <p className="mt-0.5 opacity-90">
              For security, please replace your initial or temporary password before entering the system.
            </p>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 space-y-1">
            <p className="font-bold">{error}</p>
            {fieldErrors.length > 1 && (
              <ul className="list-disc pl-4 space-y-0.5 font-medium">
                {fieldErrors.map((msg) => (
                  <li key={msg}>{msg}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <PasswordField
            label="Current Password"
            show={visible.current}
            onToggle={() => setVisible((v) => ({ ...v, current: !v.current }))}
            value={form.currentPassword}
            onChange={(e) => setForm({ ...form, currentPassword: e.target.value })}
          />
          <PasswordField
            label="New Password"
            show={visible.next}
            onToggle={() => setVisible((v) => ({ ...v, next: !v.next }))}
            value={form.newPassword}
            onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
          />
          <PasswordField
            label="Confirm New Password"
            show={visible.confirm}
            onToggle={() => setVisible((v) => ({ ...v, confirm: !v.confirm }))}
            value={form.confirmPassword}
            onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
          />

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {rules.map((rule) => (
              <div
                key={rule.label}
                className={`flex items-center gap-1.5 text-[11px] font-medium ${
                  rule.ok ? 'text-emerald-700' : 'text-slate-500'
                }`}
              >
                {rule.ok ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                ) : (
                  <Circle className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                )}
                <span>{rule.label}</span>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-3 pt-2">
            <Button type="submit" loading={loading} className="flex-1">
              Update Password
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={async () => {
                await dispatch(logoutUser());
                navigate('/login');
              }}
            >
              Sign Out
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
