import { useEffect, useState } from 'react';
import api from '../api';
import { useAuth } from '../contexts/AuthContext';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Clock, FileText, Users, Target, AlertTriangle, TrendingUp } from 'lucide-react';

const TIME_FILTERS = [
  { label: 'Last hour', value: 'hour' },
  { label: 'Last 24h', value: 'day' },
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

function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins < 60) return `${mins}m ${secs}s`;
  return `${Math.floor(mins / 60)}h ${mins % 60}m`;
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<any>(null);
  const [filter, setFilter] = useState('month');

  useEffect(() => {
    const params: any = {};
    if (filter !== 'all') {
      const now = new Date();
      const offsets: Record<string, number> = { hour: 3600000, day: 86400000, week: 604800000, month: 2592000000, quarter: 7776000000 };
      params.from = new Date(now.getTime() - offsets[filter]).toISOString();
    }
    api.get('/dashboard/applier', { params }).then(r => setData(r.data));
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
          <h1 className="text-2xl font-semibold text-white">Dashboard</h1>
          <p className="text-sm text-slate-500 mt-1">Welcome back, {user?.firstName}</p>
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

      {/* Stale alert */}
      {data.staleCount > 0 && (
        <div className="mb-6 px-4 py-3 bg-amber-500/10 border border-amber-500/20 rounded-lg flex items-center gap-3">
          <AlertTriangle size={18} className="text-amber-400" />
          <span className="text-sm text-amber-200">
            You have <strong>{data.staleCount}</strong> application{data.staleCount > 1 ? 's' : ''} with no update in 3+ days
          </span>
        </div>
      )}

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
        {[
          { icon: FileText, label: 'Total Applications', value: data.totalApplications, color: 'text-indigo-400' },
          { icon: Users, label: 'Profiles Applied', value: data.uniqueProfiles, color: 'text-cyan-400' },
          { icon: Target, label: 'Unique Jobs', value: data.uniqueJobs, color: 'text-purple-400' },
          { icon: Clock, label: 'Avg Time', value: formatDuration(data.avgTime), color: 'text-amber-400' },
          { icon: TrendingUp, label: 'Success Rate', value: `${data.successRate}%`, color: 'text-emerald-400' },
        ].map((stat, i) => (
          <div key={i} className="bg-[var(--tsh-surface)] border border-[var(--tsh-border)] rounded-xl p-5">
            <stat.icon size={20} className={`${stat.color} mb-3`} />
            <div className="text-2xl font-semibold text-white">{stat.value}</div>
            <div className="text-xs text-slate-500 mt-1">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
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

        <div className="bg-[var(--tsh-surface)] border border-[var(--tsh-border)] rounded-xl p-5">
          <h3 className="text-sm font-medium text-slate-300 mb-4">Status Breakdown</h3>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={pieData} dataKey="value" cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={2}>
                {pieData.map((entry, i) => (
                  <Cell key={i} fill={STATUS_COLORS[entry.name.replace(/ /g, '_')] || '#6366f1'} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8, fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
          <div className="mt-2 space-y-1">
            {pieData.map((entry, i) => (
              <div key={i} className="flex items-center gap-2 text-xs text-slate-400">
                <div className="w-2 h-2 rounded-full" style={{ background: STATUS_COLORS[entry.name.replace(/ /g, '_')] || '#6366f1' }} />
                <span className="capitalize">{entry.name}</span>
                <span className="ml-auto text-slate-300">{entry.value as number}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
