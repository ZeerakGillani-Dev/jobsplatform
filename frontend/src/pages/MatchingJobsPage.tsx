import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { BriefcaseBusiness, ExternalLink, Users, ArrowRight } from 'lucide-react';

export default function MatchingJobsPage() {
  const [jobs, setJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/applications/matching-jobs/list')
      .then(r => setJobs(r.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex items-center justify-center h-64 text-slate-500">Loading...</div>;

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-white">Matching Jobs</h1>
        <p className="text-sm text-slate-500 mt-1">Jobs that have unapplied matching profiles — apply them to maximize coverage.</p>
      </div>

      {jobs.length === 0 ? (
        <div className="text-center py-16">
          <BriefcaseBusiness size={40} className="mx-auto mb-3 text-slate-600" />
          <p className="text-sm text-slate-500">No matching jobs available right now.</p>
          <p className="text-xs text-slate-600 mt-1">Apply to some jobs first, and matching profiles will appear here.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {jobs.map((job, idx) => (
            <div key={idx} className="bg-[var(--tsh-surface)] border border-[var(--tsh-border)] rounded-xl p-5">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="text-sm font-medium text-white">{job.roleName} at {job.companyName}</h3>
                  <div className="flex items-center gap-3 mt-1.5">
                    <span className="text-[10px] px-2 py-0.5 bg-indigo-500/10 text-indigo-300 rounded-md">{job.jobTypeTag?.name}</span>
                    <span className="text-[10px] text-slate-500">{job.employmentType?.replace('_', ' ')}</span>
                    <span className="text-[10px] text-slate-500">{job.workSetup}</span>
                  </div>
                </div>
                <a href={job.jobUrl} target="_blank" rel="noopener noreferrer"
                  className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1">
                  Open <ExternalLink size={12} />
                </a>
              </div>

              {/* Already applied */}
              <div className="mb-3">
                <span className="text-[10px] text-slate-500 uppercase tracking-wider">Already Applied ({job.appliedProfiles.length})</span>
                <div className="flex flex-wrap gap-1.5 mt-1.5">
                  {job.appliedProfiles.map((p: any) => (
                    <span key={p.id} className="text-[10px] px-2 py-0.5 bg-emerald-500/10 text-emerald-400 rounded-md">
                      {p.name}
                    </span>
                  ))}
                </div>
              </div>

              {/* Unapplied profiles */}
              <div className="border-t border-[var(--tsh-border)] pt-3">
                <span className="text-[10px] text-slate-500 uppercase tracking-wider flex items-center gap-1">
                  <Users size={10} /> Matching Profiles Not Applied ({job.unappliedProfiles.length})
                </span>
                <div className="mt-2 space-y-1.5">
                  {job.unappliedProfiles.map((p: any) => (
                    <div key={p.id} className="flex items-center justify-between py-2 px-3 bg-[var(--tsh-navy)] rounded-lg">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-indigo-500/20 flex items-center justify-center text-indigo-400 text-[10px] font-bold">
                          {p.name.split(' ').map((n: string) => n[0]).join('')}
                        </div>
                        <span className="text-sm text-slate-200">{p.name}</span>
                        <span className="text-[10px] text-slate-500">{p.completenessPercentage}%</span>
                      </div>
                      <button onClick={() => navigate('/applications/new')}
                        className="flex items-center gap-1 px-2.5 py-1 bg-indigo-500/15 text-indigo-400 text-[11px] font-medium rounded-md hover:bg-indigo-500/25 transition-all">
                        Apply <ArrowRight size={10} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
