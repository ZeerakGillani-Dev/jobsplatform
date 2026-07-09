import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { Search, ExternalLink, Users, Briefcase, ChevronDown, ChevronUp } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

const STATUS_COLORS: Record<string, string> = {
  applied: 'bg-indigo-500/15 text-indigo-400',
  initial_interview: 'bg-purple-500/15 text-purple-400',
  round_1: 'bg-violet-500/15 text-violet-400',
  round_2: 'bg-fuchsia-500/15 text-fuchsia-400',
  technical_round: 'bg-amber-500/15 text-amber-400',
  final_round: 'bg-emerald-500/15 text-emerald-400',
  landed: 'bg-green-500/15 text-green-400',
  failed: 'bg-red-500/15 text-red-400',
};

export default function JobsPage() {
  const navigate = useNavigate();
  const [jobs, setJobs] = useState<any[]>([]);
  const [tags, setTags] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [tagFilter, setTagFilter] = useState('');
  const [setupFilter, setSetupFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [expandedJob, setExpandedJob] = useState<string | null>(null);

  useEffect(() => {
    api.get('/tags').then(r => setTags(r.data));
  }, []);

  useEffect(() => {
    setLoading(true);
    const params: any = {};
    if (search) params.search = search;
    if (tagFilter) params.tagId = tagFilter;
    if (setupFilter) params.workSetup = setupFilter;
    if (typeFilter) params.employmentType = typeFilter;
    api.get('/applications/jobs/list', { params })
      .then(r => setJobs(r.data))
      .finally(() => setLoading(false));
  }, [search, tagFilter, setupFilter, typeFilter]);

  const toggleExpand = (jobUrl: string) => {
    setExpandedJob(prev => prev === jobUrl ? null : jobUrl);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-semibold text-white">Jobs</h1>
          <p className="text-sm text-slate-500 mt-1">{jobs.length} unique jobs on the platform</p>
        </div>
        <button onClick={() => navigate('/applications/new')}
          className="flex items-center gap-2 px-4 py-2.5 bg-indigo-500 hover:bg-indigo-600 text-white text-sm font-medium rounded-lg transition-all">
          <Briefcase size={16} /> New Application
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-6">
        <div className="flex-1 min-w-[200px] relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-[var(--tsh-surface)] border border-[var(--tsh-border)] rounded-lg text-sm text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500"
            placeholder="Search by company or role..." />
        </div>
        <select value={tagFilter} onChange={e => setTagFilter(e.target.value)}
          className="px-3 py-2.5 bg-[var(--tsh-surface)] border border-[var(--tsh-border)] rounded-lg text-sm text-slate-300 focus:outline-none focus:border-indigo-500">
          <option value="">All job types</option>
          {tags.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
        <select value={setupFilter} onChange={e => setSetupFilter(e.target.value)}
          className="px-3 py-2.5 bg-[var(--tsh-surface)] border border-[var(--tsh-border)] rounded-lg text-sm text-slate-300 focus:outline-none focus:border-indigo-500">
          <option value="">All setups</option>
          <option value="onsite">On-site</option>
          <option value="hybrid">Hybrid</option>
          <option value="remote">Remote</option>
        </select>
        <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)}
          className="px-3 py-2.5 bg-[var(--tsh-surface)] border border-[var(--tsh-border)] rounded-lg text-sm text-slate-300 focus:outline-none focus:border-indigo-500">
          <option value="">All employment</option>
          <option value="full_time">Full Time</option>
          <option value="part_time">Part Time</option>
          <option value="contract">Contract</option>
        </select>
      </div>

      {/* Jobs list */}
      {loading ? (
        <div className="flex items-center justify-center h-64 text-slate-500">Loading...</div>
      ) : jobs.length === 0 ? (
        <div className="text-center py-16">
          <Briefcase size={40} className="mx-auto mb-3 text-slate-600" />
          <p className="text-sm text-slate-500">No jobs found</p>
          <p className="text-xs text-slate-600 mt-1">Start applying to jobs and they'll appear here.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {jobs.map(job => {
            const isExpanded = expandedJob === job.jobUrl;
            return (
              <div key={job.jobUrl} className="bg-[var(--tsh-surface)] border border-[var(--tsh-border)] rounded-xl overflow-hidden">
                {/* Job header */}
                <div className="px-5 py-4 cursor-pointer hover:bg-white/[0.02] transition-all"
                  onClick={() => toggleExpand(job.jobUrl)}>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-1.5">
                        <h3 className="text-sm font-medium text-white">{job.roleName}</h3>
                        <span className="text-xs text-slate-500">at</span>
                        <span className="text-sm font-medium text-indigo-400">{job.companyName}</span>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        {job.jobTypeTag && (
                          <span className="text-[10px] px-2 py-0.5 bg-indigo-500/10 text-indigo-300 rounded-md border border-indigo-500/20">
                            {job.jobTypeTag.name}
                          </span>
                        )}
                        <span className="text-[10px] px-2 py-0.5 bg-slate-700/50 text-slate-400 rounded-md">
                          {job.employmentType?.replace('_', ' ')}
                        </span>
                        <span className="text-[10px] px-2 py-0.5 bg-slate-700/50 text-slate-400 rounded-md">
                          {job.workSetup}
                        </span>
                        <span className="text-[10px] text-slate-600 ml-1">
                          {formatDistanceToNow(new Date(job.firstAppliedAt), { addSuffix: true })}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 ml-4">
                      {/* Application count */}
                      <div className="flex items-center gap-1.5 text-slate-400">
                        <Users size={14} />
                        <span className="text-xs font-medium">{job.totalApplications}</span>
                        <span className="text-[10px] text-slate-500">profile{job.totalApplications > 1 ? 's' : ''}</span>
                      </div>

                      {/* Status pills summary */}
                      <div className="flex items-center gap-1">
                        {Object.entries(job.statusCounts || {}).map(([status, count]) => (
                          <span key={status}
                            className={`text-[10px] px-1.5 py-0.5 rounded ${STATUS_COLORS[status] || 'bg-slate-700 text-slate-400'}`}>
                            {count as number}
                          </span>
                        ))}
                      </div>

                      <a href={job.jobUrl} target="_blank" rel="noopener noreferrer"
                        onClick={e => e.stopPropagation()}
                        className="p-1.5 text-slate-500 hover:text-indigo-400 transition-colors">
                        <ExternalLink size={14} />
                      </a>

                      {isExpanded ? <ChevronUp size={16} className="text-slate-500" /> : <ChevronDown size={16} className="text-slate-500" />}
                    </div>
                  </div>
                </div>

                {/* Expanded details */}
                {isExpanded && (
                  <div className="px-5 pb-4 border-t border-[var(--tsh-border)]">
                    <div className="pt-4">
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">
                          Applied Profiles ({job.applications.length})
                        </span>
                        <button onClick={() => navigate('/applications/new')}
                          className="text-[11px] text-indigo-400 hover:text-indigo-300 transition-colors">
                          + Apply another profile
                        </button>
                      </div>
                      <div className="space-y-2">
                        {job.applications.map((app: any) => (
                          <div key={app.id}
                            className="flex items-center justify-between py-2.5 px-3 bg-[var(--tsh-navy)] rounded-lg">
                            <div className="flex items-center gap-3">
                              <div className="w-7 h-7 rounded-full bg-indigo-500/20 flex items-center justify-center text-indigo-400 text-[10px] font-bold">
                                {app.candidateName.split(' ').map((n: string) => n[0]).join('')}
                              </div>
                              <div>
                                <span className="text-sm text-white">{app.candidateName}</span>
                                <span className="text-[10px] text-slate-600 ml-2">by {app.applierName}</span>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[app.status] || ''}`}>
                                {app.status?.replace(/_/g, ' ')}
                              </span>
                              <span className="text-[10px] text-slate-600">
                                {formatDistanceToNow(new Date(app.createdAt), { addSuffix: true })}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
