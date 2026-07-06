import { useEffect, useState } from 'react';
import api from '../api';
import { useToast } from '../contexts/ToastContext';
import { Clock, MessageSquare, AlertTriangle, ExternalLink, StickyNote, Send } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

const COLUMNS = [
  { key: 'applied', label: 'Applied', color: '#6366f1' },
  { key: 'initial_interview', label: 'Initial Interview', color: '#8b5cf6' },
  { key: 'round_1', label: 'Round 1', color: '#a78bfa' },
  { key: 'round_2', label: 'Round 2', color: '#c4b5fd' },
  { key: 'technical_round', label: 'Technical', color: '#f59e0b' },
  { key: 'final_round', label: 'Final Round', color: '#22c55e' },
  { key: 'landed', label: 'Landed', color: '#10b981' },
  { key: 'failed', label: 'Failed', color: '#ef4444' },
];

export default function KanbanPage() {
  const { toast } = useToast();
  const [applications, setApplications] = useState<any[]>([]);
  const [selectedCard, setSelectedCard] = useState<any>(null);
  const [newNote, setNewNote] = useState('');
  const [filterProfile, setFilterProfile] = useState('');
  const [filterTag, setFilterTag] = useState('');

  useEffect(() => {
    loadApplications();
  }, []);

  const loadApplications = async () => {
    const res = await api.get('/applications');
    setApplications(res.data.items || []);
  };

  const updateStatus = async (appId: string, newStatus: string) => {
    try {
      await api.patch(`/applications/${appId}/status`, { status: newStatus });
      setApplications(prev => prev.map(a =>
        a.id === appId ? { ...a, status: newStatus, lastStatusChange: new Date().toISOString() } : a
      ));
      toast(`Status updated to ${newStatus.replace(/_/g, ' ')}`, 'success');
      if (selectedCard?.id === appId) {
        setSelectedCard({ ...selectedCard, status: newStatus });
      }
    } catch (err) {
      toast('Failed to update status', 'error');
    }
  };

  const addNote = async () => {
    if (!newNote.trim() || !selectedCard) return;
    try {
      const res = await api.post(`/applications/${selectedCard.id}/notes`, { content: newNote });
      setSelectedCard({
        ...selectedCard,
        notes: [...(selectedCard.notes || []), res.data]
      });
      setNewNote('');
      toast('Note added', 'success');
    } catch (err) {
      toast('Failed to add note', 'error');
    }
  };

  const isStale = (app: any) => {
    if (['landed', 'failed'].includes(app.status)) return false;
    const lastChange = new Date(app.lastStatusChange || app.createdAt);
    const threeDaysAgo = new Date();
    threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
    return lastChange < threeDaysAgo;
  };

  const filtered = applications.filter(a => {
    if (filterProfile && a.candidateId !== filterProfile) return false;
    if (filterTag && a.jobTypeTag?.id !== filterTag) return false;
    return true;
  });

  const profiles = [...new Map(applications.map(a => [a.candidateId, a.candidate])).values()].filter(Boolean);
  const tags = [...new Map(applications.map(a => [a.jobTypeTag?.id, a.jobTypeTag])).values()].filter(Boolean);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-white">Applications Board</h1>
          <p className="text-sm text-slate-500 mt-1">{applications.length} total applications</p>
        </div>
        <div className="flex gap-2">
          <select value={filterProfile} onChange={e => setFilterProfile(e.target.value)}
            className="px-3 py-2 bg-[var(--tsh-surface)] border border-[var(--tsh-border)] rounded-lg text-xs text-slate-300 focus:outline-none">
            <option value="">All profiles</option>
            {profiles.map((p: any) => <option key={p.id} value={p.id}>{p.firstName} {p.lastName}</option>)}
          </select>
          <select value={filterTag} onChange={e => setFilterTag(e.target.value)}
            className="px-3 py-2 bg-[var(--tsh-surface)] border border-[var(--tsh-border)] rounded-lg text-xs text-slate-300 focus:outline-none">
            <option value="">All job types</option>
            {tags.map((t: any) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </div>
      </div>

      {/* Kanban columns */}
      <div className="flex gap-3 overflow-x-auto pb-4">
        {COLUMNS.map(col => {
          const cards = filtered.filter(a => a.status === col.key);
          return (
            <div key={col.key} className="min-w-[240px] w-[240px] shrink-0">
              <div className="flex items-center gap-2 mb-3 px-2">
                <div className="w-2 h-2 rounded-full" style={{ background: col.color }} />
                <span className="text-xs font-medium text-slate-300">{col.label}</span>
                <span className="text-[10px] text-slate-500 ml-auto">{cards.length}</span>
              </div>
              <div className="space-y-2 min-h-[200px]">
                {cards.map(app => (
                  <div key={app.id} onClick={() => setSelectedCard(app)}
                    className={`p-3 bg-[var(--tsh-surface)] border rounded-lg cursor-pointer hover:border-indigo-500/40 transition-all ${
                      isStale(app) ? 'border-amber-500/40' : 'border-[var(--tsh-border)]'
                    }`}>
                    {isStale(app) && (
                      <div className="flex items-center gap-1 text-[10px] text-amber-400 mb-2">
                        <AlertTriangle size={10} /> 3+ days without update
                      </div>
                    )}
                    <div className="text-sm font-medium text-white leading-tight mb-1">{app.candidate?.firstName} {app.candidate?.lastName}</div>
                    <div className="text-xs text-slate-400 mb-1.5">{app.companyName} — {app.roleName}</div>
                    <div className="flex items-center gap-2">
                      {app.jobTypeTag && (
                        <span className="text-[10px] px-1.5 py-0.5 bg-indigo-500/10 text-indigo-300 rounded">{app.jobTypeTag.name}</span>
                      )}
                      {app.notes?.length > 0 && (
                        <span className="text-[10px] text-slate-500 flex items-center gap-0.5"><MessageSquare size={9} /> {app.notes.length}</span>
                      )}
                    </div>
                    <div className="text-[10px] text-slate-600 mt-2">
                      {formatDistanceToNow(new Date(app.createdAt), { addSuffix: true })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Card detail overlay */}
      {selectedCard && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-end" onClick={() => setSelectedCard(null)}>
          <div className="w-full max-w-md h-full bg-[var(--tsh-surface)] border-l border-[var(--tsh-border)] overflow-y-auto"
            onClick={e => e.stopPropagation()}>
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-semibold text-white">{selectedCard.candidate?.firstName} {selectedCard.candidate?.lastName}</h2>
                <button onClick={() => setSelectedCard(null)} className="text-slate-500 hover:text-white text-xl">&times;</button>
              </div>

              <div className="space-y-4 mb-6">
                <div>
                  <span className="text-xs text-slate-500">Company</span>
                  <p className="text-sm text-white">{selectedCard.companyName}</p>
                </div>
                <div>
                  <span className="text-xs text-slate-500">Role</span>
                  <p className="text-sm text-white">{selectedCard.roleName}</p>
                </div>
                <div>
                  <span className="text-xs text-slate-500">Job URL</span>
                  <a href={selectedCard.jobUrl} target="_blank" rel="noopener noreferrer"
                    className="text-sm text-indigo-400 hover:text-indigo-300 flex items-center gap-1">
                    Open link <ExternalLink size={12} />
                  </a>
                </div>
                <div className="flex gap-3">
                  <div>
                    <span className="text-xs text-slate-500">Type</span>
                    <p className="text-xs text-slate-300">{selectedCard.employmentType?.replace('_', ' ')}</p>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500">Setup</span>
                    <p className="text-xs text-slate-300">{selectedCard.workSetup}</p>
                  </div>
                  {selectedCard.durationSeconds && (
                    <div>
                      <span className="text-xs text-slate-500">Duration</span>
                      <p className="text-xs text-slate-300 flex items-center gap-1"><Clock size={10} /> {Math.round(selectedCard.durationSeconds / 60)}m</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Status update */}
              <div className="mb-6">
                <span className="text-xs text-slate-500 block mb-2">Update Status</span>
                <div className="flex flex-wrap gap-1.5">
                  {COLUMNS.map(col => (
                    <button key={col.key} onClick={() => updateStatus(selectedCard.id, col.key)}
                      className={`px-2.5 py-1.5 rounded-md text-[11px] font-medium border transition-all ${
                        selectedCard.status === col.key
                          ? 'text-white border-transparent' : 'text-slate-400 border-[var(--tsh-border)] hover:border-slate-500'
                      }`}
                      style={selectedCard.status === col.key ? { background: col.color } : {}}>
                      {col.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Notes */}
              <div>
                <span className="text-xs text-slate-500 block mb-3 flex items-center gap-1"><StickyNote size={12} /> Notes</span>
                <div className="space-y-2 mb-3 max-h-48 overflow-y-auto">
                  {(selectedCard.notes || []).map((n: any) => (
                    <div key={n.id} className="p-3 bg-[var(--tsh-navy)] rounded-lg text-xs text-slate-300">
                      <p>{n.content}</p>
                      <span className="text-[10px] text-slate-600 mt-1 block">
                        {new Date(n.createdAt).toLocaleString()}
                      </span>
                    </div>
                  ))}
                  {(!selectedCard.notes || selectedCard.notes.length === 0) && (
                    <p className="text-xs text-slate-600">No notes yet</p>
                  )}
                </div>
                <div className="flex gap-2">
                  <input value={newNote} onChange={e => setNewNote(e.target.value)}
                    className="flex-1 px-3 py-2 bg-[var(--tsh-navy)] border border-[var(--tsh-border)] rounded-lg text-sm text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500"
                    placeholder="Add a note..." onKeyDown={e => e.key === 'Enter' && addNote()} />
                  <button onClick={addNote} className="px-3 py-2 bg-indigo-500 text-white rounded-lg hover:bg-indigo-600 transition-all">
                    <Send size={14} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
