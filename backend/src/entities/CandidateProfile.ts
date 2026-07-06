import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn,
  ManyToMany, JoinTable, OneToMany, ManyToOne, JoinColumn
} from 'typeorm';
import { Tag } from './Tag';
import { User } from './User';

export enum ApprovalStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected'
}

@Entity('candidate_profiles')
export class CandidateProfile {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 100 })
  firstName: string;

  @Column({ type: 'varchar', length: 100 })
  lastName: string;

  @Column({ type: 'varchar', nullable: true, length: 255 })
  email: string;

  @Column({ type: 'varchar', nullable: true, length: 30 })
  phone: string;

  @Column({ type: 'text', nullable: true })
  address: string;

  @Column({ type: 'varchar', nullable: true, length: 20 })
  postCode: string;

  @Column({ type: 'date', nullable: true })
  dob: Date;

  @Column({ type: 'varchar', nullable: true, length: 500 })
  linkedin: string;

  @Column({ type: 'varchar', nullable: true, length: 500 })
  github: string;

  @Column({ type: 'text', nullable: true })
  about: string;

  @Column({ type: 'varchar', nullable: true, length: 500 })
  cvPath: string;

  @Column({ type: 'int', default: 0 })
  completenessPercentage: number;

  @Column({ type: 'enum', enum: ApprovalStatus, default: ApprovalStatus.PENDING })
  approvalStatus: ApprovalStatus;

  @Column({ type: 'text', nullable: true })
  rejectionReason: string;

  @Column({ type: 'varchar', length: 36 })
  createdById: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'createdById' })
  createdBy: User;

  @Column({ type: 'varchar', nullable: true, length: 36 })
  approvedById: string;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'approvedById' })
  approvedBy: User;

  @ManyToMany(() => Tag, { eager: true })
  @JoinTable({
    name: 'candidate_tags',
    joinColumn: { name: 'candidateId', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'tagId', referencedColumnName: 'id' }
  })
  tags: Tag[];

  @OneToMany(() => SkillSubsection, sub => sub.candidate, { cascade: true })
  skillSubsections: SkillSubsection[];

  @OneToMany(() => WorkExperience, we => we.candidate, { cascade: true })
  workExperiences: WorkExperience[];

  @CreateDateColumn({ type: 'datetime' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'datetime' })
  updatedAt: Date;
}

@Entity('skill_subsections')
export class SkillSubsection {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 100 })
  name: string;

  @Column({ type: 'int', default: 0 })
  sortOrder: number;

  @Column({ type: 'varchar', length: 36 })
  candidateId: string;

  @ManyToOne(() => CandidateProfile, cp => cp.skillSubsections, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'candidateId' })
  candidate: CandidateProfile;

  @OneToMany(() => SkillItem, item => item.subsection, { cascade: true, eager: true })
  items: SkillItem[];
}

@Entity('skill_items')
export class SkillItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 100 })
  name: string;

  @Column({ type: 'int', default: 0 })
  sortOrder: number;

  @Column({ type: 'varchar', length: 36 })
  subsectionId: string;

  @ManyToOne(() => SkillSubsection, sub => sub.items, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'subsectionId' })
  subsection: SkillSubsection;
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

@Entity('work_experiences')
export class WorkExperience {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 200 })
  company: string;

  @Column({ type: 'varchar', length: 200 })
  role: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'enum', enum: EmploymentType })
  employmentType: EmploymentType;

  @Column({ type: 'enum', enum: WorkSetup })
  workSetup: WorkSetup;

  @Column({ type: 'date' })
  startDate: Date;

  @Column({ type: 'date', nullable: true })
  endDate: Date;

  @Column({ type: 'boolean', default: false })
  isCurrent: boolean;

  @Column({ type: 'varchar', length: 36 })
  candidateId: string;

  @ManyToOne(() => CandidateProfile, cp => cp.workExperiences, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'candidateId' })
  candidate: CandidateProfile;
}
