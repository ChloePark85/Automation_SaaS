import { pgTable, serial, text, timestamp, jsonb, boolean, integer } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  email: text('email').unique().notNull(),
  name: text('name'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const projects = pgTable('projects', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id),
  title: text('title').notNull(),
  description: text('description'),
  status: text('status').default('pending'), // pending, processing, completed, failed
  inputData: jsonb('input_data'), // 사용자 입력 데이터
  outputData: jsonb('output_data'), // 생성된 콘텐츠 데이터
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const agents = pgTable('agents', {
  id: serial('id').primaryKey(),
  projectId: integer('project_id').references(() => projects.id),
  agentType: text('agent_type').notNull(), // script, tts, bgmix, thumbnail, etc.
  status: text('status').default('pending'), // pending, running, completed, failed, waiting_approval
  inputData: jsonb('input_data'),
  outputData: jsonb('output_data'),
  humanApprovalRequired: boolean('human_approval_required').default(false),
  humanApprovalGiven: boolean('human_approval_given').default(false),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const workflowSteps = pgTable('workflow_steps', {
  id: serial('id').primaryKey(),
  projectId: integer('project_id').references(() => projects.id),
  stepName: text('step_name').notNull(),
  stepOrder: integer('step_order').notNull(),
  status: text('status').default('pending'),
  data: jsonb('data'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});