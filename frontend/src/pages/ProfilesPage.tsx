import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../contexts/AuthContext';
import { Plus, Search, Users, CheckCircle, Clock, XCircle } from 'lucide-react';

const statusBadge: Record<string, { bg: string; text: string; icon: any }> = {
  approved: { bg: 'bg-emerald-500/15', text: 'text-emerald-400', icon: CheckCircle },
  pending: { bg: 'bg-amber-500/15', text: 'text-amber-400', icon: Clock },
  rejected: { bg: 'bg-red-500/15', text: 'text-red-400', icon: XCircle },
};

export default function ProfilesPage() {
  const { isAdmin } = useAuth();
  const navigate = useNavigate();
  const [profiles, setProfiles] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    api.get('/profiles', { params: statusFilter ? { status: statusFilter } : {} })
      .then(r => setProfiles(r.data));
  }, [statusFilter]);

  const filtered = profiles.filter(p => {
    const s = search.toLowerCase();
    return !s || `${p.firstName} ${p.lastName} ${p.email}`.toLowerCase().includes(s);
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-semibold text-white">Candidate Profiles</h1>
          <p className="text-sm text-slate-500 mt-1">{profiles.length} profiles total</p>
        </div>
        <button onClick={() => navigate('/profiles/new')}
          className="flex items-center gap-2 px-4 py-2.5 bg-indigo-500 hover:bg-indigo-600 text-white text-sm font-medium rounded-lg transition-all">
          <Plus size={16} /> New Profile
        </button>
      </div>

      {/* Search and filters */}
      <div className="flex gap-3 mb-6">
        <div className="flex-1 relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-[var(--tsh-surface)] border border-[var(--tsh-border)] rounded-lg text-sm text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500"
            placeholder="Search profiles..." />
        </div>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
          className="px-3 py-2.5 bg-[var(--tsh-surface)] border border-[var(--tsh-border)] rounded-lg text-sm text-slate-300 focus:outline-none focus:border-indigo-500">
          <option value="">All statuses</option>
          <option value="approved">Approved</option>
          <option value="pending">Pending</option>
          {isAdmin && <option value="rejected">Rejected</option>}
        </select>
      </div>

      {/* Profile grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map(profile => {
          const badge = statusBadge[profile.approvalStatus] || statusBadge.pending;
          const BadgeIcon = badge.icon;
          return (
            <div key={profile.id} onClick={() => navigate(`/profiles/${profile.id}`)}
              className="bg-[var(--tsh-surface)] border border-[var(--tsh-border)] rounded-xl p-5 cursor-pointer hover:border-indigo-500/40 transition-all group">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-indigo-500/20 flex items-center justify-center text-indigo-400 text-sm font-bold">
                    {profile.firstName?.[0]}{profile.lastName?.[0]}
                  </div>
                  <div>
                    <div className="text-sm font-medium text-white group-hover:text-indigo-300 transition-colors">
                      {profile.firstName} {profile.lastName}
                    </div>
                    <div className="text-xs text-slate-500">{profile.email || 'No email'}</div>
                  </div>
                </div>
                <div className={`flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-medium ${badge.bg} ${badge.text}`}>
                  <BadgeIcon size={10} /> {profile.approvalStatus}
                </div>
              </div>

              {/* Completeness bar */}
              <div className="mb-3">
                <div className="flex items-center justify-between text-[10px] mb-1">
                  <span className="text-slate-500">Completeness</span>
                  <span className={`font-medium ${profile.completenessPercentage >= 70 ? 'text-emerald-400' : profile.completenessPercentage >= 40 ? 'text-amber-400' : 'text-red-400'}`}>
                    {profile.completenessPercentage}%
                  </span>
                </div>
                <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden">
                  <div className="h-full rounded-full transition-all"
                    style={{
                      width: `${profile.completenessPercentage}%`,
                      background: profile.completenessPercentage >= 70 ? '#22c55e' : profile.completenessPercentage >= 40 ? '#f59e0b' : '#ef4444'
                    }} />
                </div>
              </div>

              {/* Tags */}
              {profile.tags?.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {profile.tags.map((tag: any) => (
                    <span key={tag.id} className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
                      {tag.name}
                    </span>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-16 text-slate-500">
          <Users size={40} className="mx-auto mb-3 opacity-30" />
          <p className="text-sm">No profiles found</p>
        </div>
      )}
    </div>
  );
}
