const { DataTypes } = require('sequelize');
const sequelize = require('../database');

// ─── User ───
const User = sequelize.define('User', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  firstName: { type: DataTypes.STRING(100), allowNull: false },
  lastName: { type: DataTypes.STRING(100), allowNull: false },
  email: { type: DataTypes.STRING(255), allowNull: false, unique: true },
  password: { type: DataTypes.STRING(255), allowNull: false },
  role: { type: DataTypes.ENUM('admin', 'applier'), defaultValue: 'applier' },
  isActive: { type: DataTypes.BOOLEAN, defaultValue: true },
  avatarUrl: { type: DataTypes.STRING(500), allowNull: true },
}, { tableName: 'users' });

// ─── Tag ───
const Tag = sequelize.define('Tag', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  name: { type: DataTypes.STRING(100), allowNull: false, unique: true },
  color: { type: DataTypes.STRING(7), defaultValue: '#6366f1' },
}, { tableName: 'tags', updatedAt: false });

// ─── Candidate Profile ───
const CandidateProfile = sequelize.define('CandidateProfile', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  firstName: { type: DataTypes.STRING(100), allowNull: false },
  lastName: { type: DataTypes.STRING(100), allowNull: false },
  email: { type: DataTypes.STRING(255), allowNull: true },
  phone: { type: DataTypes.STRING(30), allowNull: true },
  address: { type: DataTypes.TEXT, allowNull: true },
  postCode: { type: DataTypes.STRING(20), allowNull: true },
  dob: { type: DataTypes.DATEONLY, allowNull: true },
  linkedin: { type: DataTypes.STRING(500), allowNull: true },
  github: { type: DataTypes.STRING(500), allowNull: true },
  about: { type: DataTypes.TEXT, allowNull: true },
  cvPath: { type: DataTypes.STRING(500), allowNull: true },
  completenessPercentage: { type: DataTypes.INTEGER, defaultValue: 0 },
  approvalStatus: { type: DataTypes.ENUM('pending', 'approved', 'rejected'), defaultValue: 'pending' },
  rejectionReason: { type: DataTypes.TEXT, allowNull: true },
  createdById: { type: DataTypes.UUID, allowNull: false },
  approvedById: { type: DataTypes.UUID, allowNull: true },
}, { tableName: 'candidate_profiles' });

// ─── Skill Subsection ───
const SkillSubsection = sequelize.define('SkillSubsection', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  name: { type: DataTypes.STRING(100), allowNull: false },
  sortOrder: { type: DataTypes.INTEGER, defaultValue: 0 },
  candidateId: { type: DataTypes.UUID, allowNull: false },
}, { tableName: 'skill_subsections', timestamps: false });

// ─── Skill Item ───
const SkillItem = sequelize.define('SkillItem', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  name: { type: DataTypes.STRING(100), allowNull: false },
  sortOrder: { type: DataTypes.INTEGER, defaultValue: 0 },
  subsectionId: { type: DataTypes.UUID, allowNull: false },
}, { tableName: 'skill_items', timestamps: false });

// ─── Work Experience ───
const WorkExperience = sequelize.define('WorkExperience', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  company: { type: DataTypes.STRING(200), allowNull: false },
  role: { type: DataTypes.STRING(200), allowNull: false },
  description: { type: DataTypes.TEXT, allowNull: true },
  employmentType: { type: DataTypes.ENUM('full_time', 'part_time', 'contract'), allowNull: false },
  workSetup: { type: DataTypes.ENUM('onsite', 'hybrid', 'remote'), allowNull: false },
  startDate: { type: DataTypes.DATEONLY, allowNull: false },
  endDate: { type: DataTypes.DATEONLY, allowNull: true },
  isCurrent: { type: DataTypes.BOOLEAN, defaultValue: false },
  candidateId: { type: DataTypes.UUID, allowNull: false },
}, { tableName: 'work_experiences', timestamps: false });

