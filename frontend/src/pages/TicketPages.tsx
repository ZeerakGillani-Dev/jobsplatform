import { useEffect, useState } from 'react';
import api from '../api';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { Plus, Send, X, Lightbulb, LifeBuoy } from 'lucide-react';

const FR_STATUSES = ['open', 'in_review', 'planned', 'done', 'declined'];
const TICKET_STATUSES = ['open', 'in_progress', 'resolved', 'closed'];
const PRIORITIES = ['low', 'medium', 'high'];

const statusColor: Record<string, string> = {
  open: 'bg-blue-500/15 text-blue-400',
  in_review: 'bg-purple-500/15 text-purple-400',
  planned: 'bg-indigo-500/15 text-indigo-400',
  done: 'bg-emerald-500/15 text-emerald-400',
  declined: 'bg-red-500/15 text-red-400',
  in_progress: 'bg-amber-500/15 text-amber-400',
  resolved: 'bg-emerald-500/15 text-emerald-400',
  closed: 'bg-slate-500/15 text-slate-400',
};

const priorityColor: Record<string, string> = {
  low: 'bg-slate-500/15 text-slate-400',
  medium: 'bg-amber-500/15 text-amber-400',
  high: 'bg-red-500/15 text-red-400',
};

// ─── Feature Requests ───
export function FeatureRequestsPage() {
  const { isAdmin } = useAuth();
  const { toast } = useToast();
  const [items, setItems] = useState<any[]>([]);
  const [showNew, setShowNew] = useState(false);
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [selected, setSelected] = useState<any>(null);
  const [comment, setComment] = useState('');

  useEffect(() => { api.get('/support/feature-requests').then(r => setItems(r.data)); }, []);

  const create = async () => {
    if (!title.trim()) return;
    const res = await api.post('/support/feature-requests', { title, description: desc });
    setItems(prev => [res.data, ...prev]);
    setShowNew(false); setTitle(''); setDesc('');
    toast('Request submitted', 'success');
  };

  const updateStatus = async (id: string, status: string) => {
    await api.patch(`/support/feature-requests/${id}/status`, { status });
    setItems(prev => prev.map(i => i.id === id ? { ...i, status } : i));
    if (selected?.id === id) setSelected({ ...selected, status });
    toast('Status updated', 'success');
  };

  const addComment = async () => {
    if (!comment.trim() || !selected) return;
    const res = await api.post(`/support/feature-requests/${selected.id}/comments`, { content: comment });
    setSelected({ ...selected, comments: [...(selected.comments || []), res.data] });
    setComment('');
  };

  const inputClass = "w-full px-3.5 py-2.5 bg-[var(--tsh-navy)] border border-[var(--tsh-border)] rounded-lg text-sm text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500";

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-semibold text-white">Feature Requests</h1>
          <p className="text-sm text-slate-500 mt-1">Suggest improvements for the platform</p>
        </div>
        <button onClick={() => setShowNew(true)} className="flex items-center gap-2 px-4 py-2.5 bg-indigo-500 hover:bg-indigo-600 text-white text-sm font-medium rounded-lg">
          <Plus size={16} /> New Request
        </button>
      </div>

      {showNew && (
        <div className="bg-[var(--tsh-surface)] border border-[var(--tsh-border)] rounded-xl p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-white">Submit Feature Request</h3>
            <button onClick={() => setShowNew(false)} className="text-slate-500 hover:text-white"><X size={16} /></button>
          </div>
          <input value={title} onChange={e => setTitle(e.target.value)} className={inputClass + ' mb-3'} placeholder="Feature title" />
          <textarea value={desc} onChange={e => setDesc(e.target.value)} className={inputClass + ' mb-3 min-h-[80px]'} placeholder="Describe what you'd like..." />
          <button onClick={create} className="px-4 py-2 bg-indigo-500 hover:bg-indigo-600 text-white text-sm rounded-lg">Submit</button>
        </div>
      )}

      <div className="space-y-3">
        {items.map(item => (
          <div key={item.id} onClick={() => setSelected(item)}
            className="flex items-center justify-between px-5 py-4 bg-[var(--tsh-surface)] border border-[var(--tsh-border)] rounded-xl cursor-pointer hover:border-indigo-500/30 transition-all">
            <div className="flex items-center gap-3">
              <Lightbulb size={16} className="text-amber-400" />
              <div>
                <div className="text-sm font-medium text-white">{item.title}</div>
                <div className="text-xs text-slate-500">by {item.submittedBy?.firstName} · {new Date(item.createdAt).toLocaleDateString()}</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {item.comments?.length > 0 && <span className="text-[10px] text-slate-500">{item.comments.length} comments</span>}
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${statusColor[item.status] || ''}`}>
                {item.status?.replace('_', ' ')}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Detail panel */}
      {selected && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center" onClick={() => setSelected(null)}>
          <div className="bg-[var(--tsh-surface)] border border-[var(--tsh-border)] rounded-xl p-6 w-full max-w-lg max-h-[80vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-white">{selected.title}</h2>
              <button onClick={() => setSelected(null)} className="text-slate-500 hover:text-white"><X size={18} /></button>
            </div>
            <p className="text-sm text-slate-300 mb-4">{selected.description}</p>
            {isAdmin && (
              <div className="flex gap-1.5 mb-4">
                {FR_STATUSES.map(s => (
                  <button key={s} onClick={() => updateStatus(selected.id, s)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-all ${
                      selected.status === s ? statusColor[s] + ' border-transparent' : 'text-slate-400 border-[var(--tsh-border)]'
                    }`}>{s.replace('_', ' ')}</button>
                ))}
              </div>
            )}
            <div className="border-t border-[var(--tsh-border)] pt-4">
              <span className="text-xs text-slate-500 mb-3 block">Comments</span>
              <div className="space-y-2 mb-3">
                {(selected.comments || []).map((c: any) => (
                  <div key={c.id} className="p-3 bg-[var(--tsh-navy)] rounded-lg">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-medium text-slate-300">{c.user?.firstName} {c.user?.lastName}</span>
                      <span className="text-[10px] text-slate-600">{new Date(c.createdAt).toLocaleString()}</span>
                    </div>
                    <p className="text-xs text-slate-400">{c.content}</p>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <input value={comment} onChange={e => setComment(e.target.value)} className={inputClass} placeholder="Add comment..."
                  onKeyDown={e => e.key === 'Enter' && addComment()} />
                <button onClick={addComment} className="px-3 py-2 bg-indigo-500 text-white rounded-lg"><Send size={14} /></button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Support Tickets ───
export function TicketsPage() {
  const { isAdmin, user } = useAuth();
  const { toast } = useToast();
  const [items, setItems] = useState<any[]>([]);
  const [showNew, setShowNew] = useState(false);
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [priority, setPriority] = useState('medium');
  const [selected, setSelected] = useState<any>(null);
  const [comment, setComment] = useState('');

  useEffect(() => { api.get('/support/tickets').then(r => setItems(r.data)); }, []);

  const create = async () => {
    if (!title.trim()) return;
    const res = await api.post('/support/tickets', { title, description: desc, priority });
    setItems(prev => [res.data, ...prev]);
    setShowNew(false); setTitle(''); setDesc('');
    toast('Ticket created', 'success');
  };

  const updateStatus = async (id: string, status: string) => {
    await api.patch(`/support/tickets/${id}/status`, { status });
    setItems(prev => prev.map(i => i.id === id ? { ...i, status } : i));
    if (selected?.id === id) setSelected({ ...selected, status });
    toast('Status updated', 'success');
  };

  const addComment = async () => {
    if (!comment.trim() || !selected) return;
    const res = await api.post(`/support/tickets/${selected.id}/comments`, { content: comment });
    setSelected({ ...selected, comments: [...(selected.comments || []), res.data] });
    setComment('');
  };

  const inputClass = "w-full px-3.5 py-2.5 bg-[var(--tsh-navy)] border border-[var(--tsh-border)] rounded-lg text-sm text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500";

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-semibold text-white">Support Tickets</h1>
          <p className="text-sm text-slate-500 mt-1">Report issues with the platform</p>
        </div>
        <button onClick={() => setShowNew(true)} className="flex items-center gap-2 px-4 py-2.5 bg-indigo-500 hover:bg-indigo-600 text-white text-sm font-medium rounded-lg">
          <Plus size={16} /> New Ticket
        </button>
      </div>

      {showNew && (
        <div className="bg-[var(--tsh-surface)] border border-[var(--tsh-border)] rounded-xl p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-white">Raise Support Ticket</h3>
            <button onClick={() => setShowNew(false)} className="text-slate-500 hover:text-white"><X size={16} /></button>
          </div>
          <input value={title} onChange={e => setTitle(e.target.value)} className={inputClass + ' mb-3'} placeholder="Issue title" />
          <textarea value={desc} onChange={e => setDesc(e.target.value)} className={inputClass + ' mb-3 min-h-[80px]'} placeholder="Describe the issue..." />
          <select value={priority} onChange={e => setPriority(e.target.value)} className={inputClass + ' mb-3'}>
            {PRIORITIES.map(p => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
          </select>
          <button onClick={create} className="px-4 py-2 bg-indigo-500 hover:bg-indigo-600 text-white text-sm rounded-lg">Submit</button>
        </div>
      )}

      <div className="space-y-3">
        {items.map(item => (
          <div key={item.id} onClick={() => setSelected(item)}
            className="flex items-center justify-between px-5 py-4 bg-[var(--tsh-surface)] border border-[var(--tsh-border)] rounded-xl cursor-pointer hover:border-indigo-500/30 transition-all">
            <div className="flex items-center gap-3">
              <LifeBuoy size={16} className="text-blue-400" />
              <div>
                <div className="text-sm font-medium text-white">{item.title}</div>
                <div className="text-xs text-slate-500">by {item.submittedBy?.firstName} · {new Date(item.createdAt).toLocaleDateString()}</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${priorityColor[item.priority] || ''}`}>{item.priority}</span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${statusColor[item.status] || ''}`}>{item.status?.replace('_', ' ')}</span>
            </div>
          </div>
        ))}
      </div>

      {selected && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center" onClick={() => setSelected(null)}>
          <div className="bg-[var(--tsh-surface)] border border-[var(--tsh-border)] rounded-xl p-6 w-full max-w-lg max-h-[80vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-white">{selected.title}</h2>
              <button onClick={() => setSelected(null)} className="text-slate-500 hover:text-white"><X size={18} /></button>
            </div>
            <p className="text-sm text-slate-300 mb-4">{selected.description}</p>
            {(isAdmin || selected.submittedById === user?.id) && (
              <div className="flex gap-1.5 mb-4">
                {TICKET_STATUSES.map(s => (
                  <button key={s} onClick={() => updateStatus(selected.id, s)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-all ${
                      selected.status === s ? statusColor[s] + ' border-transparent' : 'text-slate-400 border-[var(--tsh-border)]'
                    }`}>{s.replace('_', ' ')}</button>
                ))}
              </div>
            )}
            <div className="border-t border-[var(--tsh-border)] pt-4">
              <span className="text-xs text-slate-500 mb-3 block">Comments</span>
              <div className="space-y-2 mb-3">
                {(selected.comments || []).map((c: any) => (
                  <div key={c.id} className="p-3 bg-[var(--tsh-navy)] rounded-lg">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-medium text-slate-300">{c.user?.firstName} {c.user?.lastName}</span>
                      <span className="text-[10px] text-slate-600">{new Date(c.createdAt).toLocaleString()}</span>
                    </div>
                    <p className="text-xs text-slate-400">{c.content}</p>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <input value={comment} onChange={e => setComment(e.target.value)} className={inputClass} placeholder="Add comment..."
                  onKeyDown={e => e.key === 'Enter' && addComment()} />
                <button onClick={addComment} className="px-3 py-2 bg-indigo-500 text-white rounded-lg"><Send size={14} /></button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
