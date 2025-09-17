import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp, jsonb, boolean, uuid, real, index } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table for Replit Auth
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// Users table - keeping existing structure and adding auth fields
export const users = pgTable("users", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  role: text("role").notNull().default("teacher"), // teacher, student, parent
  name: text("name").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  // Additional fields for Replit Auth (optional for backward compatibility)
  firstName: text("first_name"),
  lastName: text("last_name"), 
  profileImageUrl: text("profile_image_url"),
  // Parent contact information for students
  parentEmail: text("parent_email"),
  parentPhone: text("parent_phone"),
  updatedAt: timestamp("updated_at").defaultNow(),
  // System email configuration
  systemEmail: text("system_email"), // Email address to send from
});

// System settings table for email configuration
export const systemSettings = pgTable("system_settings", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  key: text("key").notNull().unique(),
  value: text("value").notNull(),
  description: text("description"),
  createdBy: uuid("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const subjects = pgTable("subjects", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  createdBy: uuid("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

export const chapters = pgTable("chapters", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  subjectId: uuid("subject_id").references(() => subjects.id).notNull(),
  orderIndex: integer("order_index").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

export const learningObjectives = pgTable("learning_objectives", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description"),
  chapterId: uuid("chapter_id").references(() => chapters.id).notNull(),
  bloomLevel: text("bloom_level").notNull(), // recall, understanding, apply
  // Learning gap templates
  gapDescription: text("gap_description"), // Description when student struggles with this objective
  gapRecommendations: text("gap_recommendations").array(), // Array of recommendations
  masteryThreshold: integer("mastery_threshold").default(60), // Percentage threshold for mastery
  createdAt: timestamp("created_at").defaultNow(),
});

export const questions = pgTable("questions", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  questionStem: text("question_stem").notNull(), // Rich text content with formatting
  type: text("type").notNull(), // multiple_choice, short_answer, essay, true_false
  options: jsonb("options"), // for multiple choice questions
  correctAnswer: text("correct_answer"),
  explanation: text("explanation"),
  difficulty: text("difficulty").notNull(), // easy, medium, hard
  points: integer("points").default(1),
  timeLimit: integer("time_limit"), // in seconds
  imageUrl: text("image_url"), // Path to uploaded image
  subjectId: uuid("subject_id").references(() => subjects.id), // Made optional for bulk imports
  chapterId: uuid("chapter_id").references(() => chapters.id),
  learningObjectiveId: uuid("learning_objective_id").references(() => learningObjectives.id),
  bloomLevel: text("bloom_level").notNull(),
  concepts: text("concepts").array(),
  questionSource: text("question_source"), // other_schools_papers, TYS - optional to allow existing questions
  createdBy: uuid("created_by").references(() => users.id).notNull(),
  usageCount: integer("usage_count").default(0),
  averageScore: real("average_score").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const quizzes = pgTable("quizzes", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  description: text("description"),
  subjectId: uuid("subject_id").references(() => subjects.id).notNull(),
  chapterId: uuid("chapter_id").references(() => chapters.id),
  classId: uuid("class_id").references(() => classes.id), // Quiz assigned to class
  timeLimit: integer("time_limit"), // in minutes
  totalPoints: integer("total_points").default(0),
  passingScore: real("passing_score").default(60),
  isActive: boolean("is_active").default(true),
  isArchived: boolean("is_archived").default(false),
  instructions: text("instructions"),
  easyPercentage: integer("easy_percentage").default(30),
  mediumPercentage: integer("medium_percentage").default(50),
  hardPercentage: integer("hard_percentage").default(20),
  isRemedial: boolean("is_remedial").default(false), // Track if this is a remedial quiz
  originalQuizId: uuid("original_quiz_id"), // Reference to original quiz that generated this remedial quiz
  targetStudentId: uuid("target_student_id").references(() => users.id), // Specific student this remedial quiz was generated for
  createdBy: uuid("created_by").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const quizQuestions = pgTable("quiz_questions", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  quizId: uuid("quiz_id").references(() => quizzes.id).notNull(),
  questionId: uuid("question_id").references(() => questions.id).notNull(),
  orderIndex: integer("order_index").notNull(),
  points: integer("points").default(1),
});

export const studentQuizAttempts = pgTable("student_quiz_attempts", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  studentId: uuid("student_id").references(() => users.id).notNull(),
  quizId: uuid("quiz_id").references(() => quizzes.id).notNull(),
  startedAt: timestamp("started_at").defaultNow(),
  completedAt: timestamp("completed_at"),
  totalScore: real("total_score").default(0),
  totalPoints: integer("total_points").default(0),
  percentage: real("percentage").default(0),
  timeSpent: integer("time_spent"), // in seconds
  status: text("status").default("in_progress"), // in_progress, completed, abandoned
});

export const studentAnswers = pgTable("student_answers", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  attemptId: uuid("attempt_id").references(() => studentQuizAttempts.id).notNull(),
  questionId: uuid("question_id").references(() => questions.id).notNull(),
  answer: text("answer"),
  isCorrect: boolean("is_correct").default(false),
  pointsEarned: real("points_earned").default(0),
  timeSpent: integer("time_spent"), // in seconds
  submittedAt: timestamp("submitted_at").defaultNow(),
});

export const studentProgress = pgTable("student_progress", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  studentId: uuid("student_id").references(() => users.id).notNull(),
  subjectId: uuid("subject_id").references(() => subjects.id).notNull(),
  chapterId: uuid("chapter_id").references(() => chapters.id),
  learningObjectiveId: uuid("learning_objective_id").references(() => learningObjectives.id),
  masteryLevel: real("mastery_level").default(0), // 0-100
  attemptsCount: integer("attempts_count").default(0),
  lastAttemptAt: timestamp("last_attempt_at"),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const classes = pgTable("classes", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description"),
  teacherId: uuid("teacher_id").references(() => users.id).notNull(),
  subjectId: uuid("subject_id").references(() => subjects.id).notNull(),
  academicYear: text("academic_year").notNull(), // e.g., "2024-25"
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export const classEnrollments = pgTable("class_enrollments", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  classId: uuid("class_id").references(() => classes.id).notNull(),
  studentId: uuid("student_id").references(() => users.id).notNull(),
  enrolledAt: timestamp("enrolled_at").defaultNow(),
  isActive: boolean("is_active").default(true),
});

// Individual student quiz assignments (for remedial quizzes)
export const studentQuizAssignments = pgTable("student_quiz_assignments", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  quizId: uuid("quiz_id").references(() => quizzes.id).notNull(),
  studentId: uuid("student_id").references(() => users.id).notNull(),
  assignedAt: timestamp("assigned_at").defaultNow(),
  isActive: boolean("is_active").default(true),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  createdSubjects: many(subjects),
  createdQuestions: many(questions),
  createdQuizzes: many(quizzes),
  quizAttempts: many(studentQuizAttempts),
  progress: many(studentProgress),
  teachingClasses: many(classes),
  classEnrollments: many(classEnrollments),
  quizAssignments: many(studentQuizAssignments),
}));

