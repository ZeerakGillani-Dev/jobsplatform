import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn,
  ManyToOne, JoinColumn, OneToMany
} from 'typeorm';
import { User } from './User';
import { CandidateProfile } from './CandidateProfile';
import { Tag } from './Tag';

export enum ApplicationStatus {
  APPLIED = 'applied',
  INITIAL_INTERVIEW = 'initial_interview',
  ROUND_1 = 'round_1',
  ROUND_2 = 'round_2',
  TECHNICAL_ROUND = 'technical_round',
  FINAL_ROUND = 'final_round',
  LANDED = 'landed',
  FAILED = 'failed'
}

export enum EmploymentType {
  FULL_TIME = 'full_time',
  PART_TIME = 'part_time',
  CONTRACT = 'contract'
}

export enum WorkSetup {
  ONSITE = 'onsite',
  HYBRID = 'hybrid',
  REMOTE = 'remote'
}

@Entity('job_applications')
export class JobApplication {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'text' })
  jobUrl: string;

  @Column({ type: 'varchar', length: 200 })
  companyName: string;

  @Column({ type: 'varchar', length: 200 })
  roleName: string;

  @Column({ type: 'enum', enum: EmploymentType })
  employmentType: EmploymentType;

  @Column({ type: 'enum', enum: WorkSetup })
  workSetup: WorkSetup;

  @Column({ type: 'enum', enum: ApplicationStatus, default: ApplicationStatus.APPLIED })
  status: ApplicationStatus;

  @Column({ type: 'datetime', nullable: true })
  timerStart: Date;

  @Column({ type: 'datetime', nullable: true })
  timerEnd: Date;

  @Column({ type: 'int', nullable: true })
  durationSeconds: number;

  @Column({ type: 'datetime', nullable: true })
  lastStatusChange: Date;

  @Column({ type: 'varchar', length: 36 })
  candidateId: string;

  @ManyToOne(() => CandidateProfile)
  @JoinColumn({ name: 'candidateId' })
  candidate: CandidateProfile;

  @Column({ type: 'varchar', length: 36 })
  applierId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'applierId' })
  applier: User;

  @Column({ type: 'varchar', length: 36 })
  jobTypeTagId: string;

  @ManyToOne(() => Tag)
  @JoinColumn({ name: 'jobTypeTagId' })
  jobTypeTag: Tag;

  @OneToMany(() => ApplicationNote, note => note.application, { cascade: true })
  notes: ApplicationNote[];

  @CreateDateColumn({ type: 'datetime' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'datetime' })
  updatedAt: Date;
}

@Entity('application_notes')
export class ApplicationNote {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'text' })
  content: string;

  @Column({ type: 'varchar', length: 36 })
  applicationId: string;

  @ManyToOne(() => JobApplication, app => app.notes, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'applicationId' })
  application: JobApplication;

  @Column({ type: 'varchar', length: 36 })
  createdById: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'createdById' })
  createdBy: User;

  @CreateDateColumn({ type: 'datetime' })
  createdAt: Date;
}
