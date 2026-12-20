import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, RefreshCw, ClipboardList } from 'lucide-react';
import { api, getApiErrorMessage } from '../../api/axios.js';
import { Card } from '../../components/ui/Card.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Spinner, EmptyState } from '../../components/ui/Feedback.jsx';
import { resolveIcon, MODULE_CATEGORY_LABELS } from '../../constants/navigation.js';

export function ModuleWorkspacePage() {
  const { moduleKey } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/dashboard/modules/${moduleKey}`);
      setData(res.data?.data);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [moduleKey]);

  if (loading) return <Spinner label="Loading department records..." />;
  if (error) {
    return (
      <Card>
        <EmptyState
          title="Section Unavailable"
          description={error}
          action={
            <Link to="/dashboard">
              <Button icon={ArrowLeft}>Back to Home</Button>
            </Link>
          }
        />
      </Card>
    );
  }

  const mod = data?.module;
  const Icon = resolveIcon(mod?.icon);
  const columns = data?.columns || [];
  const rows = data?.rows || [];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-brand-50 text-brand-700 border border-brand-200/70 flex items-center justify-center shrink-0">
            <Icon className="w-6 h-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">{mod?.name}</h1>
              <Badge tone="emerald">Active</Badge>
              <Badge tone="sky">{MODULE_CATEGORY_LABELS[mod?.category] || mod?.category}</Badge>
            </div>
            <p className="text-sm text-slate-500 mt-0.5">{data?.summaryNote || mod?.description}</p>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <Badge tone="teal">{data?.recordCount ?? 0} record(s)</Badge>
          <Button variant="secondary" size="sm" icon={RefreshCw} onClick={load}>
            Refresh
          </Button>
        </div>
      </div>

      <Card padding="p-0" className="overflow-hidden">
        {rows.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No records to show yet"
            description="New entries added for this department will appear right here."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  {columns.map((col) => (
                    <th key={col} className="py-3 px-4 whitespace-nowrap">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {rows.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/70">
                    {row.cells.map((cell, idx) => (
                      <td key={idx} className="py-3.5 px-4 text-slate-700 align-top">
                        {cell && typeof cell === 'object' && cell.badge ? (
                          <Badge tone={cell.tone || 'slate'}>{cell.badge}</Badge>
                        ) : (
                          <span className={idx === 0 ? 'font-semibold text-slate-900 whitespace-nowrap' : ''}>
                            {cell}
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
