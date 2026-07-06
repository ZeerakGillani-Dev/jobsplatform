import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../api';
import { useToast } from '../contexts/ToastContext';
import { Plus, Trash2, Save, ArrowLeft, Upload, GripVertical } from 'lucide-react';

const EMPLOYMENT_TYPES = [
  { value: 'full_time', label: 'Full Time' },
  { value: 'part_time', label: 'Part Time' },
  { value: 'contract', label: 'Contract' },
];
const WORK_SETUPS = [
  { value: 'onsite', label: 'On-site' },
  { value: 'hybrid', label: 'Hybrid' },
  { value: 'remote', label: 'Remote' },
];

export default function ProfileFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { toast } = useToast();

  const [tags, setTags] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);
  const [cvFile, setCvFile] = useState<File | null>(null);

  const [form, setForm] = useState({
    firstName: '', lastName: '', email: '', phone: '', address: '',
    postCode: '', dob: '', linkedin: '', github: '', about: '',
    tagIds: [] as string[],
    skillSubsections: [{ name: 'Languages', sortOrder: 0, items: [{ name: '', sortOrder: 0 }] }] as any[],
    workExperiences: [] as any[],
  });

  useEffect(() => {
    api.get('/tags').then(r => setTags(r.data));
    if (isEdit) {
      api.get(`/profiles/${id}`).then(r => {
        const p = r.data;
        setForm({
          firstName: p.firstName || '', lastName: p.lastName || '', email: p.email || '',
          phone: p.phone || '', address: p.address || '', postCode: p.postCode || '',
          dob: p.dob ? p.dob.split('T')[0] : '', linkedin: p.linkedin || '',
          github: p.github || '', about: p.about || '',
          tagIds: (p.tags || []).map((t: any) => t.id),
          skillSubsections: p.skillSubsections?.length > 0 ? p.skillSubsections.map((ss: any) => ({
            name: ss.name, sortOrder: ss.sortOrder,
            items: ss.items?.length > 0 ? ss.items.map((i: any) => ({ name: i.name, sortOrder: i.sortOrder })) : [{ name: '', sortOrder: 0 }]
          })) : [{ name: 'Languages', sortOrder: 0, items: [{ name: '', sortOrder: 0 }] }],
          workExperiences: p.workExperiences || [],
        });
      });
    }
  }, [id]);

  const updateField = (field: string, value: any) => setForm(prev => ({ ...prev, [field]: value }));

  // Skill subsections
  const addSubsection = () => {
    updateField('skillSubsections', [...form.skillSubsections, { name: '', sortOrder: form.skillSubsections.length, items: [{ name: '', sortOrder: 0 }] }]);
  };
  const removeSubsection = (idx: number) => {
    updateField('skillSubsections', form.skillSubsections.filter((_: any, i: number) => i !== idx));
  };
  const updateSubsection = (idx: number, field: string, value: any) => {
    const updated = [...form.skillSubsections];
    updated[idx] = { ...updated[idx], [field]: value };
    updateField('skillSubsections', updated);
  };
  const addSkillItem = (ssIdx: number) => {
    const updated = [...form.skillSubsections];
    updated[ssIdx].items.push({ name: '', sortOrder: updated[ssIdx].items.length });
    updateField('skillSubsections', updated);
  };
  const removeSkillItem = (ssIdx: number, itemIdx: number) => {
    const updated = [...form.skillSubsections];
    updated[ssIdx].items = updated[ssIdx].items.filter((_: any, i: number) => i !== itemIdx);
    updateField('skillSubsections', updated);
  };
  const updateSkillItem = (ssIdx: number, itemIdx: number, value: string) => {
    const updated = [...form.skillSubsections];
    updated[ssIdx].items[itemIdx] = { ...updated[ssIdx].items[itemIdx], name: value };
    updateField('skillSubsections', updated);
  };

  // Work experiences
  const addWorkExp = () => {
    updateField('workExperiences', [...form.workExperiences, {
      company: '', role: '', description: '', employmentType: 'full_time',
      workSetup: 'onsite', startDate: '', endDate: '', isCurrent: false
    }]);
  };
  const removeWorkExp = (idx: number) => {
    updateField('workExperiences', form.workExperiences.filter((_: any, i: number) => i !== idx));
  };
  const updateWorkExp = (idx: number, field: string, value: any) => {
    const updated = [...form.workExperiences];
    updated[idx] = { ...updated[idx], [field]: value };
    if (field === 'isCurrent' && value) updated[idx].endDate = '';
    updateField('workExperiences', updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.firstName || !form.lastName) {
      toast('First and last name are required', 'error');
      return;
    }
    setSaving(true);
    try {
      // Filter empty skill items
      const cleaned = {
        ...form,
        skillSubsections: form.skillSubsections
          .filter(ss => ss.name)
          .map(ss => ({ ...ss, items: ss.items.filter((i: any) => i.name) })),
        workExperiences: form.workExperiences.filter((we: any) => we.company && we.role),
      };

      let profileId = id;
      if (isEdit) {
        await api.put(`/profiles/${id}`, cleaned);
        toast('Profile updated', 'success');
      } else {
        const res = await api.post('/profiles', cleaned);
        profileId = res.data.id;
        toast('Profile created', 'success');
      }

      if (cvFile && profileId) {
        const fd = new FormData();
        fd.append('cv', cvFile);
        await api.post(`/profiles/${profileId}/upload-cv`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      }

      navigate('/profiles');
    } catch (err: any) {
      toast(err.response?.data?.error || 'Failed to save profile', 'error');
    } finally {
      setSaving(false);
    }
  };

  const inputClass = "w-full px-3.5 py-2.5 bg-[var(--tsh-navy)] border border-[var(--tsh-border)] rounded-lg text-sm text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/50 transition-all";
  const labelClass = "block text-xs font-medium text-slate-400 mb-1.5";

  return (
    <div className="max-w-4xl mx-auto">
      <button onClick={() => navigate('/profiles')} className="flex items-center gap-2 text-sm text-slate-400 hover:text-white mb-6 transition-colors">
        <ArrowLeft size={16} /> Back to profiles
      </button>

      <h1 className="text-2xl font-semibold text-white mb-8">{isEdit ? 'Edit Profile' : 'Create New Profile'}</h1>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Basic Info */}
        <section className="bg-[var(--tsh-surface)] border border-[var(--tsh-border)] rounded-xl p-6">
          <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-5">Personal Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>First Name *</label>
              <input value={form.firstName} onChange={e => updateField('firstName', e.target.value)} className={inputClass} placeholder="John" required />
            </div>
            <div>
              <label className={labelClass}>Last Name *</label>
              <input value={form.lastName} onChange={e => updateField('lastName', e.target.value)} className={inputClass} placeholder="Doe" required />
            </div>
            <div>
              <label className={labelClass}>Email</label>
              <input type="email" value={form.email} onChange={e => updateField('email', e.target.value)} className={inputClass} placeholder="john@example.com" />
            </div>
            <div>
              <label className={labelClass}>Phone</label>
              <input value={form.phone} onChange={e => updateField('phone', e.target.value)} className={inputClass} placeholder="+44 7700 900000" />
            </div>
            <div className="md:col-span-2">
              <label className={labelClass}>Address</label>
              <input value={form.address} onChange={e => updateField('address', e.target.value)} className={inputClass} placeholder="123 Main St, London" />
            </div>
            <div>
              <label className={labelClass}>Post Code</label>
              <input value={form.postCode} onChange={e => updateField('postCode', e.target.value)} className={inputClass} placeholder="SW1A 1AA" />
            </div>
            <div>
              <label className={labelClass}>Date of Birth</label>
              <input type="date" value={form.dob} onChange={e => updateField('dob', e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>LinkedIn</label>
              <input value={form.linkedin} onChange={e => updateField('linkedin', e.target.value)} className={inputClass} placeholder="https://linkedin.com/in/..." />
            </div>
            <div>
              <label className={labelClass}>GitHub</label>
              <input value={form.github} onChange={e => updateField('github', e.target.value)} className={inputClass} placeholder="https://github.com/..." />
            </div>
            <div className="md:col-span-2">
              <label className={labelClass}>About / Professional Summary</label>
              <textarea value={form.about} onChange={e => updateField('about', e.target.value)} className={inputClass + ' min-h-[100px] resize-y'} placeholder="Brief professional summary..." />
            </div>
          </div>
        </section>

        {/* Tags */}
        <section className="bg-[var(--tsh-surface)] border border-[var(--tsh-border)] rounded-xl p-6">
          <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-5">Tags</h2>
          <div className="flex flex-wrap gap-2">
            {tags.map(tag => (
              <button key={tag.id} type="button"
                onClick={() => {
                  const ids = form.tagIds.includes(tag.id)
                    ? form.tagIds.filter(id => id !== tag.id)
                    : [...form.tagIds, tag.id];
                  updateField('tagIds', ids);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                  form.tagIds.includes(tag.id)
                    ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40'
                    : 'bg-transparent text-slate-400 border-[var(--tsh-border)] hover:border-slate-500'
                }`}>
                {tag.name}
              </button>
            ))}
            {tags.length === 0 && <p className="text-xs text-slate-500">No tags available. Ask an admin to create some.</p>}
          </div>
        </section>

        {/* Skills */}
        <section className="bg-[var(--tsh-surface)] border border-[var(--tsh-border)] rounded-xl p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wider">Skills</h2>
            <button type="button" onClick={addSubsection}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-indigo-400 hover:text-indigo-300 bg-indigo-500/10 hover:bg-indigo-500/20 rounded-lg transition-all">
              <Plus size={14} /> Add Subsection
            </button>
          </div>

          <div className="space-y-5">
            {form.skillSubsections.map((ss: any, ssIdx: number) => (
              <div key={ssIdx} className="bg-[var(--tsh-navy)] rounded-lg p-4 border border-[var(--tsh-border)]">
                <div className="flex items-center gap-3 mb-3">
                  <GripVertical size={14} className="text-slate-600" />
                  <input value={ss.name}
                    onChange={e => updateSubsection(ssIdx, 'name', e.target.value)}
                    className="flex-1 px-3 py-2 bg-transparent border border-[var(--tsh-border)] rounded-lg text-sm text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500"
                    placeholder="Subsection name (e.g. Languages, Stacks, Tools)" />
                  <button type="button" onClick={() => removeSubsection(ssIdx)}
                    className="p-1.5 text-slate-500 hover:text-red-400 transition-colors">
                    <Trash2 size={14} />
                  </button>
                </div>
                <div className="pl-7 space-y-2">
                  {ss.items.map((item: any, itemIdx: number) => (
                    <div key={itemIdx} className="flex items-center gap-2">
                      <span className="text-slate-600 text-xs">└</span>
                      <input value={item.name}
                        onChange={e => updateSkillItem(ssIdx, itemIdx, e.target.value)}
                        className="flex-1 px-3 py-1.5 bg-[var(--tsh-surface)] border border-[var(--tsh-border)] rounded-md text-sm text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500"
                        placeholder="Skill name" />
                      <button type="button" onClick={() => removeSkillItem(ssIdx, itemIdx)}
                        className="p-1 text-slate-600 hover:text-red-400 transition-colors">
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                  <button type="button" onClick={() => addSkillItem(ssIdx)}
                    className="flex items-center gap-1 text-[11px] text-indigo-400 hover:text-indigo-300 ml-4 mt-1">
                    <Plus size={12} /> Add skill
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Work Experience */}
        <section className="bg-[var(--tsh-surface)] border border-[var(--tsh-border)] rounded-xl p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wider">Work Experience</h2>
            <button type="button" onClick={addWorkExp}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-indigo-400 hover:text-indigo-300 bg-indigo-500/10 hover:bg-indigo-500/20 rounded-lg transition-all">
              <Plus size={14} /> Add Experience
            </button>
          </div>

          <div className="space-y-5">
            {form.workExperiences.map((we: any, idx: number) => (
              <div key={idx} className="bg-[var(--tsh-navy)] rounded-lg p-4 border border-[var(--tsh-border)]">
                <div className="flex justify-between items-start mb-3">
                  <span className="text-xs text-slate-500">Experience #{idx + 1}</span>
                  <button type="button" onClick={() => removeWorkExp(idx)} className="text-slate-500 hover:text-red-400"><Trash2 size={14} /></button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass}>Company *</label>
                    <input value={we.company} onChange={e => updateWorkExp(idx, 'company', e.target.value)} className={inputClass} placeholder="Acme Inc." />
                  </div>
                  <div>
                    <label className={labelClass}>Role *</label>
                    <input value={we.role} onChange={e => updateWorkExp(idx, 'role', e.target.value)} className={inputClass} placeholder="Senior Developer" />
                  </div>
                  <div>
                    <label className={labelClass}>Employment Type</label>
                    <select value={we.employmentType} onChange={e => updateWorkExp(idx, 'employmentType', e.target.value)} className={inputClass}>
                      {EMPLOYMENT_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className={labelClass}>Work Setup</label>
                    <select value={we.workSetup} onChange={e => updateWorkExp(idx, 'workSetup', e.target.value)} className={inputClass}>
                      {WORK_SETUPS.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className={labelClass}>Start Date</label>
                    <input type="date" value={we.startDate?.split('T')[0] || ''} onChange={e => updateWorkExp(idx, 'startDate', e.target.value)} className={inputClass} />
                  </div>
                  <div>
                    <label className={labelClass}>End Date</label>
                    <input type="date" value={we.endDate?.split('T')[0] || ''} onChange={e => updateWorkExp(idx, 'endDate', e.target.value)} className={inputClass} disabled={we.isCurrent} />
                  </div>
                  <div className="md:col-span-2 flex items-center gap-2">
                    <input type="checkbox" id={`current-${idx}`} checked={we.isCurrent}
                      onChange={e => updateWorkExp(idx, 'isCurrent', e.target.checked)}
                      className="w-4 h-4 rounded border-slate-600 bg-[var(--tsh-navy)] text-indigo-500 focus:ring-indigo-500" />
                    <label htmlFor={`current-${idx}`} className="text-xs text-slate-400">Currently working here</label>
                  </div>
                  <div className="md:col-span-2">
                    <label className={labelClass}>Description</label>
                    <textarea value={we.description} onChange={e => updateWorkExp(idx, 'description', e.target.value)}
                      className={inputClass + ' min-h-[80px] resize-y'} placeholder="Describe responsibilities..." />
                  </div>
                </div>
              </div>
            ))}
            {form.workExperiences.length === 0 && (
              <p className="text-xs text-slate-500 text-center py-4">No work experience added yet</p>
            )}
          </div>
        </section>

        {/* CV Upload */}
        <section className="bg-[var(--tsh-surface)] border border-[var(--tsh-border)] rounded-xl p-6">
          <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-5">CV / Resume</h2>
          <label className="flex items-center gap-4 p-4 border-2 border-dashed border-[var(--tsh-border)] rounded-lg cursor-pointer hover:border-indigo-500/40 transition-all">
            <Upload size={20} className="text-slate-500" />
            <div>
              <span className="text-sm text-slate-300">{cvFile ? cvFile.name : 'Choose PDF file'}</span>
              <p className="text-[10px] text-slate-500 mt-0.5">Max 10MB, PDF format</p>
            </div>
            <input type="file" accept=".pdf" className="hidden" onChange={e => setCvFile(e.target.files?.[0] || null)} />
          </label>
        </section>

        {/* Submit */}
        <div className="flex justify-end gap-3">
          <button type="button" onClick={() => navigate('/profiles')}
            className="px-5 py-2.5 text-sm text-slate-400 hover:text-white border border-[var(--tsh-border)] rounded-lg transition-all">
            Cancel
          </button>
          <button type="submit" disabled={saving}
            className="flex items-center gap-2 px-6 py-2.5 bg-indigo-500 hover:bg-indigo-600 disabled:opacity-50 text-white text-sm font-medium rounded-lg transition-all">
            <Save size={16} /> {saving ? 'Saving...' : isEdit ? 'Update Profile' : 'Create Profile'}
          </button>
        </div>
      </form>
    </div>
  );
}
