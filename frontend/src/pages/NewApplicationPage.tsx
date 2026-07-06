import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { useToast } from '../contexts/ToastContext';
import {
  AlertTriangle, ArrowRight, ArrowLeft, Check, Copy, Clock, Link2,
  CheckCircle, Loader2, Users, Play, Square
} from 'lucide-react';

type Step = 'url' | 'profile' | 'details' | 'apply' | 'done';

export default function NewApplicationPage() {
  const navigate = useNavigate();
  const { toast } = useToast();

  const [step, setStep] = useState<Step>('url');
  const [jobUrl, setJobUrl] = useState('');
  const [duplicateResult, setDuplicateResult] = useState<any>(null);
  const [checking, setChecking] = useState(false);

  const [profiles, setProfiles] = useState<any[]>([]);
  const [selectedProfile, setSelectedProfile] = useState<any>(null);

  const [tags, setTags] = useState<any[]>([]);
  const [companyName, setCompanyName] = useState('');
  const [roleName, setRoleName] = useState('');
  const [jobTypeTagId, setJobTypeTagId] = useState('');
  const [employmentType, setEmploymentType] = useState('full_time');
  const [workSetup, setWorkSetup] = useState('onsite');

  const [applicationId, setApplicationId] = useState('');
  const [timerRunning, setTimerRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const timerRef = useRef<any>(null);
  const [note, setNote] = useState('');
  const [completing, setCompleting] = useState(false);

  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [copiedField, setCopiedField] = useState('');

  useEffect(() => {
    api.get('/profiles', { params: { status: 'approved' } }).then(r => setProfiles(r.data));
    api.get('/tags').then(r => setTags(r.data));
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, []);

  // Step 1 - Check URL
  const checkUrl = async () => {
    if (!jobUrl.trim()) { toast('Enter a job URL', 'error'); return; }
    setChecking(true);
    try {
      const res = await api.post('/applications/check-url', { jobUrl: jobUrl.trim() });
      setDuplicateResult(res.data);
      if (!res.data.isDuplicate) {
        setStep('profile');
      }
    } catch (err) {
      toast('Failed to check URL', 'error');
    } finally {
      setChecking(false);
    }
  };

  // Step 2 - Select Profile
  const selectProfile = (profile: any) => {
    if (duplicateResult?.existingApplications?.find((a: any) => a.candidateId === profile.id)) {
      toast('This profile has already been applied to this job', 'error');
      return;
    }
    setSelectedProfile(profile);
    setStep('details');
  };

  // Step 3 - Start Application
  const startApplication = async () => {
    if (!companyName || !roleName || !jobTypeTagId) {
      toast('Fill in all required fields', 'error');
      return;
    }
    try {
      const res = await api.post('/applications/start', {
        jobUrl: jobUrl.trim(), candidateId: selectedProfile.id,
        companyName, roleName, jobTypeTagId, employmentType, workSetup
      });
      setApplicationId(res.data.id);
      setTimerRunning(true);
      setElapsed(0);
      timerRef.current = setInterval(() => setElapsed(prev => prev + 1), 1000);
      setStep('apply');
    } catch (err: any) {
      toast(err.response?.data?.error || 'Failed to start application', 'error');
    }
  };

  // Step 4 - Complete
  const completeApplication = async () => {
    setCompleting(true);
    if (timerRef.current) clearInterval(timerRef.current);
    setTimerRunning(false);
    try {
      await api.post(`/applications/${applicationId}/complete`, { note: note || undefined });
      const sugRes = await api.get(`/applications/${applicationId}/suggestions`);
      setSuggestions(sugRes.data);
      setStep('done');
      toast('Application completed!', 'success');
    } catch (err) {
      toast('Failed to complete application', 'error');
    } finally {
      setCompleting(false);
    }
  };

  const copyText = (text: string, field: string) => {
    navigator.clipboard.writeText(text || '');
    setCopiedField(field);
    setTimeout(() => setCopiedField(''), 1500);
  };

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
  };

  const inputClass = "w-full px-3.5 py-2.5 bg-[var(--tsh-navy)] border border-[var(--tsh-border)] rounded-lg text-sm text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/50 transition-all";

  const CopyField = ({ label, value, field }: { label: string; value: string; field: string }) => (
    <div className="flex items-center justify-between py-3 px-4 bg-[var(--tsh-navy)] rounded-lg border border-[var(--tsh-border)] hover:border-indigo-500/30 transition-all group">
      <div className="flex-1 min-w-0">
        <span className="text-[10px] text-slate-500 uppercase tracking-wider block mb-0.5">{label}</span>
        <span className="text-sm text-white block truncate">{value || '—'}</span>
      </div>
      {value && (
        <button onClick={() => copyText(value, field)}
          className="ml-3 p-2 rounded-md bg-indigo-500/10 text-indigo-400 hover:bg-indigo-500/20 transition-all opacity-50 group-hover:opacity-100">
          {copiedField === field ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
        </button>
      )}
    </div>
  );

  return (
    <div className="max-w-3xl mx-auto">
      {/* Progress steps */}
      <div className="flex items-center gap-2 mb-8">
        {(['url', 'profile', 'details', 'apply', 'done'] as Step[]).map((s, i) => (
          <React.Fragment key={s}>
            {i > 0 && <div className={`flex-1 h-px ${['url','profile','details','apply','done'].indexOf(step) >= i ? 'bg-indigo-500' : 'bg-[var(--tsh-border)]'}`} />}
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium ${
              step === s ? 'bg-indigo-500 text-white' : ['url','profile','details','apply','done'].indexOf(step) > i ? 'bg-indigo-500/20 text-indigo-400' : 'bg-[var(--tsh-surface)] text-slate-500 border border-[var(--tsh-border)]'
            }`}>{i + 1}</div>
          </React.Fragment>
        ))}
      </div>

      {/* Timer bar (visible from step 4) */}
      {timerRunning && (
        <div className="mb-6 flex items-center gap-3 px-4 py-3 bg-indigo-500/10 border border-indigo-500/20 rounded-lg">
          <Clock size={18} className="text-indigo-400 animate-pulse" />
          <span className="text-lg font-mono text-indigo-300 font-semibold">{formatTime(elapsed)}</span>
          <span className="text-xs text-indigo-400/70">Timer running</span>
        </div>
      )}

      {/* Step 1: URL */}
      {step === 'url' && (
        <div className="bg-[var(--tsh-surface)] border border-[var(--tsh-border)] rounded-xl p-8">
          <div className="flex items-center gap-3 mb-6">
            <Link2 size={20} className="text-indigo-400" />
            <h2 className="text-lg font-semibold text-white">Enter Job URL</h2>
          </div>
          <p className="text-sm text-slate-400 mb-6">Paste the link to the job application you found. We'll check for duplicates before proceeding.</p>
          <input value={jobUrl} onChange={e => setJobUrl(e.target.value)}
            className={inputClass + ' mb-4'} placeholder="https://careers.example.com/job/12345"
            onKeyDown={e => e.key === 'Enter' && checkUrl()} />

          {/* Duplicate warning */}
          {duplicateResult?.isDuplicate && (
            <div className="mb-4 p-4 bg-amber-500/10 border border-amber-500/20 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <AlertTriangle size={16} className="text-amber-400" />
                <span className="text-sm font-medium text-amber-300">This job URL has been used before</span>
              </div>
              <div className="space-y-2 mt-3">
                {duplicateResult.existingApplications.map((app: any) => (
                  <div key={app.id} className="flex items-center gap-2 text-xs text-amber-200/80 bg-amber-500/5 px-3 py-2 rounded">
                    <span className="font-medium">{app.candidateName}</span>
                    <span className="text-amber-400/50">by {app.applierName}</span>
                    <span className="ml-auto text-amber-400/40">{new Date(app.appliedAt).toLocaleDateString()}</span>
                  </div>
                ))}
              </div>
              <p className="text-xs text-amber-400/60 mt-3">You can still apply with a different profile.</p>
              <button onClick={() => setStep('profile')} className="mt-3 px-4 py-2 bg-amber-500/20 text-amber-300 text-sm rounded-lg hover:bg-amber-500/30 transition-all">
                Proceed with different profile
              </button>
            </div>
          )}

          <button onClick={checkUrl} disabled={checking}
            className="flex items-center gap-2 px-6 py-2.5 bg-indigo-500 hover:bg-indigo-600 disabled:opacity-50 text-white text-sm font-medium rounded-lg transition-all">
            {checking ? <Loader2 size={16} className="animate-spin" /> : <ArrowRight size={16} />}
            {checking ? 'Checking...' : 'Check & Continue'}
          </button>
        </div>
      )}

      {/* Step 2: Select Profile */}
      {step === 'profile' && (
        <div className="bg-[var(--tsh-surface)] border border-[var(--tsh-border)] rounded-xl p-8">
          <div className="flex items-center gap-3 mb-6">
            <Users size={20} className="text-indigo-400" />
            <h2 className="text-lg font-semibold text-white">Select Candidate Profile</h2>
          </div>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {profiles.map(p => {
              const alreadyApplied = duplicateResult?.existingApplications?.find((a: any) => a.candidateId === p.id);
              return (
                <button key={p.id} onClick={() => selectProfile(p)} disabled={!!alreadyApplied}
                  className={`w-full flex items-center gap-4 p-4 rounded-lg border text-left transition-all ${
                    alreadyApplied ? 'opacity-40 cursor-not-allowed border-[var(--tsh-border)]' : 'border-[var(--tsh-border)] hover:border-indigo-500/40 hover:bg-indigo-500/5'
                  }`}>
                  <div className="w-10 h-10 rounded-full bg-indigo-500/20 flex items-center justify-center text-indigo-400 text-sm font-bold shrink-0">
                    {p.firstName?.[0]}{p.lastName?.[0]}
                  </div>
                  <div className="flex-1">
                    <div className="text-sm font-medium text-white">{p.firstName} {p.lastName}</div>
                    <div className="flex items-center gap-2 mt-1">
                      {p.tags?.slice(0, 3).map((t: any) => (
                        <span key={t.id} className="text-[10px] px-1.5 py-0.5 bg-slate-700/50 rounded text-slate-400">{t.name}</span>
                      ))}
                    </div>
                  </div>
                  <div className="text-right">
                    <span className={`text-xs font-medium ${p.completenessPercentage >= 70 ? 'text-emerald-400' : 'text-amber-400'}`}>{p.completenessPercentage}%</span>
                    {alreadyApplied && <div className="text-[10px] text-red-400 mt-0.5">Already applied</div>}
                  </div>
                </button>
              );
            })}
          </div>
          <button onClick={() => { setStep('url'); setDuplicateResult(null); }}
            className="mt-4 flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors">
            <ArrowLeft size={16} /> Back
          </button>
        </div>
      )}

      {/* Step 3: Job Details */}
      {step === 'details' && (
        <div className="bg-[var(--tsh-surface)] border border-[var(--tsh-border)] rounded-xl p-8">
          <h2 className="text-lg font-semibold text-white mb-2">Job Details</h2>
          <p className="text-sm text-slate-400 mb-6">Applying for: <span className="text-indigo-400">{selectedProfile?.firstName} {selectedProfile?.lastName}</span></p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Company Name *</label>
              <input value={companyName} onChange={e => setCompanyName(e.target.value)} className={inputClass} placeholder="Google" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Role Name *</label>
              <input value={roleName} onChange={e => setRoleName(e.target.value)} className={inputClass} placeholder="Senior Software Engineer" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Job Type *</label>
              <select value={jobTypeTagId} onChange={e => setJobTypeTagId(e.target.value)} className={inputClass}>
                <option value="">Select tag...</option>
                {tags.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Employment Type</label>
              <select value={employmentType} onChange={e => setEmploymentType(e.target.value)} className={inputClass}>
                <option value="full_time">Full Time</option>
                <option value="part_time">Part Time</option>
                <option value="contract">Contract</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Work Setup</label>
              <select value={workSetup} onChange={e => setWorkSetup(e.target.value)} className={inputClass}>
                <option value="onsite">On-site</option>
                <option value="hybrid">Hybrid</option>
                <option value="remote">Remote</option>
              </select>
            </div>
          </div>
          <div className="flex gap-3 mt-6">
            <button onClick={() => setStep('profile')} className="flex items-center gap-2 px-4 py-2.5 text-sm text-slate-400 border border-[var(--tsh-border)] rounded-lg hover:text-white transition-all">
              <ArrowLeft size={16} /> Back
            </button>
            <button onClick={startApplication}
              className="flex items-center gap-2 px-6 py-2.5 bg-indigo-500 hover:bg-indigo-600 text-white text-sm font-medium rounded-lg transition-all">
              <Play size={16} /> Start Timer & Apply
            </button>
          </div>
        </div>
      )}

      {/* Step 4: Application - Copy fields */}
      {step === 'apply' && selectedProfile && (
        <div>
          <div className="bg-[var(--tsh-surface)] border border-[var(--tsh-border)] rounded-xl p-6 mb-6">
            <h2 className="text-lg font-semibold text-white mb-1">Copy Candidate Info</h2>
            <p className="text-sm text-slate-400 mb-5">Click the copy button next to each field, then paste into the job application form.</p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <CopyField label="Full Name" value={`${selectedProfile.firstName} ${selectedProfile.lastName}`} field="name" />
              <CopyField label="Email" value={selectedProfile.email} field="email" />
              <CopyField label="Phone" value={selectedProfile.phone} field="phone" />
              <CopyField label="Address" value={selectedProfile.address} field="address" />
              <CopyField label="Post Code" value={selectedProfile.postCode} field="postCode" />
              <CopyField label="DOB" value={selectedProfile.dob?.split('T')[0]} field="dob" />
              <CopyField label="LinkedIn" value={selectedProfile.linkedin} field="linkedin" />
              <CopyField label="GitHub" value={selectedProfile.github} field="github" />
            </div>

            {selectedProfile.about && (
              <div className="mt-4">
                <CopyField label="About / Professional Summary" value={selectedProfile.about} field="about" />
              </div>
            )}
          </div>

          {/* Skills */}
          {selectedProfile.skillSubsections?.length > 0 && (
            <div className="bg-[var(--tsh-surface)] border border-[var(--tsh-border)] rounded-xl p-6 mb-6">
              <h3 className="text-sm font-semibold text-slate-300 mb-4">Skills</h3>
              <div className="space-y-3">
                {selectedProfile.skillSubsections.map((ss: any) => (
                  <CopyField key={ss.id} label={ss.name} value={ss.items?.map((i: any) => i.name).join(', ')} field={`skill-${ss.id}`} />
                ))}
              </div>
            </div>
          )}

          {/* Work Experience */}
          {selectedProfile.workExperiences?.length > 0 && (
            <div className="bg-[var(--tsh-surface)] border border-[var(--tsh-border)] rounded-xl p-6 mb-6">
              <h3 className="text-sm font-semibold text-slate-300 mb-4">Work Experience</h3>
              <div className="space-y-3">
                {selectedProfile.workExperiences.map((we: any) => (
                  <CopyField key={we.id} label={`${we.role} at ${we.company}`}
                    value={`${we.role} at ${we.company}\n${we.employmentType?.replace('_', ' ')} | ${we.workSetup}\n${we.startDate?.split('T')[0]} - ${we.isCurrent ? 'Present' : we.endDate?.split('T')[0] || ''}\n${we.description || ''}`}
                    field={`we-${we.id}`} />
                ))}
              </div>
            </div>
          )}

          {/* Complete */}
          <div className="bg-[var(--tsh-surface)] border border-[var(--tsh-border)] rounded-xl p-6">
            <h3 className="text-sm font-semibold text-slate-300 mb-3">Notes (optional)</h3>
            <textarea value={note} onChange={e => setNote(e.target.value)}
              className={inputClass + ' min-h-[80px] resize-y mb-4'} placeholder="Any notes about this application..." />
            <button onClick={completeApplication} disabled={completing}
              className="flex items-center gap-2 px-6 py-2.5 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white text-sm font-medium rounded-lg transition-all">
              {completing ? <Loader2 size={16} className="animate-spin" /> : <Square size={16} />}
              {completing ? 'Completing...' : 'Mark as Complete'}
            </button>
          </div>
        </div>
      )}

      {/* Step 5: Done - Suggestions */}
      {step === 'done' && (
        <div className="bg-[var(--tsh-surface)] border border-[var(--tsh-border)] rounded-xl p-8 text-center">
          <CheckCircle size={48} className="text-emerald-400 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-white mb-2">Application Complete!</h2>
          <p className="text-sm text-slate-400 mb-2">
            Applied for <span className="text-white">{selectedProfile?.firstName} {selectedProfile?.lastName}</span> at <span className="text-white">{companyName}</span>
          </p>
          <p className="text-sm text-slate-500 mb-6">Time: {formatTime(elapsed)}</p>

          {/* Bulk suggestions */}
          {suggestions.length > 0 && (
            <div className="text-left mt-6 pt-6 border-t border-[var(--tsh-border)]">
              <h3 className="text-sm font-semibold text-slate-300 mb-3">
                Other profiles that match this job type:
              </h3>
              <div className="space-y-2 mb-6">
                {suggestions.map((s: any) => (
                  <div key={s.id} className="flex items-center justify-between p-3 bg-[var(--tsh-navy)] rounded-lg border border-[var(--tsh-border)]">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-indigo-500/20 flex items-center justify-center text-indigo-400 text-xs font-bold">
                        {s.firstName?.[0]}{s.lastName?.[0]}
                      </div>
                      <span className="text-sm text-white">{s.firstName} {s.lastName}</span>
                      <span className="text-xs text-slate-500">{s.completenessPercentage}%</span>
                    </div>
                    <button onClick={() => {
                      setSelectedProfile(s);
                      setStep('details');
                      setApplicationId('');
                      setElapsed(0);
                      setNote('');
                    }}
                      className="px-3 py-1.5 bg-indigo-500/15 text-indigo-400 text-xs font-medium rounded-lg hover:bg-indigo-500/25 transition-all">
                      Apply with this profile
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex gap-3 justify-center">
            <button onClick={() => navigate('/kanban')}
              className="px-5 py-2.5 text-sm text-slate-400 border border-[var(--tsh-border)] rounded-lg hover:text-white transition-all">
              View Board
            </button>
            <button onClick={() => { setStep('url'); setJobUrl(''); setDuplicateResult(null); setSelectedProfile(null); }}
              className="px-5 py-2.5 bg-indigo-500 hover:bg-indigo-600 text-white text-sm font-medium rounded-lg transition-all">
              New Application
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
