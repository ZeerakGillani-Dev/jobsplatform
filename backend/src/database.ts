import 'reflect-metadata';
import dotenv from 'dotenv';
dotenv.config();
import { DataSource } from 'typeorm';
import { User } from './entities/User';
import { Tag } from './entities/Tag';
import { CandidateProfile, SkillSubsection, SkillItem, WorkExperience } from './entities/CandidateProfile';
import { JobApplication, ApplicationNote } from './entities/JobApplication';
import { ActivityLog } from './entities/ActivityLog';
import { Conversation, Message } from './entities/Chat';
import { FeatureRequest, FeatureRequestComment, SupportTicket, TicketComment } from './entities/Ticket';

export const AppDataSource = new DataSource({
  type: 'mysql',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '3306'),
  username: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'tsh_platform',
  synchronize: true,
  logging: process.env.NODE_ENV === 'development',
  entities: [
    User,
    Tag,
    CandidateProfile, SkillSubsection, SkillItem, WorkExperience,
    JobApplication, ApplicationNote,
    ActivityLog,
    Conversation, Message,
    FeatureRequest, FeatureRequestComment,
    SupportTicket, TicketComment,
  ],
});
