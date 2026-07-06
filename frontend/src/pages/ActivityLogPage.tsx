import { useEffect, useState } from 'react';
import api from '../api';
import { Activity } from 'lucide-react';

const ACTION_LABELS: Record<string, { label: string; color: string }> = {
  user_login: { label: 'Login', color: 'text-slate-400' },
  user_created: { label: 'User Created', color: 'text-blue-400' },
  profile_created: { label: 'Profile Created', color: 'text-emerald-400' },
  profile_updated: { label: 'Profile Updated', color: 'text-cyan-400' },
  profile_approved: { label: 'Profile Approved', color: 'text-green-400' },
  profile_rejected: { label: 'Profile Rejected', color: 'text-red-400' },
  application_started: { label: 'Application Started', color: 'text-indigo-400' },
  application_completed: { label: 'Application Completed', color: 'text-purple-400' },
  application_status_changed: { label: 'Status Changed', color: 'text-amber-400' },
  application_note_added: { label: 'Note Added', color: 'text-slate-300' },
  tag_created: { label: 'Tag Created', color: 'text-teal-400' },
  tag_deleted: { label: 'Tag Deleted', color: 'text-red-300' },
  ticket_created: { label: 'Ticket Created', color: 'text-blue-300' },
  ticket_status_changed: { label: 'Ticket Updated', color: 'text-blue-400' },
  feature_request_created: { label: 'Feature Request', color: 'text-amber-300' },
  feature_request_status_changed: { label: 'Request Updated', color: 'text-amber-400' },
};

export default function ActivityLogPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);

  useEffect(() => {
    api.get('/activity-logs', { params: { page, limit: 50 } }).then(r => {
      setLogs(r.data.items);
      setTotal(r.data.total);
    });
  }, [page]);

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-white">Activity Log</h1>
        <p className="text-sm text-slate-500 mt-1">{total} total events</p>
      </div>

      <div className="bg-[var(--tsh-surface)] border border-[var(--tsh-border)] rounded-xl overflow-hidden">
        {logs.map((log, i) => {
          const info = ACTION_LABELS[log.action] || { label: log.action, color: 'text-slate-400' };
          return (
            <div key={log.id} className={`flex items-center gap-4 px-5 py-3.5 ${i < logs.length - 1 ? 'border-b border-[var(--tsh-border)]' : ''}`}>
              <Activity size={14} className={info.color} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-medium ${info.color}`}>{info.label}</span>
                  <span className="text-[10px] text-slate-600">·</span>
                  <span className="text-xs text-slate-400">{log.user?.firstName} {log.user?.lastName}</span>
                </div>
                {log.details && <p className="text-xs text-slate-500 truncate mt-0.5">{log.details}</p>}
              </div>
              <span className="text-[10px] text-slate-600 shrink-0">{new Date(log.createdAt).toLocaleString()}</span>
            </div>
          );
        })}
      </div>

      {total > 50 && (
        <div className="flex justify-center gap-2 mt-6">
          <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
            className="px-3 py-1.5 text-xs text-slate-400 border border-[var(--tsh-border)] rounded-lg disabled:opacity-30">Previous</button>
          <span className="px-3 py-1.5 text-xs text-slate-500">Page {page}</span>
          <button onClick={() => setPage(p => p + 1)} disabled={page * 50 >= total}
            className="px-3 py-1.5 text-xs text-slate-400 border border-[var(--tsh-border)] rounded-lg disabled:opacity-30">Next</button>
        </div>
      )}
    </div>
  );
}