export const subjectsRelations = relations(subjects, ({ one, many }) => ({
  createdBy: one(users, {
    fields: [subjects.createdBy],
    references: [users.id],
  }),
  chapters: many(chapters),
  questions: many(questions),
  quizzes: many(quizzes),
  progress: many(studentProgress),
  classes: many(classes),
}));

export const chaptersRelations = relations(chapters, ({ one, many }) => ({
  subject: one(subjects, {
    fields: [chapters.subjectId],
    references: [subjects.id],
  }),
  learningObjectives: many(learningObjectives),
  questions: many(questions),
  quizzes: many(quizzes),
  progress: many(studentProgress),
}));

export const learningObjectivesRelations = relations(learningObjectives, ({ one, many }) => ({
  chapter: one(chapters, {
    fields: [learningObjectives.chapterId],
    references: [chapters.id],
  }),
  questions: many(questions),
  progress: many(studentProgress),
}));

export const questionsRelations = relations(questions, ({ one, many }) => ({
  subject: one(subjects, {
    fields: [questions.subjectId],
    references: [subjects.id],
  }),
  chapter: one(chapters, {
    fields: [questions.chapterId],
    references: [chapters.id],
  }),
  learningObjective: one(learningObjectives, {
    fields: [questions.learningObjectiveId],
    references: [learningObjectives.id],
  }),
  createdBy: one(users, {
    fields: [questions.createdBy],
    references: [users.id],
  }),
  quizQuestions: many(quizQuestions),
  studentAnswers: many(studentAnswers),
}));

