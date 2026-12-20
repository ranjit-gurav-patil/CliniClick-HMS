import React, { useEffect, useState, useMemo } from 'react';
import { useDispatch } from 'react-redux';
import { Search, Lock, GitBranch, Users, ShieldAlert, RefreshCw } from 'lucide-react';
import { api, getApiErrorMessage } from '../../api/axios.js';
import { fetchActiveModules } from '../../features/modules/modulesSlice.js';
import { addToast } from '../../features/ui/uiSlice.js';
import { Card } from '../../components/ui/Card.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { Modal, Toggle } from '../../components/ui/Modal.jsx';
import { Spinner, EmptyState } from '../../components/ui/Feedback.jsx';
import { MODULE_CATEGORY_LABELS, resolveIcon } from '../../constants/navigation.js';
import { ROLE_LABELS } from '../../constants/roles.js';

const ALL_ROLE_CODES = Object.keys(ROLE_LABELS);

export function ModuleManagementPage() {
  const dispatch = useDispatch();
  const [modules, setModules] = useState([]);
  const [stats, setStats] = useState({ total: 0, enabled: 0, disabled: 0, critical: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('ALL');
  const [busyKey, setBusyKey] = useState(null);

  const [editingModule, setEditingModule] = useState(null);
  const [editRoles, setEditRoles] = useState([]);
  const [savingConfig, setSavingConfig] = useState(false);

  const loadModules = async () => {
    setLoading(true);
    try {
      const res = await api.get('/modules');
      setModules(res.data?.data?.modules || []);
      setStats(res.data?.data?.stats || {});
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Could not load features', message: getApiErrorMessage(err) }));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadModules();
  }, []);

  const filtered = useMemo(() => {
    return modules.filter((m) => {
      const matchCat = category === 'ALL' || m.category === category;
      const q = search.trim().toLowerCase();
      const matchSearch = !q || m.name.toLowerCase().includes(q) || m.description.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [modules, search, category]);

  const nameByKey = useMemo(() => Object.fromEntries(modules.map((m) => [m.key, m.name])), [modules]);

  const handleToggle = async (mod, nextState) => {
    setBusyKey(mod.key);
    try {
      await api.patch(`/modules/${mod.key}/toggle`, { isEnabled: nextState });
      dispatch(
        addToast({
          type: 'success',
          title: nextState ? 'Feature Turned On' : 'Feature Paused',
          message: nextState
            ? `${mod.name} is now available to your staff.`
            : `${mod.name} is hidden safely. Past records remain preserved.`,
        })
      );
      await loadModules();
      await dispatch(fetchActiveModules());
    } catch (err) {
      dispatch(
        addToast({
          type: 'warning',
          title: 'Action Blocked to Protect Workflow',
          message: getApiErrorMessage(err),
        })
      );
    } finally {
      setBusyKey(null);
    }
  };

  const openRoleModal = (mod) => {
    setEditingModule(mod);
    setEditRoles(mod.allowedRoles || ['SUPERADMIN']);
  };

  const toggleRoleSelection = (code) => {
    if (code === 'SUPERADMIN') return;
    setEditRoles((prev) => (prev.includes(code) ? prev.filter((r) => r !== code) : [...prev, code]));
  };

  const saveRoleVisibility = async () => {
    if (!editingModule) return;
    setSavingConfig(true);
    try {
      await api.patch(`/modules/${editingModule.key}`, { allowedRoles: editRoles });
      dispatch(
        addToast({
          type: 'success',
          title: 'Access Updated',
          message: `Updated who can use ${editingModule.name}.`,
        })
      );
      setEditingModule(null);
      await loadModules();
      await dispatch(fetchActiveModules());
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Update Failed', message: getApiErrorMessage(err) }));
    } finally {
      setSavingConfig(false);
    }
  };

  if (loading) return <Spinner label="Loading hospital features..." />;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-brand-700">Hospital Setup</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 mt-1">
            Hospital Features
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Switch departments on or off as your hospital needs. Turning a feature off hides it from menus without deleting any patient history.
          </p>
        </div>
        <Button variant="secondary" size="sm" icon={RefreshCw} onClick={loadModules}>
          Refresh
        </Button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card padding="p-4">
          <p className="text-[11px] font-bold uppercase text-slate-500">All Features</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">{stats.total}</p>
        </Card>
        <Card padding="p-4">
          <p className="text-[11px] font-bold uppercase text-emerald-600">Turned On</p>
          <p className="text-2xl font-extrabold text-emerald-700 mt-1">{stats.enabled}</p>
        </Card>
        <Card padding="p-4">
          <p className="text-[11px] font-bold uppercase text-slate-500">Paused</p>
          <p className="text-2xl font-extrabold text-slate-600 mt-1">{stats.disabled}</p>
        </Card>
        <Card padding="p-4">
          <p className="text-[11px] font-bold uppercase text-amber-600">Essential</p>
          <p className="text-2xl font-extrabold text-amber-700 mt-1">{stats.critical}</p>
        </Card>
      </div>

      <Card padding="p-4">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="flex-1">
            <Input
              icon={Search}
              placeholder="Search departments or features (e.g., Pharmacy, Billing, OPD)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {['ALL', ...Object.keys(MODULE_CATEGORY_LABELS)].map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  category === cat ? 'bg-brand-700 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat === 'ALL' ? 'All' : MODULE_CATEGORY_LABELS[cat].split(' ')[0]}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {filtered.length === 0 ? (
        <Card>
          <EmptyState title="No features match your search" description="Try another department name or select All." />
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((mod) => {
            const Icon = resolveIcon(mod.icon);
            const activeDepsCount = (mod.dependents || []).filter((d) => d.isEnabled).length;
            return (
              <Card
                key={mod.key}
                className={`flex flex-col justify-between transition ${!mod.isEnabled ? 'bg-slate-50/70 opacity-90' : ''}`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          mod.isEnabled ? 'bg-brand-50 text-brand-700 border border-brand-100' : 'bg-slate-200 text-slate-500'
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-slate-900 truncate">{mod.name}</h3>
                        <p className="text-[11px] text-slate-500 truncate">
                          {MODULE_CATEGORY_LABELS[mod.category] || mod.category}
                        </p>
                      </div>
                    </div>
                    <Toggle
                      checked={mod.isEnabled}
                      disabled={mod.isCritical || busyKey === mod.key}
                      onChange={(next) => handleToggle(mod, next)}
                      label={`Turn ${mod.name} ${mod.isEnabled ? 'off' : 'on'}`}
                    />
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed mb-3">{mod.description}</p>

                  <div className="flex flex-wrap items-center gap-1.5 mb-3">
                    <Badge tone={mod.isEnabled ? 'emerald' : 'slate'}>
                      {mod.isEnabled ? 'Active' : 'Paused'}
                    </Badge>
                    {mod.isCritical && (
                      <Badge tone="amber">
                        <Lock className="w-3 h-3 mr-1" />
                        Essential
                      </Badge>
                    )}
                  </div>

                  {(mod.dependencies?.length > 0 || activeDepsCount > 0) && (
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70 text-[11px] space-y-1 mb-3">
                      {mod.dependencies?.length > 0 && (
                        <div className="flex items-center gap-1.5 text-slate-600">
                          <GitBranch className="w-3 h-3 text-slate-400 shrink-0" />
                          <span>
                            Needs: <strong>{mod.dependencies.map((k) => nameByKey[k] || k).join(', ')}</strong>
                          </span>
                        </div>
                      )}
                      {activeDepsCount > 0 && (
                        <div className="flex items-center gap-1.5 text-amber-700">
                          <ShieldAlert className="w-3 h-3 shrink-0" />
                          <span>Required by {activeDepsCount} active feature(s)</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-500 font-medium">
                    {(mod.allowedRoles || []).length} staff group(s)
                  </span>
                  <Button variant="ghost" size="sm" icon={Users} onClick={() => openRoleModal(mod)}>
                    Who Can Use
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(editingModule)}
        onClose={() => setEditingModule(null)}
        title={`Who Can Use — ${editingModule?.name || ''}`}
        subtitle="Select which staff members and patients can see this section."
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {ALL_ROLE_CODES.map((code) => {
              const checked = editRoles.includes(code);
              const locked = code === 'SUPERADMIN';
              return (
                <label
                  key={code}
                  className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-xs font-semibold cursor-pointer transition ${
                    checked ? 'bg-brand-50 border-brand-300 text-brand-900' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  } ${locked ? 'opacity-70 cursor-not-allowed' : ''}`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={locked}
                    onChange={() => toggleRoleSelection(code)}
                    className="rounded border-slate-300 text-brand-700 focus:ring-brand-500"
                  />
                  <span>{ROLE_LABELS[code]}</span>
                </label>
              );
            })}
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button variant="secondary" onClick={() => setEditingModule(null)}>Cancel</Button>
            <Button loading={savingConfig} onClick={saveRoleVisibility}>Save Changes</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
