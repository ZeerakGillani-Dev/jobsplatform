import { useEffect, useState } from 'react';
import api from '../api';
import { useToast } from '../contexts/ToastContext';
import { Plus, Trash2, X } from 'lucide-react';

// ─── Tag Management ───
export function TagsPage() {
  const { toast } = useToast();
  const [tags, setTags] = useState<any[]>([]);
  const [name, setName] = useState('');
  const [color, setColor] = useState('#6366f1');

  useEffect(() => { api.get('/tags').then(r => setTags(r.data)); }, []);

  const addTag = async () => {
    if (!name.trim()) return;
    try {
      const res = await api.post('/tags', { name: name.trim(), color });
      setTags(prev => [...prev, res.data].sort((a, b) => a.name.localeCompare(b.name)));
      setName('');
      toast('Tag created', 'success');
    } catch (err: any) {
      toast(err.response?.data?.error || 'Failed', 'error');
    }
  };

  const deleteTag = async (id: string) => {
    await api.delete(`/tags/${id}`);
    setTags(prev => prev.filter(t => t.id !== id));
    toast('Tag deleted', 'info');
  };

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-semibold text-white mb-8">Manage Tags</h1>
      <div className="flex gap-2 mb-6">
        <input value={name} onChange={e => setName(e.target.value)}
          className="flex-1 px-3.5 py-2.5 bg-[var(--tsh-surface)] border border-[var(--tsh-border)] rounded-lg text-sm text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500"
          placeholder="Tag name (e.g. Data Engineering)" onKeyDown={e => e.key === 'Enter' && addTag()} />
        <input type="color" value={color} onChange={e => setColor(e.target.value)} className="w-10 h-10 rounded-lg border border-[var(--tsh-border)] cursor-pointer" />
        <button onClick={addTag} className="flex items-center gap-2 px-4 py-2.5 bg-indigo-500 hover:bg-indigo-600 text-white text-sm font-medium rounded-lg transition-all">
          <Plus size={16} /> Add
        </button>
      </div>
      <div className="space-y-2">
        {tags.map(tag => (
          <div key={tag.id} className="flex items-center justify-between px-4 py-3 bg-[var(--tsh-surface)] border border-[var(--tsh-border)] rounded-lg">
            <div className="flex items-center gap-3">
              <div className="w-3 h-3 rounded-full" style={{ background: tag.color || '#6366f1' }} />
              <span className="text-sm text-white">{tag.name}</span>
            </div>
            <button onClick={() => deleteTag(tag.id)} className="text-slate-500 hover:text-red-400 transition-colors">
              <Trash2 size={14} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── User Management ───
export function UsersPage() {
  const { toast } = useToast();
  const [users, setUsers] = useState<any[]>([]);
  const [show, setShow] = useState(false);
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', password: '', role: 'applier' });

  useEffect(() => { api.get('/auth/users').then(r => setUsers(r.data)); }, []);

  const create = async () => {
    try {
      const res = await api.post('/auth/register', form);
      setUsers(prev => [...prev, { ...res.data, isActive: true, createdAt: new Date() }]);
      setShow(false);
      setForm({ firstName: '', lastName: '', email: '', password: '', role: 'applier' });
      toast('User created', 'success');
    } catch (err: any) {
      toast(err.response?.data?.error || 'Failed', 'error');
    }
  };

  const inputClass = "w-full px-3.5 py-2.5 bg-[var(--tsh-navy)] border border-[var(--tsh-border)] rounded-lg text-sm text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500";

  return (
    <div className="max-w-3xl">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-semibold text-white">Manage Users</h1>
        <button onClick={() => setShow(true)} className="flex items-center gap-2 px-4 py-2.5 bg-indigo-500 hover:bg-indigo-600 text-white text-sm font-medium rounded-lg">
          <Plus size={16} /> New User
        </button>
      </div>

      <div className="space-y-2">
        {users.map(u => (
          <div key={u.id} className="flex items-center justify-between px-4 py-3 bg-[var(--tsh-surface)] border border-[var(--tsh-border)] rounded-lg">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-indigo-500/20 flex items-center justify-center text-indigo-400 text-xs font-bold">
                {u.firstName?.[0]}{u.lastName?.[0]}
              </div>
              <div>
                <div className="text-sm text-white">{u.firstName} {u.lastName}</div>
                <div className="text-xs text-slate-500">{u.email}</div>
              </div>
            </div>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${u.role === 'admin' ? 'bg-purple-500/15 text-purple-400' : 'bg-slate-700 text-slate-300'}`}>{u.role}</span>
          </div>
        ))}
      </div>

      {/* Create modal */}
      {show && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center" onClick={() => setShow(false)}>
          <div className="bg-[var(--tsh-surface)] border border-[var(--tsh-border)] rounded-xl p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-semibold text-white">Create User</h2>
              <button onClick={() => setShow(false)} className="text-slate-500 hover:text-white"><X size={18} /></button>
            </div>
            <div className="space-y-3">
              <input value={form.firstName} onChange={e => setForm({ ...form, firstName: e.target.value })} className={inputClass} placeholder="First name" />
              <input value={form.lastName} onChange={e => setForm({ ...form, lastName: e.target.value })} className={inputClass} placeholder="Last name" />
              <input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} className={inputClass} placeholder="Email" />
              <input type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} className={inputClass} placeholder="Password" />
              <select value={form.role} onChange={e => setForm({ ...form, role: e.target.value })} className={inputClass}>
                <option value="applier">Applier</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <button onClick={create} className="mt-5 w-full py-2.5 bg-indigo-500 hover:bg-indigo-600 text-white text-sm font-medium rounded-lg transition-all">
              Create User
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Approvals Page ───
export function ApprovalsPage() {
  const { toast } = useToast();
  const [profiles, setProfiles] = useState<any[]>([]);

  useEffect(() => {
    api.get('/profiles', { params: { status: 'pending' } }).then(r => setProfiles(r.data));
  }, []);

  const approve = async (id: string) => {
    await api.post(`/profiles/${id}/approve`);
    setProfiles(prev => prev.filter(p => p.id !== id));
    toast('Profile approved', 'success');
  };

  const reject = async (id: string) => {
    const reason = prompt('Rejection reason:');
    if (reason === null) return;
    await api.post(`/profiles/${id}/reject`, { reason });
    setProfiles(prev => prev.filter(p => p.id !== id));
    toast('Profile rejected', 'info');
  };

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-semibold text-white mb-8">Pending Approvals</h1>
      {profiles.length === 0 ? (
        <p className="text-sm text-slate-500 text-center py-16">No pending profiles</p>
      ) : (
        <div className="space-y-3">
          {profiles.map(p => (
            <div key={p.id} className="flex items-center justify-between px-5 py-4 bg-[var(--tsh-surface)] border border-amber-500/20 rounded-xl">
              <div>
                <div className="text-sm font-medium text-white">{p.firstName} {p.lastName}</div>
                <div className="text-xs text-slate-500">{p.email} · {p.completenessPercentage}% complete · by {p.createdBy?.firstName}</div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => approve(p.id)} className="px-3 py-1.5 bg-emerald-500/15 text-emerald-400 text-xs font-medium rounded-lg hover:bg-emerald-500/25">Approve</button>
                <button onClick={() => reject(p.id)} className="px-3 py-1.5 bg-red-500/15 text-red-400 text-xs font-medium rounded-lg hover:bg-red-500/25">Reject</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
