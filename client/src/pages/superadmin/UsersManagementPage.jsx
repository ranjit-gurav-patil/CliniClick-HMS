import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Plus, Search, Unlock, UserCheck, UserX, KeyRound } from 'lucide-react';
import { api, getApiErrorMessage } from '../../api/axios.js';
import { addToast } from '../../features/ui/uiSlice.js';
import { Card } from '../../components/ui/Card.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { Input, Select } from '../../components/ui/Input.jsx';
import { Modal } from '../../components/ui/Modal.jsx';
import { Spinner, EmptyState } from '../../components/ui/Feedback.jsx';
import { ROLE_LABELS, ROLE_BADGE_TONES } from '../../constants/roles.js';

export function UsersManagementPage() {
  const dispatch = useDispatch();
  const currentUser = useSelector((state) => state.auth.user);
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [page, setPage] = useState(1);

  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    role: 'DOCTOR',
    employeeCode: '',
    password: '',
    mustChangePassword: true,
  });

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/users', {
        params: { page, limit: 12, search: search || undefined, role: roleFilter || undefined },
      });
      setUsers(res.data?.data?.items || []);
      setPagination(res.data?.data?.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Error', message: getApiErrorMessage(err) }));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [page, roleFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    load();
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      await api.post('/users', form);
      dispatch(addToast({ type: 'success', title: 'User Created', message: `${form.email} added.` }));
      setCreateOpen(false);
      setForm({ fullName: '', email: '', phone: '', role: 'DOCTOR', employeeCode: '', password: '', mustChangePassword: true });
      load();
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Create Failed', message: getApiErrorMessage(err) }));
    } finally {
      setCreating(false);
    }
  };

  const patchUser = async (id, payload, message) => {
    try {
      await api.patch(`/users/${id}`, payload);
      dispatch(addToast({ type: 'success', title: 'Updated', message }));
      load();
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Failed', message: getApiErrorMessage(err) }));
    }
  };

  const availableRoles = Object.keys(ROLE_LABELS).filter(
    (code) => currentUser?.role === 'SUPERADMIN' || code !== 'SUPERADMIN'
  );

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-brand-700">Team & Patients</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 mt-1">
            Staff & Logins
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Create login accounts for doctors, nurses, reception, pharmacy, lab, staff, and patients.
          </p>
        </div>
        <Button icon={Plus} onClick={() => setCreateOpen(true)}>
          Add Person
        </Button>
      </div>

      <Card padding="p-4">
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <Input
              icon={Search}
              placeholder="Search name, email, or employee code..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select
            className="sm:w-52"
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Roles</option>
            {Object.keys(ROLE_LABELS).map((code) => (
              <option key={code} value={code}>
                {ROLE_LABELS[code]}
              </option>
            ))}
          </Select>
          <Button type="submit" variant="secondary">
            Filter
          </Button>
        </form>
      </Card>

      <Card padding="p-0" className="overflow-hidden">
        {loading ? (
          <Spinner label="Loading users..." />
        ) : users.length === 0 ? (
          <EmptyState title="No users found" description="Create your first hospital user account above." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-5">User</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Last Login</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {users.map((u) => {
                  const locked = u.lockUntil && new Date(u.lockUntil).getTime() > Date.now();
                  return (
                    <tr key={u._id} className="hover:bg-slate-50/60">
                      <td className="py-3.5 px-5">
                        <p className="font-semibold text-slate-900">{u.fullName}</p>
                        <p className="text-xs text-slate-500">{u.email}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge tone={ROLE_BADGE_TONES[u.role] || 'slate'}>{ROLE_LABELS[u.role] || u.role}</Badge>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap gap-1.5">
                          <Badge tone={u.isActive ? 'emerald' : 'slate'}>
                            {u.isActive ? 'Active' : 'Disabled'}
                          </Badge>
                          {locked && <Badge tone="rose">Locked</Badge>}
                          {u.mustChangePassword && <Badge tone="amber">Pwd Reset Req</Badge>}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-500 whitespace-nowrap">
                        {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : 'Never'}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {locked && (
                            <Button
                              size="sm"
                              variant="ghost"
                              icon={Unlock}
                              onClick={() => patchUser(u._id, { unlockAccount: true }, 'Account unlocked')}
                            >
                              Unlock
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="ghost"
                            icon={KeyRound}
                            onClick={() =>
                              patchUser(
                                u._id,
                                { mustChangePassword: true },
                                `${u.email} must change password on next login`
                              )
                            }
                            title="Require password change"
                          />
                          {u._id !== currentUser?.id && (
                            <Button
                              size="sm"
                              variant="ghost"
                              icon={u.isActive ? UserX : UserCheck}
                              onClick={() =>
                                patchUser(
                                  u._id,
                                  { isActive: !u.isActive },
                                  `Account ${!u.isActive ? 'activated' : 'disabled'}`
                                )
                              }
                            >
                              {u.isActive ? 'Disable' : 'Enable'}
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {pagination.totalPages > 1 && (
          <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>
              Page {pagination.page} of {pagination.totalPages} ({pagination.total} users)
            </span>
            <div className="flex gap-2">
              <Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Prev
              </Button>
              <Button
                size="sm"
                variant="secondary"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </Card>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create User Account">
        <form onSubmit={handleCreate} className="space-y-4">
          <Input
            label="Full Name"
            required
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
          />
          <Input
            label="Email Address"
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Role"
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
            >
              {availableRoles.map((code) => (
                <option key={code} value={code}>
                  {ROLE_LABELS[code]}
                </option>
              ))}
            </Select>
            <Input
              label="Employee Code"
              placeholder="Optional"
              value={form.employeeCode}
              onChange={(e) => setForm({ ...form, employeeCode: e.target.value })}
            />
          </div>
          <Input
            label="Phone"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
          <Input
            label="Temporary Password"
            type="password"
            required
            hint="Minimum 8 characters. User will be prompted to change on first sign-in."
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={form.mustChangePassword}
              onChange={(e) => setForm({ ...form, mustChangePassword: e.target.checked })}
              className="rounded border-slate-300 text-brand-700"
            />
            Force password change on initial login
          </label>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button variant="secondary" type="button" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={creating}>
              Create Account
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
