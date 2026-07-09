function calculateCompleteness(profile) {
  let score = 0;
  if (profile.firstName) score += 5;
  if (profile.lastName) score += 5;
  if (profile.email) score += 5;
  if (profile.phone) score += 5;
  if (profile.address) score += 5;
  if (profile.postCode) score += 5;
  if (profile.dob) score += 5;
  if (profile.linkedin) score += 5;
  if (profile.github) score += 5;
  if (profile.about) score += 10;
  if (profile.tags && profile.tags.length > 0) score += 5;
  if (profile.skillSubsections && profile.skillSubsections.length > 0) score += 15;
  if (profile.workExperiences && profile.workExperiences.length > 0) score += 15;
  if (profile.cvPath) score += 10;
  return score;
}

module.exports = { calculateCompleteness };
