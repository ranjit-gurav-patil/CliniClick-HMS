import React, { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Mail, RefreshCw } from 'lucide-react';
import { api, getApiErrorMessage } from '../../api/axios.js';
import { addToast } from '../../features/ui/uiSlice.js';
import { Card } from '../../components/ui/Card.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Spinner, EmptyState } from '../../components/ui/Feedback.jsx';

const STATUS_TONES = {
  NEW: 'amber',
  CONTACTED: 'sky',
  DEMO_SCHEDULED: 'indigo',
  CLOSED: 'emerald',
};

export function EnquiriesPage() {
  const dispatch = useDispatch();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/enquiries');
      setItems(res.data?.data?.items || []);
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Error', message: getApiErrorMessage(err) }));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const updateStatus = async (id, status) => {
    try {
      await api.patch(`/enquiries/${id}`, { status });
      setItems((prev) => prev.map((it) => (it._id === id ? { ...it, status } : it)));
      dispatch(addToast({ type: 'success', title: 'Updated', message: `Enquiry marked as ${status}.` }));
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Failed', message: getApiErrorMessage(err) }));
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-brand-700">Inbound Leads</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 mt-1">
            Demo Enquiries
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Enquiries submitted from the public Dysonway HMS landing page.
          </p>
        </div>
        <Button variant="secondary" size="sm" icon={RefreshCw} onClick={load}>
          Refresh
        </Button>
      </div>

      <Card padding="p-0" className="overflow-hidden">
        {loading ? (
          <Spinner label="Loading enquiries..." />
        ) : items.length === 0 ? (
          <EmptyState
            icon={Mail}
            title="No enquiries yet"
            description="Submissions from the landing page contact form will appear here."
          />
        ) : (
          <div className="divide-y divide-slate-100">
            {items.map((eq) => (
              <div key={eq._id} className="p-5 flex flex-col md:flex-row md:items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold text-slate-900">{eq.hospitalName}</h3>
                    <Badge tone={STATUS_TONES[eq.status] || 'slate'}>{eq.status}</Badge>
                    {eq.bedCapacity && <Badge tone="slate">{eq.bedCapacity}</Badge>}
                  </div>
                  <p className="text-xs text-slate-600">
                    {eq.fullName} · {eq.email} {eq.phone ? `· ${eq.phone}` : ''}
                  </p>
                  {eq.message && <p className="text-xs text-slate-500 mt-1 max-w-2xl">{eq.message}</p>}
                  <p className="text-[11px] text-slate-400">
                    Submitted {new Date(eq.createdAt).toLocaleString()}
                  </p>
                </div>

                <select
                  value={eq.status}
                  onChange={(e) => updateStatus(eq._id, e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                >
                  <option value="NEW">New</option>
                  <option value="CONTACTED">Contacted</option>
                  <option value="DEMO_SCHEDULED">Demo Scheduled</option>
                  <option value="CLOSED">Closed</option>
                </select>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