// ─── Job Application ───
const JobApplication = sequelize.define('JobApplication', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  jobUrl: { type: DataTypes.TEXT, allowNull: false },
  companyName: { type: DataTypes.STRING(200), allowNull: false },
  roleName: { type: DataTypes.STRING(200), allowNull: false },
  employmentType: { type: DataTypes.ENUM('full_time', 'part_time', 'contract'), allowNull: false },
  workSetup: { type: DataTypes.ENUM('onsite', 'hybrid', 'remote'), allowNull: false },
  status: { type: DataTypes.ENUM('applied', 'initial_interview', 'round_1', 'round_2', 'technical_round', 'final_round', 'landed', 'failed'), defaultValue: 'applied' },
  timerStart: { type: DataTypes.DATE, allowNull: true },
  timerEnd: { type: DataTypes.DATE, allowNull: true },
  durationSeconds: { type: DataTypes.INTEGER, allowNull: true },
  lastStatusChange: { type: DataTypes.DATE, allowNull: true },
  candidateId: { type: DataTypes.UUID, allowNull: false },
  applierId: { type: DataTypes.UUID, allowNull: false },
  jobTypeTagId: { type: DataTypes.UUID, allowNull: false },
}, { tableName: 'job_applications' });

// ─── Application Note ───
const ApplicationNote = sequelize.define('ApplicationNote', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  content: { type: DataTypes.TEXT, allowNull: false },
  applicationId: { type: DataTypes.UUID, allowNull: false },
  createdById: { type: DataTypes.UUID, allowNull: false },
}, { tableName: 'application_notes', updatedAt: false });

// ─── Activity Log ───
const ActivityLog = sequelize.define('ActivityLog', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  action: { type: DataTypes.STRING(100), allowNull: false },
  details: { type: DataTypes.TEXT, allowNull: true },
  entityType: { type: DataTypes.STRING(100), allowNull: true },
  entityId: { type: DataTypes.UUID, allowNull: true },
  userId: { type: DataTypes.UUID, allowNull: false },
}, { tableName: 'activity_logs', updatedAt: false });

// ─── Conversation ───
const Conversation = sequelize.define('Conversation', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  name: { type: DataTypes.STRING(200), allowNull: true },
  isGroup: { type: DataTypes.BOOLEAN, defaultValue: false },
  createdById: { type: DataTypes.UUID, allowNull: true },
}, { tableName: 'conversations' });

// ─── Message ───
const Message = sequelize.define('Message', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  content: { type: DataTypes.TEXT, allowNull: false },
  isRead: { type: DataTypes.BOOLEAN, defaultValue: false },
  conversationId: { type: DataTypes.UUID, allowNull: false },
  senderId: { type: DataTypes.UUID, allowNull: false },
}, { tableName: 'messages', updatedAt: false });

// ─── Conversation Members (join table) ───
const ConversationMember = sequelize.define('ConversationMember', {
  conversationId: { type: DataTypes.UUID, allowNull: false },
  userId: { type: DataTypes.UUID, allowNull: false },
}, { tableName: 'conversation_members', timestamps: false });

// ─── Feature Request ───
const FeatureRequest = sequelize.define('FeatureRequest', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  title: { type: DataTypes.STRING(200), allowNull: false },
  description: { type: DataTypes.TEXT, allowNull: false },
  status: { type: DataTypes.ENUM('open', 'in_review', 'planned', 'done', 'declined'), defaultValue: 'open' },
  submittedById: { type: DataTypes.UUID, allowNull: false },
}, { tableName: 'feature_requests' });

const FeatureRequestComment = sequelize.define('FeatureRequestComment', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  content: { type: DataTypes.TEXT, allowNull: false },
  featureRequestId: { type: DataTypes.UUID, allowNull: false },
  userId: { type: DataTypes.UUID, allowNull: false },
}, { tableName: 'feature_request_comments', updatedAt: false });

// ─── Support Ticket ───
const SupportTicket = sequelize.define('SupportTicket', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  title: { type: DataTypes.STRING(200), allowNull: false },
  description: { type: DataTypes.TEXT, allowNull: false },
  priority: { type: DataTypes.ENUM('low', 'medium', 'high'), defaultValue: 'medium' },
  status: { type: DataTypes.ENUM('open', 'in_progress', 'resolved', 'closed'), defaultValue: 'open' },
  submittedById: { type: DataTypes.UUID, allowNull: false },
  assignedToId: { type: DataTypes.UUID, allowNull: true },
}, { tableName: 'support_tickets' });

const TicketComment = sequelize.define('TicketComment', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  content: { type: DataTypes.TEXT, allowNull: false },
  ticketId: { type: DataTypes.UUID, allowNull: false },
  userId: { type: DataTypes.UUID, allowNull: false },
}, { tableName: 'ticket_comments', updatedAt: false });

