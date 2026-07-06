import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { ArrowLeft, Edit, CheckCircle, XCircle, Download, Copy, Check } from 'lucide-react';

export default function ProfileDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const { toast } = useToast();
  const [profile, setProfile] = useState<any>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [showReject, setShowReject] = useState(false);
  const [copiedField, setCopiedField] = useState('');

  useEffect(() => {
    api.get(`/profiles/${id}`).then(r => setProfile(r.data));
  }, [id]);

  const copyText = (text: string, field: string) => {
    navigator.clipboard.writeText(text || '');
    setCopiedField(field);
    setTimeout(() => setCopiedField(''), 1500);
  };

  const approve = async () => {
    await api.post(`/profiles/${id}/approve`);
    toast('Profile approved', 'success');
    setProfile({ ...profile, approvalStatus: 'approved' });
  };

  const reject = async () => {
    await api.post(`/profiles/${id}/reject`, { reason: rejectReason });
    toast('Profile rejected', 'info');
    setProfile({ ...profile, approvalStatus: 'rejected', rejectionReason: rejectReason });
    setShowReject(false);
  };

  if (!profile) return <div className="flex items-center justify-center h-64 text-slate-500">Loading...</div>;

  const CopyButton = ({ text, field }: { text: string; field: string }) => (
    <button onClick={() => copyText(text, field)}
      className="ml-2 p-1 text-slate-500 hover:text-indigo-400 transition-colors inline-flex">
      {copiedField === field ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
    </button>
  );

  const InfoRow = ({ label, value, field }: { label: string; value: string; field: string }) => (
    <div className="flex items-start justify-between py-2.5 border-b border-[var(--tsh-border)] last:border-0">
      <span className="text-xs text-slate-500 w-28 shrink-0">{label}</span>
      <div className="flex items-center gap-1 text-sm text-slate-200 text-right flex-1 justify-end">
        <span>{value || '—'}</span>
        {value && <CopyButton text={value} field={field} />}
      </div>
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto">
      <button onClick={() => navigate('/profiles')} className="flex items-center gap-2 text-sm text-slate-400 hover:text-white mb-6 transition-colors">
        <ArrowLeft size={16} /> Back to profiles
      </button>

      <div className="flex items-start justify-between mb-8">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-xl bg-indigo-500/20 flex items-center justify-center text-indigo-400 text-lg font-bold">
            {profile.firstName?.[0]}{profile.lastName?.[0]}
          </div>
          <div>
            <h1 className="text-2xl font-semibold text-white">{profile.firstName} {profile.lastName}</h1>
            <div className="flex items-center gap-3 mt-1">
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                profile.approvalStatus === 'approved' ? 'bg-emerald-500/15 text-emerald-400' :
                profile.approvalStatus === 'pending' ? 'bg-amber-500/15 text-amber-400' : 'bg-red-500/15 text-red-400'
              }`}>{profile.approvalStatus}</span>
              <span className="text-xs text-slate-500">{profile.completenessPercentage}% complete</span>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          {isAdmin && profile.approvalStatus === 'pending' && (
            <>
              <button onClick={approve}
                className="flex items-center gap-1.5 px-4 py-2 bg-emerald-500/15 text-emerald-400 text-sm font-medium rounded-lg hover:bg-emerald-500/25 transition-all">
                <CheckCircle size={16} /> Approve
              </button>
              <button onClick={() => setShowReject(true)}
                className="flex items-center gap-1.5 px-4 py-2 bg-red-500/15 text-red-400 text-sm font-medium rounded-lg hover:bg-red-500/25 transition-all">
                <XCircle size={16} /> Reject
              </button>
            </>
          )}
          <button onClick={() => navigate(`/profiles/${id}/edit`)}
            className="flex items-center gap-1.5 px-4 py-2 bg-indigo-500/15 text-indigo-400 text-sm font-medium rounded-lg hover:bg-indigo-500/25 transition-all">
            <Edit size={16} /> Edit
          </button>
        </div>
      </div>

      {/* Reject dialog */}
      {showReject && (
        <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-lg">
          <p className="text-sm text-red-300 mb-2">Provide a reason for rejection:</p>
          <textarea value={rejectReason} onChange={e => setRejectReason(e.target.value)}
            className="w-full px-3 py-2 bg-[var(--tsh-navy)] border border-red-500/30 rounded-lg text-sm text-white mb-3" />
          <div className="flex gap-2">
            <button onClick={reject} className="px-3 py-1.5 bg-red-500 text-white text-xs rounded-lg">Confirm Reject</button>
            <button onClick={() => setShowReject(false)} className="px-3 py-1.5 text-slate-400 text-xs">Cancel</button>
          </div>
        </div>
      )}

      {profile.rejectionReason && profile.approvalStatus === 'rejected' && (
        <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-lg">
          <p className="text-xs text-red-400 font-medium mb-1">Rejection Reason</p>
          <p className="text-sm text-red-200">{profile.rejectionReason}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Personal Info */}
        <div className="bg-[var(--tsh-surface)] border border-[var(--tsh-border)] rounded-xl p-6">
          <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-4">Personal Information</h2>
          <InfoRow label="Email" value={profile.email} field="email" />
          <InfoRow label="Phone" value={profile.phone} field="phone" />
          <InfoRow label="Address" value={profile.address} field="address" />
          <InfoRow label="Post Code" value={profile.postCode} field="postCode" />
          <InfoRow label="DOB" value={profile.dob?.split('T')[0]} field="dob" />
          <InfoRow label="LinkedIn" value={profile.linkedin} field="linkedin" />
          <InfoRow label="GitHub" value={profile.github} field="github" />
        </div>

        {/* About */}
        <div className="bg-[var(--tsh-surface)] border border-[var(--tsh-border)] rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">About</h2>
            {profile.about && <CopyButton text={profile.about} field="about" />}
          </div>
          <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap">{profile.about || 'No summary provided'}</p>

          {/* Tags */}
          {profile.tags?.length > 0 && (
            <div className="mt-6 pt-4 border-t border-[var(--tsh-border)]">
              <h3 className="text-xs text-slate-500 mb-2">Tags</h3>
              <div className="flex flex-wrap gap-1.5">
                {profile.tags.map((tag: any) => (
                  <span key={tag.id} className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
                    {tag.name}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* CV */}
          {profile.cvPath && (
            <div className="mt-6 pt-4 border-t border-[var(--tsh-border)]">
              <a href={`/uploads/${profile.cvPath}`} target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-2 text-sm text-indigo-400 hover:text-indigo-300 transition-colors">
                <Download size={14} /> Download CV
              </a>
            </div>
          )}
        </div>

        {/* Skills */}
        <div className="bg-[var(--tsh-surface)] border border-[var(--tsh-border)] rounded-xl p-6">
          <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-4">Skills</h2>
          {profile.skillSubsections?.length > 0 ? profile.skillSubsections.map((ss: any) => (
            <div key={ss.id} className="mb-4 last:mb-0">
              <div className="flex items-center gap-2 mb-2">
                <h3 className="text-sm font-medium text-slate-300">{ss.name}</h3>
                <CopyButton text={ss.items?.map((i: any) => i.name).join(', ')} field={`ss-${ss.id}`} />
              </div>
              <div className="flex flex-wrap gap-1.5 pl-4">
                {ss.items?.map((item: any) => (
                  <span key={item.id} className="px-2.5 py-1 rounded-md text-xs bg-slate-700/50 text-slate-300 border border-slate-600/50">
                    {item.name}
                  </span>
                ))}
              </div>
            </div>
          )) : <p className="text-xs text-slate-500">No skills listed</p>}
        </div>

        {/* Work Experience */}
        <div className="bg-[var(--tsh-surface)] border border-[var(--tsh-border)] rounded-xl p-6">
          <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-4">Work Experience</h2>
          {profile.workExperiences?.length > 0 ? profile.workExperiences.map((we: any) => (
            <div key={we.id} className="mb-5 pb-4 border-b border-[var(--tsh-border)] last:border-0 last:mb-0 last:pb-0">
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-sm font-medium text-white">{we.role}</div>
                  <div className="text-xs text-slate-400">{we.company}</div>
                </div>
                <CopyButton text={`${we.role} at ${we.company} (${we.employmentType?.replace('_', ' ')}, ${we.workSetup}) ${we.startDate?.split('T')[0]} - ${we.isCurrent ? 'Present' : we.endDate?.split('T')[0] || ''}\n${we.description || ''}`} field={`we-${we.id}`} />
              </div>
              <div className="flex gap-2 mt-1.5">
                <span className="text-[10px] px-1.5 py-0.5 bg-slate-700/50 rounded text-slate-400">{we.employmentType?.replace('_', ' ')}</span>
                <span className="text-[10px] px-1.5 py-0.5 bg-slate-700/50 rounded text-slate-400">{we.workSetup}</span>
                {we.isCurrent && <span className="text-[10px] px-1.5 py-0.5 bg-emerald-500/15 rounded text-emerald-400">Current</span>}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                {we.startDate?.split('T')[0]} — {we.isCurrent ? 'Present' : we.endDate?.split('T')[0]}
              </div>
              {we.description && <p className="text-xs text-slate-400 mt-2 leading-relaxed">{we.description}</p>}
            </div>
          )) : <p className="text-xs text-slate-500">No work experience listed</p>}
        </div>
      </div>
    </div>
  );
}