export const quizzesRelations = relations(quizzes, ({ one, many }) => ({
  subject: one(subjects, {
    fields: [quizzes.subjectId],
    references: [subjects.id],
  }),
  chapter: one(chapters, {
    fields: [quizzes.chapterId],
    references: [chapters.id],
  }),
  class: one(classes, {
    fields: [quizzes.classId],
    references: [classes.id],
  }),
  createdBy: one(users, {
    fields: [quizzes.createdBy],
    references: [users.id],
  }),
  quizQuestions: many(quizQuestions),
  attempts: many(studentQuizAttempts),
  studentAssignments: many(studentQuizAssignments),
}));

export const quizQuestionsRelations = relations(quizQuestions, ({ one }) => ({
  quiz: one(quizzes, {
    fields: [quizQuestions.quizId],
    references: [quizzes.id],
  }),
  question: one(questions, {
    fields: [quizQuestions.questionId],
    references: [questions.id],
  }),
}));

export const studentQuizAttemptsRelations = relations(studentQuizAttempts, ({ one, many }) => ({
  student: one(users, {
    fields: [studentQuizAttempts.studentId],
    references: [users.id],
  }),
  quiz: one(quizzes, {
    fields: [studentQuizAttempts.quizId],
    references: [quizzes.id],
  }),
  answers: many(studentAnswers),
}));

export const studentAnswersRelations = relations(studentAnswers, ({ one }) => ({
  attempt: one(studentQuizAttempts, {
    fields: [studentAnswers.attemptId],
    references: [studentQuizAttempts.id],
  }),
  question: one(questions, {
    fields: [studentAnswers.questionId],
    references: [questions.id],
  }),
}));

export const classesRelations = relations(classes, ({ one, many }) => ({
  teacher: one(users, {
    fields: [classes.teacherId],
    references: [users.id],
  }),
  subject: one(subjects, {
    fields: [classes.subjectId],
    references: [subjects.id],
  }),
  enrollments: many(classEnrollments),
  quizzes: many(quizzes),
}));

export const classEnrollmentsRelations = relations(classEnrollments, ({ one }) => ({
  class: one(classes, {
    fields: [classEnrollments.classId],
    references: [classes.id],
  }),
  student: one(users, {
    fields: [classEnrollments.studentId],
    references: [users.id],
  }),
}));

export const studentQuizAssignmentsRelations = relations(studentQuizAssignments, ({ one }) => ({
  quiz: one(quizzes, {
    fields: [studentQuizAssignments.quizId],
    references: [quizzes.id],
  }),
  student: one(users, {
    fields: [studentQuizAssignments.studentId],
    references: [users.id],
  }),
}));

export const studentProgressRelations = relations(studentProgress, ({ one }) => ({
  student: one(users, {
    fields: [studentProgress.studentId],
    references: [users.id],
  }),
  subject: one(subjects, {
    fields: [studentProgress.subjectId],
    references: [subjects.id],
  }),
  chapter: one(chapters, {
    fields: [studentProgress.chapterId],
    references: [chapters.id],
  }),
  learningObjective: one(learningObjectives, {
    fields: [studentProgress.learningObjectiveId],
    references: [learningObjectives.id],
  }),
}));

// Insert schemas for authentication
export const insertUserSchema = createInsertSchema(users).omit({
  createdAt: true,
  updatedAt: true,
});

export const upsertUserSchema = createInsertSchema(users).omit({
  createdAt: true,
  updatedAt: true,
});

export const insertSubjectSchema = createInsertSchema(subjects).omit({
  id: true,
  createdAt: true,
});

export const insertChapterSchema = createInsertSchema(chapters).omit({
  id: true,
  createdAt: true,
});

export const insertLearningObjectiveSchema = createInsertSchema(learningObjectives).omit({
  id: true,
  createdAt: true,
});

