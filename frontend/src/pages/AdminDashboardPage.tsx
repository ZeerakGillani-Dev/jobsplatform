import { useEffect, useState } from 'react';
import api from '../api';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { FileText, Users, Target, TrendingUp, Clock, AlertCircle, Lightbulb, LifeBuoy } from 'lucide-react';

const TIME_FILTERS = [
  { label: 'Last 7d', value: 'week' },
  { label: 'Last 30d', value: 'month' },
  { label: 'Last 90d', value: 'quarter' },
  { label: 'All time', value: 'all' },
];

const STATUS_COLORS: Record<string, string> = {
  applied: '#6366f1', initial_interview: '#8b5cf6', round_1: '#a78bfa',
  round_2: '#c4b5fd', technical_round: '#f59e0b', final_round: '#22c55e',
  landed: '#10b981', failed: '#ef4444'
};

export default function AdminDashboardPage() {
  const [data, setData] = useState<any>(null);
  const [filter, setFilter] = useState('month');

  useEffect(() => {
    const params: any = {};
    if (filter !== 'all') {
      const now = new Date();
      const offsets: Record<string, number> = { week: 604800000, month: 2592000000, quarter: 7776000000 };
      params.from = new Date(now.getTime() - offsets[filter]).toISOString();
    }
    api.get('/dashboard/admin', { params }).then(r => setData(r.data));
  }, [filter]);

  if (!data) return <div className="flex items-center justify-center h-64 text-slate-500">Loading...</div>;

  const pieData = Object.entries(data.statusBreakdown)
    .filter(([_, v]) => (v as number) > 0)
    .map(([name, value]) => ({ name: name.replace(/_/g, ' '), value }));

  const barData = Object.entries(data.byDay || {})
    .map(([date, count]) => ({ date, count }))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-30);

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-semibold text-white">Global Dashboard</h1>
          <p className="text-sm text-slate-500 mt-1">Platform-wide analytics</p>
        </div>
        <div className="flex gap-1 bg-[var(--tsh-surface)] rounded-lg border border-[var(--tsh-border)] p-1">
          {TIME_FILTERS.map(f => (
            <button key={f.value} onClick={() => setFilter(f.value)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                filter === f.value ? 'bg-indigo-500 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}>{f.label}</button>
          ))}
        </div>
      </div>

      {/* Pending items */}
      {(data.pendingProfiles > 0 || data.openTickets > 0 || data.openRequests > 0) && (
        <div className="flex gap-3 mb-6">
          {data.pendingProfiles > 0 && (
            <div className="flex items-center gap-2 px-4 py-2.5 bg-amber-500/10 border border-amber-500/20 rounded-lg">
              <AlertCircle size={14} className="text-amber-400" />
              <span className="text-xs text-amber-200">{data.pendingProfiles} pending profile{data.pendingProfiles > 1 ? 's' : ''}</span>
            </div>
          )}
          {data.openTickets > 0 && (
            <div className="flex items-center gap-2 px-4 py-2.5 bg-red-500/10 border border-red-500/20 rounded-lg">
              <LifeBuoy size={14} className="text-red-400" />
              <span className="text-xs text-red-200">{data.openTickets} open ticket{data.openTickets > 1 ? 's' : ''}</span>
            </div>
          )}
          {data.openRequests > 0 && (
            <div className="flex items-center gap-2 px-4 py-2.5 bg-purple-500/10 border border-purple-500/20 rounded-lg">
              <Lightbulb size={14} className="text-purple-400" />
              <span className="text-xs text-purple-200">{data.openRequests} open request{data.openRequests > 1 ? 's' : ''}</span>
            </div>
          )}
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
        {[
          { icon: FileText, label: 'Total Apps', value: data.totalApplications, color: 'text-indigo-400' },
          { icon: Users, label: 'Profiles Used', value: data.uniqueProfiles, color: 'text-cyan-400' },
          { icon: Target, label: 'Unique Jobs', value: data.uniqueJobs, color: 'text-purple-400' },
          { icon: TrendingUp, label: 'Success Rate', value: `${data.successRate}%`, color: 'text-emerald-400' },
          { icon: FileText, label: 'Landed', value: data.landed, color: 'text-green-400' },
        ].map((stat, i) => (
          <div key={i} className="bg-[var(--tsh-surface)] border border-[var(--tsh-border)] rounded-xl p-5">
            <stat.icon size={20} className={`${stat.color} mb-3`} />
            <div className="text-2xl font-semibold text-white">{stat.value}</div>
            <div className="text-xs text-slate-500 mt-1">{stat.label}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Chart */}
        <div className="lg:col-span-2 bg-[var(--tsh-surface)] border border-[var(--tsh-border)] rounded-xl p-5">
          <h3 className="text-sm font-medium text-slate-300 mb-4">Applications Over Time</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={barData}>
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#64748b' }} tickFormatter={d => d.slice(5)} />
              <YAxis tick={{ fontSize: 10, fill: '#64748b' }} allowDecimals={false} />
              <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8, fontSize: 12 }} />
              <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Status pie */}
        <div className="bg-[var(--tsh-surface)] border border-[var(--tsh-border)] rounded-xl p-5">
          <h3 className="text-sm font-medium text-slate-300 mb-4">Status Breakdown</h3>
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie data={pieData} dataKey="value" cx="50%" cy="50%" innerRadius={45} outerRadius={70} paddingAngle={2}>
                {pieData.map((entry, i) => (
                  <Cell key={i} fill={STATUS_COLORS[entry.name.replace(/ /g, '_')] || '#6366f1'} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8, fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Applier leaderboard */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[var(--tsh-surface)] border border-[var(--tsh-border)] rounded-xl p-5">
          <h3 className="text-sm font-medium text-slate-300 mb-4">Applier Performance</h3>
          <div className="space-y-2">
            {data.perApplier?.map((a: any, i: number) => (
              <div key={a.id} className="flex items-center gap-3 py-2 px-3 bg-[var(--tsh-navy)] rounded-lg">
                <span className="text-xs text-slate-500 w-5">{i + 1}</span>
                <span className="text-sm text-white flex-1">{a.name}</span>
                <span className="text-xs text-indigo-400 font-medium">{a.applications} apps</span>
                <span className="text-xs text-slate-500 flex items-center gap-1"><Clock size={10} /> {Math.round(a.avgTime / 60)}m avg</span>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-[var(--tsh-surface)] border border-[var(--tsh-border)] rounded-xl p-5">
            <h3 className="text-sm font-medium text-slate-300 mb-3">Top Job Types</h3>
            <div className="space-y-2">
              {data.topJobTypes?.slice(0, 5).map((t: any) => (
                <div key={t.name} className="flex items-center justify-between">
                  <span className="text-xs text-slate-300">{t.name}</span>
                  <span className="text-xs text-indigo-400 font-medium">{t.count}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-[var(--tsh-surface)] border border-[var(--tsh-border)] rounded-xl p-5">
            <h3 className="text-sm font-medium text-slate-300 mb-3">Top Companies</h3>
            <div className="space-y-2">
              {data.topCompanies?.slice(0, 5).map((c: any) => (
                <div key={c.name} className="flex items-center justify-between">
                  <span className="text-xs text-slate-300">{c.name}</span>
                  <span className="text-xs text-indigo-400 font-medium">{c.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
