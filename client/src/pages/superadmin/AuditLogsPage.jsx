import React, { useEffect, useState } from 'react';
import { Search, RefreshCw } from 'lucide-react';
import { api, getApiErrorMessage } from '../../api/axios.js';
import { Card } from '../../components/ui/Card.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Input, Select } from '../../components/ui/Input.jsx';
import { Spinner, EmptyState } from '../../components/ui/Feedback.jsx';
import { AUDIT_ACTION_LABELS } from '../../constants/navigation.js';

export function AuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/audit', {
        params: { page, limit: 20, search: search || undefined, status: status || undefined },
      });
      setLogs(res.data?.data?.items || []);
      setPagination(res.data?.data?.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      console.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [page, status]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-brand-700">Privacy & Safety</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 mt-1">
            Activity History
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Clear log of staff sign-ins, feature updates, logo changes, and account updates.
          </p>
        </div>
        <Button variant="secondary" size="sm" icon={RefreshCw} onClick={load}>
          Refresh
        </Button>
      </div>

      <Card padding="p-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            load();
          }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <div className="flex-1">
            <Input
              icon={Search}
              placeholder="Search action, summary, or actor email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select
            className="sm:w-44"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Statuses</option>
            <option value="SUCCESS">Success</option>
            <option value="WARNING">Warning</option>
            <option value="FAILED">Failed</option>
          </Select>
          <Button type="submit" variant="secondary">
            Filter
          </Button>
        </form>
      </Card>

      <Card padding="p-0" className="overflow-hidden">
        {loading ? (
          <Spinner label="Loading audit trail..." />
        ) : logs.length === 0 ? (
          <EmptyState title="No audit logs found" description="Events will appear as users interact with the platform." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-5">Action</th>
                  <th className="py-3 px-4">Summary</th>
                  <th className="py-3 px-4">Actor</th>
                  <th className="py-3 px-4">Module</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5 text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {logs.map((log) => (
                  <tr key={log._id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-5 font-semibold text-slate-900 whitespace-nowrap">
                      {AUDIT_ACTION_LABELS[log.action] || log.action.replace(/_/g, ' ')}
                    </td>
                    <td className="py-3 px-4 text-slate-600">{log.summary}</td>
                    <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                      {log.actorEmail || 'System'}
                    </td>
                    <td className="py-3 px-4 text-slate-500 whitespace-nowrap capitalize">
                      {(log.module || '').replace(/_/g, ' ')}
                    </td>
                    <td className="py-3 px-4">
                      <Badge tone={log.status === 'SUCCESS' ? 'emerald' : log.status === 'WARNING' ? 'amber' : 'rose'}>
                        {log.status === 'SUCCESS' ? 'Completed' : log.status === 'WARNING' ? 'Notice' : 'Failed'}
                      </Badge>
                    </td>
                    <td className="py-3 px-5 text-right text-slate-500 whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {pagination.totalPages > 1 && (
          <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>
              Page {pagination.page} of {pagination.totalPages} ({pagination.total} events)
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
    </div>
  );
}
