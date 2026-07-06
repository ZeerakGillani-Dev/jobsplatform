import { CandidateProfile } from '../entities/CandidateProfile';

export function calculateCompleteness(profile: Partial<CandidateProfile> & {
  tags?: any[];
  skillSubsections?: any[];
  workExperiences?: any[];
  cvPath?: string | null;
}): number {
  let score = 0;
  const weights: Record<string, number> = {
    firstName: 5,
    lastName: 5,
    email: 5,
    phone: 5,
    address: 5,
    postCode: 5,
    dob: 5,
    linkedin: 5,
    github: 5,
    about: 10,
    tags: 5,
    skills: 15,
    workExperience: 15,
    cv: 10,
  };

  if (profile.firstName) score += weights.firstName;
  if (profile.lastName) score += weights.lastName;
  if (profile.email) score += weights.email;
  if (profile.phone) score += weights.phone;
  if (profile.address) score += weights.address;
  if (profile.postCode) score += weights.postCode;
  if (profile.dob) score += weights.dob;
  if (profile.linkedin) score += weights.linkedin;
  if (profile.github) score += weights.github;
  if (profile.about) score += weights.about;
  if (profile.tags && profile.tags.length > 0) score += weights.tags;
  if (profile.skillSubsections && profile.skillSubsections.length > 0) score += weights.skills;
  if (profile.workExperiences && profile.workExperiences.length > 0) score += weights.workExperience;
  if (profile.cvPath) score += weights.cv;

  return score;
}
