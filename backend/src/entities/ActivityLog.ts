import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from './User';

export enum ActivityAction {
  USER_LOGIN = 'user_login',
  USER_CREATED = 'user_created',
  PROFILE_CREATED = 'profile_created',
  PROFILE_UPDATED = 'profile_updated',
  PROFILE_APPROVED = 'profile_approved',
  PROFILE_REJECTED = 'profile_rejected',
  APPLICATION_STARTED = 'application_started',
  APPLICATION_COMPLETED = 'application_completed',
  APPLICATION_STATUS_CHANGED = 'application_status_changed',
  APPLICATION_NOTE_ADDED = 'application_note_added',
  TAG_CREATED = 'tag_created',
  TAG_DELETED = 'tag_deleted',
  TICKET_CREATED = 'ticket_created',
  TICKET_STATUS_CHANGED = 'ticket_status_changed',
  FEATURE_REQUEST_CREATED = 'feature_request_created',
  FEATURE_REQUEST_STATUS_CHANGED = 'feature_request_status_changed',
}

@Entity('activity_logs')
export class ActivityLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'enum', enum: ActivityAction })
  action: ActivityAction;

  @Column({ type: 'text', nullable: true })
  details: string;

  @Column({ type: 'varchar', nullable: true, length: 100 })
  entityType: string;

  @Column({ type: 'varchar', nullable: true, length: 36 })
  entityId: string;

  @Column({ type: 'varchar', length: 36 })
  userId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'userId' })
  user: User;

  @CreateDateColumn({ type: 'datetime' })
  createdAt: Date;
}
