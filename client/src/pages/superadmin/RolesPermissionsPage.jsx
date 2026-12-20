import React, { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Shield, Save, Lock } from 'lucide-react';
import { api, getApiErrorMessage } from '../../api/axios.js';
import { addToast } from '../../features/ui/uiSlice.js';
import { Card } from '../../components/ui/Card.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Spinner } from '../../components/ui/Feedback.jsx';

export function RolesPermissionsPage() {
  const dispatch = useDispatch();
  const [roles, setRoles] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [selectedRoleId, setSelectedRoleId] = useState(null);
  const [draftPerms, setDraftPerms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [rolesRes, permsRes] = await Promise.all([api.get('/roles'), api.get('/roles/permissions')]);
      const roleList = rolesRes.data?.data?.roles || [];
      setRoles(roleList);
      setPermissions(permsRes.data?.data?.permissions || []);
      const initial = roleList.find((r) => r.code !== 'SUPERADMIN') || roleList[0];
      if (initial) {
        setSelectedRoleId(initial._id);
        setDraftPerms(initial.permissions || []);
      }
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Load failed', message: getApiErrorMessage(err) }));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const selectedRole = roles.find((r) => r._id === selectedRoleId);
  const isLocked = selectedRole?.code === 'SUPERADMIN';

  const handleSelectRole = (role) => {
    setSelectedRoleId(role._id);
    setDraftPerms(role.permissions || []);
  };

  const togglePermission = (code) => {
    if (isLocked) return;
    setDraftPerms((prev) =>
      prev.includes(code) ? prev.filter((p) => p !== code) : [...prev, code]
    );
  };

  const handleSave = async () => {
    if (!selectedRole || isLocked) return;
    setSaving(true);
    try {
      await api.put(`/roles/${selectedRole._id}/permissions`, { permissions: draftPerms });
      dispatch(
        addToast({
          type: 'success',
          title: 'Permissions Saved',
          message: `Updated ${draftPerms.length} permission(s) for ${selectedRole.name}.`,
        })
      );
      setRoles((prev) =>
        prev.map((r) => (r._id === selectedRole._id ? { ...r, permissions: draftPerms } : r))
      );
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Save failed', message: getApiErrorMessage(err) }));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Spinner label="Loading RBAC matrix..." />;

  const grouped = permissions.reduce((acc, p) => {
    if (!acc[p.module]) acc[p.module] = [];
    acc[p.module].push(p);
    return acc;
  }, {});

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-brand-700">Hospital Governance</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 mt-1">
            Staff Access Rights
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Decide what doctors, nurses, receptionists, pharmacy, lab, billing, and HR staff can view, add, update, or approve.
          </p>
        </div>
        <Button icon={Save} loading={saving} disabled={isLocked || !selectedRole} onClick={handleSave}>
          Save Access Rights
        </Button>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Role List */}
        <Card padding="p-3" className="lg:col-span-4 space-y-1">
          {roles.map((r) => (
            <button
              key={r._id}
              onClick={() => handleSelectRole(r)}
              className={`w-full text-left px-3.5 py-3 rounded-xl transition flex items-center justify-between gap-2 ${
                selectedRoleId === r._id
                  ? 'bg-brand-700 text-white shadow-sm'
                  : 'hover:bg-slate-100 text-slate-800'
              }`}
            >
              <div className="min-w-0">
                <p className="text-sm font-bold truncate">{r.name}</p>
                <p
                  className={`text-[11px] truncate ${
                    selectedRoleId === r._id ? 'text-teal-100' : 'text-slate-500'
                  }`}
                >
                  {r.userCount || 0} user(s) · {(r.permissions || []).length} perms
                </p>
              </div>
              {r.code === 'SUPERADMIN' && <Lock className="w-4 h-4 shrink-0 opacity-80" />}
            </button>
          ))}
        </Card>

        {/* Permission Matrix */}
        <Card className="lg:col-span-8 space-y-5">
          {selectedRole && (
            <>
              <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Shield className="w-4 h-4 text-brand-700" />
                    <h2 className="text-base font-bold text-slate-900">{selectedRole.name}</h2>
                    {isLocked && <Badge tone="amber">Full System Access (Locked)</Badge>}
                  </div>
                  <p className="text-xs text-slate-500 mt-1">{selectedRole.description}</p>
                </div>
                <Badge tone="teal">{draftPerms.length} selected</Badge>
              </div>

              <div className="space-y-4 max-h-[600px] overflow-y-auto scrollbar-thin pr-1">
                {Object.entries(grouped).map(([modKey, perms]) => (
                  <div key={modKey} className="rounded-xl border border-slate-200/80 p-3.5">
                    <p className="text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-2.5">
                      {modKey.replace(/_/g, ' ')}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {perms.map((p) => {
                        const checked = draftPerms.includes(p.code);
                        return (
                          <label
                            key={p.code}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer transition ${
                              checked
                                ? 'bg-brand-50 border-brand-300 text-brand-800'
                                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                            } ${isLocked ? 'cursor-not-allowed opacity-75' : ''}`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={isLocked}
                              onChange={() => togglePermission(p.code)}
                              className="rounded border-slate-300 text-brand-700 focus:ring-brand-500"
                            />
                            {p.action}
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