// ─── Candidate Tags (join table) ───
const CandidateTag = sequelize.define('CandidateTag', {
  candidateId: { type: DataTypes.UUID, allowNull: false },
  tagId: { type: DataTypes.UUID, allowNull: false },
}, { tableName: 'candidate_tags', timestamps: false });

// ═══ ASSOCIATIONS ═══

// Profile -> User
CandidateProfile.belongsTo(User, { as: 'createdBy', foreignKey: 'createdById' });
CandidateProfile.belongsTo(User, { as: 'approvedBy', foreignKey: 'approvedById' });

// Profile <-> Tags (many-to-many)
CandidateProfile.belongsToMany(Tag, { through: CandidateTag, foreignKey: 'candidateId', as: 'tags' });
Tag.belongsToMany(CandidateProfile, { through: CandidateTag, foreignKey: 'tagId', as: 'profiles' });

// Profile -> Skills
CandidateProfile.hasMany(SkillSubsection, { as: 'skillSubsections', foreignKey: 'candidateId', onDelete: 'CASCADE' });
SkillSubsection.belongsTo(CandidateProfile, { foreignKey: 'candidateId' });
SkillSubsection.hasMany(SkillItem, { as: 'items', foreignKey: 'subsectionId', onDelete: 'CASCADE' });
SkillItem.belongsTo(SkillSubsection, { foreignKey: 'subsectionId' });

// Profile -> Work Experience
CandidateProfile.hasMany(WorkExperience, { as: 'workExperiences', foreignKey: 'candidateId', onDelete: 'CASCADE' });
WorkExperience.belongsTo(CandidateProfile, { foreignKey: 'candidateId' });

// Job Application
JobApplication.belongsTo(CandidateProfile, { as: 'candidate', foreignKey: 'candidateId' });
JobApplication.belongsTo(User, { as: 'applier', foreignKey: 'applierId' });
JobApplication.belongsTo(Tag, { as: 'jobTypeTag', foreignKey: 'jobTypeTagId' });
JobApplication.hasMany(ApplicationNote, { as: 'notes', foreignKey: 'applicationId', onDelete: 'CASCADE' });
ApplicationNote.belongsTo(JobApplication, { foreignKey: 'applicationId' });
ApplicationNote.belongsTo(User, { as: 'createdBy', foreignKey: 'createdById' });

// Activity Log
ActivityLog.belongsTo(User, { as: 'user', foreignKey: 'userId' });

// Chat
Conversation.belongsToMany(User, { through: ConversationMember, foreignKey: 'conversationId', as: 'members' });
User.belongsToMany(Conversation, { through: ConversationMember, foreignKey: 'userId', as: 'conversations' });
Conversation.hasMany(Message, { as: 'messages', foreignKey: 'conversationId', onDelete: 'CASCADE' });
Message.belongsTo(Conversation, { foreignKey: 'conversationId' });
Message.belongsTo(User, { as: 'sender', foreignKey: 'senderId' });

// Feature Requests
FeatureRequest.belongsTo(User, { as: 'submittedBy', foreignKey: 'submittedById' });
FeatureRequest.hasMany(FeatureRequestComment, { as: 'comments', foreignKey: 'featureRequestId', onDelete: 'CASCADE' });
FeatureRequestComment.belongsTo(FeatureRequest, { foreignKey: 'featureRequestId' });
FeatureRequestComment.belongsTo(User, { as: 'user', foreignKey: 'userId' });

// Support Tickets
SupportTicket.belongsTo(User, { as: 'submittedBy', foreignKey: 'submittedById' });
SupportTicket.belongsTo(User, { as: 'assignedTo', foreignKey: 'assignedToId' });
SupportTicket.hasMany(TicketComment, { as: 'comments', foreignKey: 'ticketId', onDelete: 'CASCADE' });
TicketComment.belongsTo(SupportTicket, { foreignKey: 'ticketId' });
TicketComment.belongsTo(User, { as: 'user', foreignKey: 'userId' });

module.exports = {
  User, Tag, CandidateProfile, SkillSubsection, SkillItem, WorkExperience,
  JobApplication, ApplicationNote, ActivityLog,
  Conversation, Message, ConversationMember,
  FeatureRequest, FeatureRequestComment,
  SupportTicket, TicketComment,
  CandidateTag,
};