export const insertQuestionSchema = createInsertSchema(questions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  usageCount: true,
  averageScore: true,
}).extend({
  // Legacy support - map old fields to new schema
  title: z.string().optional(),
  content: z.string().optional(),
  // Constrain questionSource to valid values
  questionSource: z.enum(['other_schools_papers', 'TYS']).nullable().optional(),
}).transform((data) => {
  // Transform legacy fields to new schema
  if (data.title || data.content) {
    data.questionStem = data.content || data.title || data.questionStem;
  }
  // Remove legacy fields
  delete data.title;
  delete data.content;
  return data;
});

// More flexible schema for updates - allows partial data and null subjectId
export const updateQuestionSchema = createInsertSchema(questions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  usageCount: true,
  averageScore: true,
}).extend({
  // Legacy support - map old fields to new schema
  title: z.string().optional(),
  content: z.string().optional(),
  // Allow subjectId to be null for bulk imported questions
  subjectId: z.string().nullable().optional(),
  // Constrain questionSource to valid values
  questionSource: z.enum(['other_schools_papers', 'TYS']).nullable().optional(),
}).partial().transform((data) => {
  // Transform legacy fields to new schema
  if (data.title || data.content) {
    data.questionStem = data.content || data.title || data.questionStem;
  }
  // Remove legacy fields
  delete data.title;
  delete data.content;
  return data;
});

export const insertQuizSchema = createInsertSchema(quizzes).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertQuizQuestionSchema = createInsertSchema(quizQuestions).omit({
  id: true,
});

export const insertStudentQuizAttemptSchema = createInsertSchema(studentQuizAttempts).omit({
  id: true,
  startedAt: true,
});

export const insertStudentAnswerSchema = createInsertSchema(studentAnswers).omit({
  id: true,
  submittedAt: true,
});

export const insertStudentProgressSchema = createInsertSchema(studentProgress).omit({
  id: true,
  updatedAt: true,
});

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type UpsertUser = z.infer<typeof upsertUserSchema>;

export type Subject = typeof subjects.$inferSelect;
export type InsertSubject = z.infer<typeof insertSubjectSchema>;

export type Chapter = typeof chapters.$inferSelect;
export type InsertChapter = z.infer<typeof insertChapterSchema>;

export type LearningObjective = typeof learningObjectives.$inferSelect;
export type InsertLearningObjective = z.infer<typeof insertLearningObjectiveSchema>;

export type Question = typeof questions.$inferSelect;
export type InsertQuestion = z.infer<typeof insertQuestionSchema>;

export type Quiz = typeof quizzes.$inferSelect;
export type InsertQuiz = z.infer<typeof insertQuizSchema>;

export type QuizQuestion = typeof quizQuestions.$inferSelect;
export type InsertQuizQuestion = z.infer<typeof insertQuizQuestionSchema>;

export type StudentQuizAttempt = typeof studentQuizAttempts.$inferSelect;
export type InsertStudentQuizAttempt = z.infer<typeof insertStudentQuizAttemptSchema>;

export type StudentAnswer = typeof studentAnswers.$inferSelect;
export type InsertStudentAnswer = z.infer<typeof insertStudentAnswerSchema>;

export type StudentProgress = typeof studentProgress.$inferSelect;
export type InsertStudentProgress = z.infer<typeof insertStudentProgressSchema>;

export const insertClassSchema = createInsertSchema(classes).omit({
  id: true,
  createdAt: true,
});

export const insertClassEnrollmentSchema = createInsertSchema(classEnrollments).omit({
  id: true,
  enrolledAt: true,
});

export const insertStudentQuizAssignmentSchema = createInsertSchema(studentQuizAssignments).omit({
  id: true,
  assignedAt: true,
});

export type Class = typeof classes.$inferSelect;
export type InsertClass = z.infer<typeof insertClassSchema>;

export type ClassEnrollment = typeof classEnrollments.$inferSelect;
export type InsertClassEnrollment = z.infer<typeof insertClassEnrollmentSchema>;

export type StudentQuizAssignment = typeof studentQuizAssignments.$inferSelect;
export type InsertStudentQuizAssignment = z.infer<typeof insertStudentQuizAssignmentSchema>;

// System settings types
export const insertSystemSettingSchema = createInsertSchema(systemSettings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertSystemSetting = z.infer<typeof insertSystemSettingSchema>;
export type SystemSetting = typeof systemSettings.$inferSelect;
