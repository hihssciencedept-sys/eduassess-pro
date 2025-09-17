import { 
  users, subjects, chapters, learningObjectives, questions, quizzes, quizQuestions,
  studentQuizAttempts, studentAnswers, studentProgress, classes, classEnrollments, studentQuizAssignments, systemSettings,
  type User, type InsertUser, type UpsertUser, type Subject, type InsertSubject, type Chapter, type InsertChapter,
  type LearningObjective, type InsertLearningObjective, type Question, type InsertQuestion,
  type Quiz, type InsertQuiz, type QuizQuestion, type InsertQuizQuestion,
  type StudentQuizAttempt, type InsertStudentQuizAttempt, type StudentAnswer, type InsertStudentAnswer,
  type StudentProgress, type InsertStudentProgress, type Class, type InsertClass, 
  type ClassEnrollment, type InsertClassEnrollment, type StudentQuizAssignment, type InsertStudentQuizAssignment,
  type SystemSetting, type InsertSystemSetting
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, asc, like, inArray, sql, getTableColumns } from "drizzle-orm";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, user: Partial<User>): Promise<User>;
  upsertUser(user: UpsertUser): Promise<User>;

  // Subject operations
  getSubjects(): Promise<Subject[]>;
  getSubject(id: string): Promise<Subject | undefined>;
  createSubject(subject: InsertSubject): Promise<Subject>;
  updateSubject(id: string, subject: Partial<Subject>): Promise<Subject>;
  deleteSubject(id: string): Promise<void>;

  // Chapter operations
  getAllChapters(): Promise<Chapter[]>;
  getChaptersBySubject(subjectId: string): Promise<Chapter[]>;
  getChapterQuestionCounts(): Promise<Array<{ id: string; name: string; subjectName: string; questionCount: number }>>;
  getChapter(id: string): Promise<Chapter | undefined>;
  createChapter(chapter: InsertChapter): Promise<Chapter>;
  updateChapter(id: string, chapter: Partial<Chapter>): Promise<Chapter>;
  deleteChapter(id: string): Promise<void>;

  // Learning objective operations
  getAllLearningObjectives(): Promise<LearningObjective[]>;
  getLearningObjectivesByChapter(chapterId: string): Promise<LearningObjective[]>;
  getLearningObjective(id: string): Promise<LearningObjective | undefined>;
  createLearningObjective(objective: InsertLearningObjective): Promise<LearningObjective>;
  updateLearningObjective(id: string, objective: Partial<LearningObjective>): Promise<LearningObjective>;
  deleteLearningObjective(id: string): Promise<void>;

  // Question operations
  getQuestions(filters?: {
    subjectId?: string;
    chapterId?: string;
    learningObjectiveId?: string;
    difficulty?: string;
    bloomLevel?: string;
    search?: string;
    showIncomplete?: boolean;
    limit?: number;
    offset?: number;
  }): Promise<{ questions: Question[]; totalCount: number }>;
  getQuestion(id: string): Promise<Question | undefined>;
  createQuestion(question: InsertQuestion): Promise<Question>;
  updateQuestion(id: string, question: Partial<Question>): Promise<Question>;
  deleteQuestion(id: string): Promise<void>;
  updateQuestionStats(id: string, usageIncrement: number, newScore?: number): Promise<void>;
  recalculateQuestionScores(questionId: string): Promise<{ attemptsUpdated: number; scoresChanged: number }>;

  // Quiz operations
  getQuizzes(createdBy?: string): Promise<(Quiz & { class?: { id: string; name: string; subject: { name: string } }; submissionCount: number; totalStudents: number })[]>;
  getArchivedQuizzes(createdBy?: string): Promise<(Quiz & { class?: { id: string; name: string; subject: { name: string } }; submissionCount: number; totalStudents: number })[]>;
  getQuiz(id: string): Promise<Quiz | undefined>;
  getQuizWithQuestions(id: string): Promise<Quiz & { questions: (QuizQuestion & { question: Question })[] } | undefined>;
  createQuiz(quiz: InsertQuiz): Promise<Quiz>;
  updateQuiz(id: string, quiz: Partial<Quiz>): Promise<Quiz>;
  deleteQuiz(id: string): Promise<void>;
  archiveQuiz(id: string): Promise<Quiz>;
  unarchiveQuiz(id: string): Promise<Quiz>;
  assignQuizToClass(quizId: string, classId: string): Promise<Quiz>;

  // Quiz question operations
  addQuestionsToQuiz(quizId: string, questionIds: string[]): Promise<void>;
  removeQuestionFromQuiz(quizId: string, questionId: string): Promise<void>;
  getQuizQuestions(quizId: string): Promise<(QuizQuestion & { question: Question })[]>;

  // Student quiz attempt operations
  cleanupDuplicateAttempts(quizId: string): Promise<void>;
  getQuizAttempts(quizId: string): Promise<(StudentQuizAttempt & { student: { name: string; email: string } })[]>;
  getQuizAttemptsWithAllStudents(quizId: string): Promise<Array<{ student: { id: string; name: string; email: string }; attempt?: StudentQuizAttempt }>>;
  getStudentAttempts(studentId: string, quizId?: string): Promise<StudentQuizAttempt[]>;
  getAttempt(id: string): Promise<StudentQuizAttempt | undefined>;
  createAttempt(attempt: InsertStudentQuizAttempt): Promise<StudentQuizAttempt>;
  updateAttempt(id: string, attempt: Partial<StudentQuizAttempt>): Promise<StudentQuizAttempt>;
  getAttemptWithAnswers(id: string): Promise<StudentQuizAttempt & { answers: (StudentAnswer & { question: Question })[] } | undefined>;
  updateQuestionPerformanceStats(attemptId: string): Promise<void>;

  // Student answer operations
  submitAnswer(answer: InsertStudentAnswer): Promise<StudentAnswer>;
  getStudentAnswers(attemptId: string): Promise<(StudentAnswer & { question: Question })[]>;

  // Student progress operations
  getStudentProgress(studentId: string, subjectId?: string): Promise<StudentProgress[]>;
  updateStudentProgress(progress: InsertStudentProgress): Promise<StudentProgress>;
  getStudentStats(studentId: string): Promise<{
    totalQuizzes: number;
    completedQuizzes: number;
    averageScore: number;
    totalTimeSpent: number;
  }>;

  // Analytics operations
  getSubjectStats(subjectId: string): Promise<{
    totalQuestions: number;
    totalQuizzes: number;
    totalStudents: number;
    averagePerformance: number;
  }>;
  getLearningGaps(studentId: string, subjectId: string): Promise<{
    learningObjectiveId: string;
    objectiveName: string;
    masteryLevel: number;
    questionsAttempted: number;
    questionsCorrect: number;
    averageScore: number;
  }[]>;

  // Student Performance Reporting operations
  getClassStudents(classId: string): Promise<(User & { enrolledAt: Date })[]>;
  getStudentByEmailInClass(classId: string, email: string): Promise<User | null>;
  getStudentPerformanceReport(studentId: string, classId: string, quizId?: string): Promise<any>;
  getRemedialQuizResults(studentId: string, originalQuizId: string): Promise<any[]>;
  getOriginalQuizObjectivePerformance(studentId: string, quizId: string): Promise<any[]>;
  analyzeGapClosure(originalPerformance: any[], remedialPerformance: any[]): any;
  getQuizzesByClass(classId: string): Promise<Quiz[]>;
  getStudents(): Promise<User[]>;
  updateStudent(id: string, data: Partial<User>): Promise<User>;

  // System settings operations
  getSystemSetting(key: string): Promise<SystemSetting | undefined>;
  setSystemSetting(setting: InsertSystemSetting): Promise<SystemSetting>;
  updateSystemSetting(key: string, value: string): Promise<SystemSetting>;
  deleteSystemSetting(key: string): Promise<void>;
  getAllSystemSettings(): Promise<SystemSetting[]>;

  // Individual student quiz assignment operations
  assignQuizToStudent(quizId: string, studentId: string): Promise<StudentQuizAssignment>;
  assignQuizToStudents(quizId: string, studentIds: string[]): Promise<StudentQuizAssignment[]>;
  getStudentsAssignedToQuiz(quizId: string): Promise<User[]>;
  getQuizzesAssignedToStudent(studentId: string): Promise<Quiz[]>;
  unassignQuizFromStudent(quizId: string, studentId: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }


  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async updateUser(id: string, userData: Partial<User>): Promise<User> {
    const [user] = await db.update(users).set(userData).where(eq(users.id, id)).returning();
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async getSubjects(): Promise<Subject[]> {
    return await db.select().from(subjects).orderBy(asc(subjects.name));
  }

  async getSubject(id: string): Promise<Subject | undefined> {
    const [subject] = await db.select().from(subjects).where(eq(subjects.id, id));
    return subject || undefined;
  }

  async createSubject(subject: InsertSubject): Promise<Subject> {
    const [newSubject] = await db.insert(subjects).values(subject).returning();
    return newSubject;
  }

  async updateSubject(id: string, subject: Partial<Subject>): Promise<Subject> {
    const [updated] = await db.update(subjects).set(subject).where(eq(subjects.id, id)).returning();
    return updated;
  }

  async deleteSubject(id: string): Promise<void> {
    // Delete dependent data first (cascading delete)
    const subjectChapters = await db.select().from(chapters).where(eq(chapters.subjectId, id));
    
    // Delete learning objectives for each chapter
    for (const chapter of subjectChapters) {
      await db.delete(learningObjectives).where(eq(learningObjectives.chapterId, chapter.id));
    }
    
    // Delete chapters
    await db.delete(chapters).where(eq(chapters.subjectId, id));
    
    // Delete questions
    await db.delete(questions).where(eq(questions.subjectId, id));
    
    // Finally delete the subject
    await db.delete(subjects).where(eq(subjects.id, id));
  }

  async getAllChapters(): Promise<Chapter[]> {
    return await db.select().from(chapters).orderBy(asc(chapters.orderIndex));
  }

  async getChaptersBySubject(subjectId: string): Promise<Chapter[]> {
    return await db.select().from(chapters).where(eq(chapters.subjectId, subjectId)).orderBy(asc(chapters.orderIndex));
  }

  async getChapter(id: string): Promise<Chapter | undefined> {
    const [chapter] = await db.select().from(chapters).where(eq(chapters.id, id));
    return chapter || undefined;
  }

  async createChapter(chapter: InsertChapter): Promise<Chapter> {
    const [newChapter] = await db.insert(chapters).values(chapter).returning();
    return newChapter;
  }

  async updateChapter(id: string, chapter: Partial<Chapter>): Promise<Chapter> {
    const [updated] = await db.update(chapters).set(chapter).where(eq(chapters.id, id)).returning();
    return updated;
  }

  async deleteChapter(id: string): Promise<void> {
    await db.delete(chapters).where(eq(chapters.id, id));
  }

  async getChapterQuestionCounts(): Promise<Array<{ id: string; name: string; subjectName: string; questionCount: number }>> {
    const result = await db
      .select({
        id: chapters.id,
        name: chapters.name,
        subjectName: subjects.name,
        questionCount: sql<number>`count(${questions.id})::integer`
      })
      .from(chapters)
      .innerJoin(subjects, eq(chapters.subjectId, subjects.id))
      .leftJoin(questions, eq(questions.chapterId, chapters.id))
      .groupBy(chapters.id, chapters.name, subjects.name)
      .orderBy(subjects.name, chapters.name);
    
    return result;
  }

  async getAllLearningObjectives(): Promise<LearningObjective[]> {
    return await db.select().from(learningObjectives);
  }

  async getLearningObjectivesByChapter(chapterId: string): Promise<LearningObjective[]> {
    return await db.select().from(learningObjectives).where(eq(learningObjectives.chapterId, chapterId));
  }

  async getLearningObjective(id: string): Promise<LearningObjective | undefined> {
    const [objective] = await db.select().from(learningObjectives).where(eq(learningObjectives.id, id));
    return objective || undefined;
  }

  async createLearningObjective(objective: InsertLearningObjective): Promise<LearningObjective> {
    const [newObjective] = await db.insert(learningObjectives).values(objective).returning();
    return newObjective;
  }

  async updateLearningObjective(id: string, objective: Partial<LearningObjective>): Promise<LearningObjective> {
    const [updated] = await db.update(learningObjectives).set(objective).where(eq(learningObjectives.id, id)).returning();
    if (!updated) {
      throw new Error(`Learning objective with id ${id} not found`);
    }
    return updated;
  }

  async deleteLearningObjective(id: string): Promise<void> {
    await db.delete(learningObjectives).where(eq(learningObjectives.id, id));
  }

  async getQuestions(filters?: {
    subjectId?: string;
    chapterId?: string;
    learningObjectiveId?: string;
    difficulty?: string;
    bloomLevel?: string;
    questionSource?: string;
    search?: string;
    showIncomplete?: boolean;
    limit?: number;
    offset?: number;
  }): Promise<{ questions: Question[]; totalCount: number }> {
    // Build conditions for filtering
    const conditions = [];
    if (filters?.subjectId) {
      conditions.push(eq(questions.subjectId, filters.subjectId));
    }
    if (filters?.chapterId) {
      conditions.push(eq(questions.chapterId, filters.chapterId));
    }
    if (filters?.learningObjectiveId) {
      conditions.push(eq(questions.learningObjectiveId, filters.learningObjectiveId));
    }
    if (filters?.difficulty) {
      conditions.push(eq(questions.difficulty, filters.difficulty));
    }
    if (filters?.bloomLevel) {
      conditions.push(eq(questions.bloomLevel, filters.bloomLevel));
    }
    if (filters?.questionSource) {
      conditions.push(eq(questions.questionSource, filters.questionSource));
    }
    if (filters?.search) {
      conditions.push(like(questions.questionStem, `%${filters.search}%`));
    }
    if (filters?.showIncomplete === true) {
      // Show only questions that are missing answer, subject, chapter, learning objective, or question source
      conditions.push(
        sql`(
          ${questions.correctAnswer} IS NULL OR 
          ${questions.subjectId} IS NULL OR 
          ${questions.chapterId} IS NULL OR 
          ${questions.learningObjectiveId} IS NULL OR
          ${questions.questionSource} IS NULL OR
          ${questions.questionSource} = ''
        )`
      );
    }

    // Get total count without pagination
    let countQuery = db.select({ count: sql<number>`count(*)` }).from(questions);
    if (conditions.length > 0) {
      countQuery = countQuery.where(and(...conditions));
    }
    const [{ count: totalCount }] = await countQuery;

    // Get paginated questions
    let questionsQuery = db.select().from(questions);
    if (conditions.length > 0) {
      questionsQuery = questionsQuery.where(and(...conditions));
    }
    questionsQuery = questionsQuery.orderBy(desc(questions.createdAt));

    if (filters?.limit) {
      questionsQuery = questionsQuery.limit(filters.limit);
    }
    if (filters?.offset) {
      questionsQuery = questionsQuery.offset(filters.offset);
    }

    const questionsList = await questionsQuery;

    return {
      questions: questionsList,
      totalCount: totalCount
    };
  }

  async getQuestion(id: string): Promise<Question | undefined> {
    const [question] = await db.select().from(questions).where(eq(questions.id, id));
    return question || undefined;
  }

  async createQuestion(question: InsertQuestion): Promise<Question> {
    const [newQuestion] = await db.insert(questions).values(question).returning();
    return newQuestion;
  }

  async updateQuestion(id: string, question: Partial<Question>): Promise<Question> {
    // Get the current question to check if correctAnswer is changing
    const currentQuestion = await this.getQuestion(id);
    const isCorrectAnswerChanging = currentQuestion && question.correctAnswer !== undefined && 
      question.correctAnswer !== currentQuestion.correctAnswer;

    const [updated] = await db.update(questions).set({
      ...question,
      updatedAt: sql`now()`
    }).where(eq(questions.id, id)).returning();

    // If correctAnswer changed, recalculate scores for all affected quiz attempts
    if (isCorrectAnswerChanging) {
      console.log(`Re-grading quiz attempts for question ${id} - correct answer changed from "${currentQuestion.correctAnswer}" to "${question.correctAnswer}"`);
      await this.recalculateQuestionScores(id);
    }

    return updated;
  }

  async deleteQuestion(id: string): Promise<void> {
    await db.delete(questions).where(eq(questions.id, id));
  }

  async deleteQuestionsAfterDate(afterDate: string): Promise<Question[]> {
    // First, get the questions that will be deleted
    const questionsToDelete = await db
      .select()
      .from(questions)
      .where(sql`${questions.createdAt} >= ${afterDate}`);
    
    if (questionsToDelete.length === 0) {
      return [];
    }

    const questionIds = questionsToDelete.map(q => q.id);
    
    // Delete quiz questions relationships first
    await db.delete(quizQuestions).where(
      inArray(quizQuestions.questionId, questionIds)
    );

    // Delete student answers for these questions
    await db.delete(studentAnswers).where(
      inArray(studentAnswers.questionId, questionIds)
    );
    
    // Finally delete the questions
    await db.delete(questions).where(sql`${questions.createdAt} >= ${afterDate}`);
    
    return questionsToDelete;
  }

  async updateQuestionStats(id: string, usageIncrement: number, newScore?: number): Promise<void> {
    const updates: any = {
      usageCount: sql`${questions.usageCount} + ${usageIncrement}`,
      updatedAt: sql`now()`
    };
    
    if (newScore !== undefined) {
      updates.averageScore = newScore;
    }

    await db.update(questions).set(updates).where(eq(questions.id, id));
  }

  async updateQuestionPerformanceStats(attemptId: string): Promise<void> {
    // Get all answers for this attempt
    const answersWithQuestions = await this.getStudentAnswers(attemptId);
    
    // Update performance stats for each question
    for (const answer of answersWithQuestions) {
      const questionId = answer.questionId;
      
      // Get all answers for this question across all attempts to recalculate average
      const allAnswersForQuestion = await db
        .select({
          isCorrect: studentAnswers.isCorrect,
          pointsEarned: studentAnswers.pointsEarned,
          questionPoints: quizQuestions.points
        })
        .from(studentAnswers)
        .innerJoin(quizQuestions, eq(studentAnswers.questionId, quizQuestions.questionId))
        .innerJoin(studentQuizAttempts, eq(studentAnswers.attemptId, studentQuizAttempts.id))
        .where(
          and(
            eq(studentAnswers.questionId, questionId),
            eq(studentQuizAttempts.status, 'completed')
          )
        );

      if (allAnswersForQuestion.length > 0) {
        // Calculate average score percentage for this question
        const totalScore = allAnswersForQuestion.reduce((sum, ans) => {
          const percentage = ((ans.pointsEarned || 0) / (ans.questionPoints || 1)) * 100;
          return sum + percentage;
        }, 0);
        
        const averageScore = Math.round(totalScore / allAnswersForQuestion.length);
        
        // Update the question with the new average score (don't increment usage as it's already counted)
        await this.updateQuestionStats(questionId, 0, averageScore);
        
        console.log(`Updated question ${questionId} average score to ${averageScore}% (based on ${allAnswersForQuestion.length} completed attempts)`);
      }
    }
  }

  async recalculateQuestionScores(questionId: string): Promise<{ attemptsUpdated: number; scoresChanged: number }> {
    console.log(`Starting recalculation for question ${questionId}`);
    
    // Get the updated question
    const question = await this.getQuestion(questionId);
    if (!question) {
      throw new Error(`Question ${questionId} not found`);
    }

    // Find all student answers for this question
    const affectedAnswers = await db
      .select({
        id: studentAnswers.id,
        attemptId: studentAnswers.attemptId,
        answer: studentAnswers.answer,
        isCorrect: studentAnswers.isCorrect,
        pointsEarned: studentAnswers.pointsEarned,
        questionPoints: quizQuestions.points
      })
      .from(studentAnswers)
      .innerJoin(quizQuestions, eq(studentAnswers.questionId, quizQuestions.questionId))
      .where(eq(studentAnswers.questionId, questionId));

    console.log(`Found ${affectedAnswers.length} student answers to recalculate`);

    let scoresChanged = 0;
    const attemptUpdates = new Map<string, { scoreChange: number }>();

    // Recalculate each answer
    for (const answerData of affectedAnswers) {
      const wasCorrect = answerData.isCorrect;
      const isNowCorrect = answerData.answer === question.correctAnswer;
      const questionPoints = answerData.questionPoints || 1;
      const newPointsEarned = isNowCorrect ? questionPoints : 0;
      const oldPointsEarned = answerData.pointsEarned || 0;
      const pointsChange = newPointsEarned - oldPointsEarned;

      // Update the individual answer if correctness changed
      if (wasCorrect !== isNowCorrect) {
        await db.update(studentAnswers)
          .set({
            isCorrect: isNowCorrect,
            pointsEarned: newPointsEarned
          })
          .where(eq(studentAnswers.id, answerData.id));
        
        scoresChanged++;
        console.log(`Updated answer ${answerData.id}: ${wasCorrect ? 'correct' : 'incorrect'} → ${isNowCorrect ? 'correct' : 'incorrect'} (${oldPointsEarned} → ${newPointsEarned} pts)`);
      }

      // Track attempt score changes
      if (pointsChange !== 0) {
        const existing = attemptUpdates.get(answerData.attemptId) || { scoreChange: 0 };
        existing.scoreChange += pointsChange;
        attemptUpdates.set(answerData.attemptId, existing);
      }
    }

    // Update quiz attempt totals
    for (const [attemptId, changes] of Array.from(attemptUpdates.entries())) {
      if (changes.scoreChange !== 0) {
        const currentAttempt = await this.getAttempt(attemptId);
        if (currentAttempt) {
          const newTotalScore = (currentAttempt.totalScore || 0) + changes.scoreChange;
          
          // Recalculate percentage based on total questions in the quiz
          const attemptWithAnswers = await this.getAttemptWithAnswers(attemptId);
          const totalQuestions = attemptWithAnswers?.answers.length || 1;
          const newPercentage = (newTotalScore / totalQuestions) * 100;

          await db.update(studentQuizAttempts)
            .set({
              totalScore: newTotalScore,
              totalPoints: newTotalScore, // Assuming 1 point per question
              percentage: newPercentage
            })
            .where(eq(studentQuizAttempts.id, attemptId));

          console.log(`Updated attempt ${attemptId}: score ${currentAttempt.totalScore} → ${newTotalScore}, percentage ${currentAttempt.percentage?.toFixed(1)}% → ${newPercentage.toFixed(1)}%`);
        }
      }
    }

    const result = {
      attemptsUpdated: attemptUpdates.size,
      scoresChanged
    };
    
    console.log(`Re-grading complete: ${result.attemptsUpdated} attempts updated, ${result.scoresChanged} individual scores changed`);
    return result;
  }

  async getRemedialQuizzes(createdBy?: string): Promise<(Quiz & { class?: { id: string; name: string; subject: { name: string } }; submissionCount: number; totalStudents: number; assignedStudents?: Array<{ id: string; name: string; email: string }> })[]> {
    // Get remedial quizzes with basic info
    const remedialQuizzes = await db.select({
      ...getTableColumns(quizzes),
      class: {
        id: classes.id,
        name: classes.name,
        subject: {
          name: subjects.name
        }
      }
    })
    .from(quizzes)
    .leftJoin(classes, eq(quizzes.classId, classes.id))
    .leftJoin(subjects, eq(classes.subjectId, subjects.id))
    .where(and(
      eq(quizzes.isArchived, false),
      eq(quizzes.isRemedial, true), // Only include remedial quizzes
      createdBy ? eq(quizzes.createdBy, createdBy) : undefined
    ))
    .orderBy(desc(quizzes.createdAt));

    // Add additional stats for each quiz
    const results = [];
    for (const quiz of remedialQuizzes) {
      // Get submission count
      const submissionCountResult = await db
        .select({ count: sql<number>`count(distinct student_quiz_attempts.student_id)` })
        .from(studentQuizAttempts)
        .where(and(
          eq(studentQuizAttempts.quizId, quiz.id),
          eq(studentQuizAttempts.status, "completed")
        ));

      const submissionCount = submissionCountResult[0]?.count || 0;

      // Get assigned students
      const assignedStudentsResult = await db
        .select({
          id: users.id,
          name: users.name,
          email: users.email
        })
        .from(studentQuizAssignments)
        .innerJoin(users, eq(studentQuizAssignments.studentId, users.id))
        .where(and(
          eq(studentQuizAssignments.quizId, quiz.id),
          eq(studentQuizAssignments.isActive, true)
        ));

      results.push({
        ...quiz,
        submissionCount,
        totalStudents: assignedStudentsResult.length,
        assignedStudents: assignedStudentsResult
      });
    }

    return results;
  }

  async getQuizzes(createdBy?: string, includeRemedial = false): Promise<(Quiz & { class?: { id: string; name: string; subject: { name: string } }; submissionCount: number; totalStudents: number; assignedStudents?: Array<{ id: string; name: string; email: string }> })[]> {
    let query = db.select({
      ...getTableColumns(quizzes),
      class: {
        id: classes.id,
        name: classes.name,
        subject: {
          name: subjects.name
        }
      }
    })
    .from(quizzes)
    .leftJoin(classes, eq(quizzes.classId, classes.id))
    .leftJoin(subjects, eq(classes.subjectId, subjects.id))
    .where(and(
      eq(quizzes.isArchived, false),
      includeRemedial ? undefined : eq(quizzes.isRemedial, false), // Include or exclude remedial quizzes based on parameter
      createdBy ? eq(quizzes.createdBy, createdBy) : undefined
    ));

    const quizzesWithBasicInfo = await query.orderBy(desc(quizzes.createdAt));

    // Add submission counts and student assignment info for each quiz
    const quizzesWithStats = await Promise.all(
      quizzesWithBasicInfo.map(async (quiz) => {
        // Get submission count (completed attempts)
        const submissionCountResult = await db
          .select({ count: sql<number>`count(distinct student_quiz_attempts.student_id)` })
          .from(studentQuizAttempts)
          .where(and(
            eq(studentQuizAttempts.quizId, quiz.id),
            eq(studentQuizAttempts.status, "completed")
          ));

        const submissionCount = Number(submissionCountResult[0]?.count) || 0;

        // Get total students in class (if quiz is assigned to a class)
        let totalStudents = 0;
        if (quiz.classId) {
          const totalStudentsResult = await db
            .select({ count: sql<number>`count(*)` })
            .from(classEnrollments)
            .where(and(
              eq(classEnrollments.classId, quiz.classId),
              eq(classEnrollments.isActive, true)
            ));
          totalStudents = Number(totalStudentsResult[0]?.count) || 0;
        }

        // For remedial quizzes, get assigned students
        let assignedStudents: User[] = [];
        if (quiz.isRemedial) {
          assignedStudents = await this.getStudentsAssignedToQuiz(quiz.id);
        }

        return {
          ...quiz,
          submissionCount,
          totalStudents,
          assignedStudents: quiz.isRemedial ? assignedStudents : undefined
        };
      })
    );

    return quizzesWithStats;
  }

  async getQuiz(id: string): Promise<Quiz | undefined> {
    const [quiz] = await db.select().from(quizzes).where(eq(quizzes.id, id));
    return quiz || undefined;
  }

  async getQuizWithQuestions(id: string): Promise<Quiz & { questions: (QuizQuestion & { question: Question })[] } | undefined> {
    const quiz = await this.getQuiz(id);
    if (!quiz) return undefined;

    const quizQuestionsWithDetails = await db
      .select()
      .from(quizQuestions)
      .innerJoin(questions, eq(quizQuestions.questionId, questions.id))
      .where(eq(quizQuestions.quizId, id))
      .orderBy(asc(quizQuestions.orderIndex));

    return {
      ...quiz,
      questions: quizQuestionsWithDetails.map(row => ({
        ...row.quiz_questions,
        question: row.questions
      }))
    };
  }

  async createQuiz(quiz: InsertQuiz): Promise<Quiz> {
    const [newQuiz] = await db.insert(quizzes).values(quiz).returning();
    return newQuiz;
  }

  async createQuizWithQuestions(quiz: InsertQuiz & { 
    selectedChapters?: string[]; 
    selectedObjectives?: string[]; 
  }): Promise<Quiz> {
    // Create the quiz first
    const newQuiz = await this.createQuiz(quiz);
    
    // Get the requested question count from the description (fallback to 10)
    const questionCount = parseInt(quiz.description?.match(/(\d+) questions/)?.[1] || '10');
    
    // Get difficulty percentages with null checks
    const easyPercentage = quiz.easyPercentage || 30;
    const mediumPercentage = quiz.mediumPercentage || 50;
    const hardPercentage = quiz.hardPercentage || 20;
    
    // Single efficient query: Get ALL questions for the subject first
    let availableQuestions: Question[] = [];
    
    // Get all questions for the subject (including unassigned)
    const { questions: allQuestions } = await this.getQuestions({ 
      subjectId: quiz.subjectId,
      limit: 1000 
    });
    
    // If not enough, include unassigned questions
    if (allQuestions.length < questionCount) {
      const { questions: unassignedQuestions } = await this.getQuestions({ limit: 1000 });
      const unassigned = unassignedQuestions.filter(q => !q.subjectId);
      availableQuestions = [...allQuestions, ...unassigned];
    } else {
      availableQuestions = allQuestions;
    }

    // Filter by chapters and objectives in memory (much faster)
    let filteredQuestions = availableQuestions;
    
    if (quiz.selectedChapters?.length) {
      filteredQuestions = filteredQuestions.filter(q => 
        quiz.selectedChapters!.includes(q.chapterId!) || !q.chapterId // Include unassigned
      );
    }
    
    if (quiz.selectedObjectives?.length) {
      filteredQuestions = filteredQuestions.filter(q => 
        quiz.selectedObjectives!.includes(q.learningObjectiveId!) || !q.learningObjectiveId // Include unassigned
      );
    }

    // If still not enough after filtering, use all available questions
    if (filteredQuestions.length < questionCount) {
      filteredQuestions = availableQuestions;
    }

    if (filteredQuestions.length === 0) {
      throw new Error('No questions available for the specified criteria');
    }
    
    // Separate questions by difficulty
    const easyQuestions = filteredQuestions.filter(q => q.difficulty === 'easy');
    const mediumQuestions = filteredQuestions.filter(q => q.difficulty === 'medium');
    const hardQuestions = filteredQuestions.filter(q => q.difficulty === 'hard');
    
    const availableByDifficulty = {
      easy: easyQuestions.length,
      medium: mediumQuestions.length,
      hard: hardQuestions.length,
      total: filteredQuestions.length
    };

    if (filteredQuestions.length < questionCount) {
      throw new Error(
        `Not enough questions available. Requested: ${questionCount}, Available: ${filteredQuestions.length}. ` +
        `Breakdown: ${availableByDifficulty.easy} easy, ${availableByDifficulty.medium} medium, ${availableByDifficulty.hard} hard. ` +
        `Consider adding more questions or reducing the quiz size.`
      );
    }
    
    // Calculate target counts for each difficulty - but be flexible
    const easyCount = Math.round((questionCount * easyPercentage) / 100);
    const mediumCount = Math.round((questionCount * mediumPercentage) / 100);
    const hardCount = Math.round((questionCount * hardPercentage) / 100);
    
    // Select questions - be flexible with difficulty distribution
    const selectedQuestionIds: string[] = [];
    
    // Try to get desired distribution, but fill with available questions if needed
    const selectedEasy = easyQuestions.slice(0, Math.min(easyCount, easyQuestions.length));
    selectedQuestionIds.push(...selectedEasy.map(q => q.id));
    
    const selectedMedium = mediumQuestions.slice(0, Math.min(mediumCount, mediumQuestions.length));
    selectedQuestionIds.push(...selectedMedium.map(q => q.id));
    
    const selectedHard = hardQuestions.slice(0, Math.min(hardCount, hardQuestions.length));
    selectedQuestionIds.push(...selectedHard.map(q => q.id));
    
    // Fill remaining slots with any available questions
    const remaining = questionCount - selectedQuestionIds.length;
    if (remaining > 0) {
      const unusedQuestions = filteredQuestions.filter(q => !selectedQuestionIds.includes(q.id));
      const additionalQuestions = unusedQuestions.slice(0, remaining);
      selectedQuestionIds.push(...additionalQuestions.map(q => q.id));
    }
    
    // Add selected questions to the quiz
    if (selectedQuestionIds.length > 0) {
      await this.addQuestionsToQuiz(newQuiz.id, selectedQuestionIds);
    }
    
    return newQuiz;
  }

  async updateQuiz(id: string, quiz: Partial<Quiz>): Promise<Quiz> {
    const [updated] = await db.update(quizzes).set({
      ...quiz,
      updatedAt: sql`now()`
    }).where(eq(quizzes.id, id)).returning();
    return updated;
  }

  async deleteQuiz(id: string): Promise<void> {
    // Handle cascading deletes in correct order to avoid foreign key constraint violations
    
    // 1. First, get all student quiz attempts for this quiz to clean up answers
    const attempts = await db
      .select({ id: studentQuizAttempts.id })
      .from(studentQuizAttempts)
      .where(eq(studentQuizAttempts.quizId, id));
    
    // 2. Delete all student answers for attempts related to this quiz
    if (attempts.length > 0) {
      const attemptIds = attempts.map(a => a.id);
      await db.delete(studentAnswers).where(inArray(studentAnswers.attemptId, attemptIds));
    }
    
    // 3. Delete all student quiz attempts for this quiz
    await db.delete(studentQuizAttempts).where(eq(studentQuizAttempts.quizId, id));
    
    // 4. Delete all student quiz assignments for this quiz (individual assignments)
    await db.delete(studentQuizAssignments).where(eq(studentQuizAssignments.quizId, id));
    
    // 5. Delete all quiz questions for this quiz
    await db.delete(quizQuestions).where(eq(quizQuestions.quizId, id));
    
    // 6. Finally, delete the quiz itself
    await db.delete(quizzes).where(eq(quizzes.id, id));
  }

  async getArchivedQuizzes(createdBy?: string): Promise<(Quiz & { class?: { id: string; name: string; subject: { name: string } }; submissionCount: number; totalStudents: number })[]> {
    let query = db.select({
      ...getTableColumns(quizzes),
      class: {
        id: classes.id,
        name: classes.name,
        subject: {
          name: subjects.name
        }
      }
    })
    .from(quizzes)
    .leftJoin(classes, eq(quizzes.classId, classes.id))
    .leftJoin(subjects, eq(classes.subjectId, subjects.id))
    .where(and(
      eq(quizzes.isArchived, true),
      eq(quizzes.isRemedial, false), // Exclude remedial quizzes from archived listing
      createdBy ? eq(quizzes.createdBy, createdBy) : undefined
    ));

    const archivedQuizzesWithBasicInfo = await query.orderBy(desc(quizzes.createdAt));

    // Add submission counts for each archived quiz
    const archivedQuizzesWithStats = await Promise.all(
      archivedQuizzesWithBasicInfo.map(async (quiz) => {
        const submissionCountResult = await db
          .select({ count: sql<number>`count(distinct student_quiz_attempts.student_id)` })
          .from(studentQuizAttempts)
          .where(and(
            eq(studentQuizAttempts.quizId, quiz.id),
            eq(studentQuizAttempts.status, "completed")
          ));

        const submissionCount = Number(submissionCountResult[0]?.count) || 0;

        let totalStudents = 0;
        if (quiz.classId) {
          const totalStudentsResult = await db
            .select({ count: sql<number>`count(*)` })
            .from(classEnrollments)
            .where(and(
              eq(classEnrollments.classId, quiz.classId),
              eq(classEnrollments.isActive, true)
            ));
          totalStudents = Number(totalStudentsResult[0]?.count) || 0;
        }

        return {
          ...quiz,
          submissionCount,
          totalStudents
        };
      })
    );

    return archivedQuizzesWithStats;
  }

  async archiveQuiz(id: string): Promise<Quiz> {
    const [updated] = await db.update(quizzes).set({
      isArchived: true,
      updatedAt: sql`now()`
    }).where(eq(quizzes.id, id)).returning();
    return updated;
  }

  async unarchiveQuiz(id: string): Promise<Quiz> {
    const [updated] = await db.update(quizzes).set({
      isArchived: false,
      updatedAt: sql`now()`
    }).where(eq(quizzes.id, id)).returning();
    return updated;
  }

  async assignQuizToClass(quizId: string, classId: string): Promise<Quiz> {
    const [updatedQuiz] = await db
      .update(quizzes)
      .set({ classId, updatedAt: sql`now()` })
      .where(eq(quizzes.id, quizId))
      .returning();
    return updatedQuiz;
  }

  async addQuestionsToQuiz(quizId: string, questionIds: string[]): Promise<void> {
    const quizQuestionData = questionIds.map((questionId, index) => ({
      quizId,
      questionId,
      orderIndex: index,
      points: 1
    }));

    await db.insert(quizQuestions).values(quizQuestionData);

    // Update usage count for each question added to quiz
    for (const questionId of questionIds) {
      await this.updateQuestionStats(questionId, 1);
    }
  }

  async removeQuestionFromQuiz(quizId: string, questionId: string): Promise<void> {
    await db.delete(quizQuestions).where(
      and(
        eq(quizQuestions.quizId, quizId),
        eq(quizQuestions.questionId, questionId)
      )
    );

    // Decrease usage count for the removed question
    await this.updateQuestionStats(questionId, -1);
  }

  async getQuizQuestions(quizId: string): Promise<(QuizQuestion & { question: Question })[]> {
    const result = await db
      .select()
      .from(quizQuestions)
      .innerJoin(questions, eq(quizQuestions.questionId, questions.id))
      .where(eq(quizQuestions.quizId, quizId))
      .orderBy(asc(quizQuestions.orderIndex));

    return result.map(row => ({
      ...row.quiz_questions,
      question: row.questions
    }));
  }

  async cleanupDuplicateAttempts(quizId: string): Promise<void> {
    // Get all attempts for this quiz grouped by student
    const allAttempts = await db
      .select()
      .from(studentQuizAttempts)
      .where(eq(studentQuizAttempts.quizId, quizId))
      .orderBy(desc(studentQuizAttempts.startedAt));

    // Group by student ID and find duplicates
    const studentGroups = new Map<string, typeof allAttempts>();
    allAttempts.forEach(attempt => {
      const studentId = attempt.studentId;
      if (!studentGroups.has(studentId)) {
        studentGroups.set(studentId, []);
      }
      studentGroups.get(studentId)!.push(attempt);
    });

    // For each student with multiple attempts, keep only the latest one
    for (const [studentId, attempts] of Array.from(studentGroups.entries())) {
      if (attempts.length > 1) {
        // Sort by startedAt date (latest first)
        attempts.sort((a: any, b: any) => new Date(b.startedAt || new Date()).getTime() - new Date(a.startedAt || new Date()).getTime());
        
        // Keep the first (latest) attempt, delete the rest
        const attemptsToDelete = attempts.slice(1);
        for (const attemptToDelete of attemptsToDelete) {
          // First delete related answers
          await db.delete(studentAnswers).where(eq(studentAnswers.attemptId, attemptToDelete.id));
          // Then delete the attempt
          await db.delete(studentQuizAttempts).where(eq(studentQuizAttempts.id, attemptToDelete.id));
        }
      }
    }
  }

  async getQuizAttempts(quizId: string): Promise<(StudentQuizAttempt & { student: { name: string; email: string } })[]> {
    const result = await db
      .select({
        attempt: studentQuizAttempts,
        student: {
          name: users.name,
          email: users.email
        }
      })
      .from(studentQuizAttempts)
      .innerJoin(users, eq(studentQuizAttempts.studentId, users.id))
      .where(eq(studentQuizAttempts.quizId, quizId))
      .orderBy(desc(studentQuizAttempts.startedAt));

    return result.map(row => ({
      ...row.attempt,
      student: row.student
    }));
  }

  async getQuizAttemptsWithAllStudents(quizId: string): Promise<Array<{ student: { id: string; name: string; email: string }; attempt?: StudentQuizAttempt }>> {
    // First get the quiz to find the assigned class
    const quiz = await this.getQuiz(quizId);
    if (!quiz) {
      return [];
    }

    // Handle remedial quizzes - they use individual student assignments
    if (quiz.isRemedial) {
      // Get individually assigned students for this remedial quiz
      const assignedStudents = await this.getStudentsAssignedToQuiz(quizId);
      
      // Get all attempts for this quiz
      const attempts = await db
        .select()
        .from(studentQuizAttempts)
        .where(eq(studentQuizAttempts.quizId, quizId));

      // Create a map of attempts by student ID
      const attemptMap = new Map<string, StudentQuizAttempt>();
      attempts.forEach(attempt => {
        const existing = attemptMap.get(attempt.studentId);
        if (!existing || new Date(attempt.startedAt || new Date()) > new Date(existing.startedAt || new Date())) {
          attemptMap.set(attempt.studentId, attempt);
        }
      });

      // Combine assigned students with their attempts (if any)
      return assignedStudents.map(student => ({
        student: {
          id: student.id,
          name: student.name,
          email: student.email
        },
        attempt: attemptMap.get(student.id)
      }));
    }

    // Handle regular quizzes - they use class assignments
    if (!quiz.classId) {
      // If no class assigned and not remedial, fall back to showing only students who attempted
      const attempts = await this.getQuizAttempts(quizId);
      return attempts.map(attempt => ({
        student: {
          id: attempt.studentId,
          name: attempt.student.name,
          email: attempt.student.email
        },
        attempt
      }));
    }

    // Get all students from the assigned class
    const allStudents = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email
      })
      .from(users)
      .innerJoin(classEnrollments, eq(users.id, classEnrollments.studentId))
      .where(and(
        eq(classEnrollments.classId, quiz.classId),
        eq(classEnrollments.isActive, true),
        eq(users.role, 'student')
      ))
      .orderBy(asc(users.name));

    // Get all attempts for this quiz
    const attempts = await db
      .select()
      .from(studentQuizAttempts)
      .where(eq(studentQuizAttempts.quizId, quizId));

    // Create a map of attempts by student ID
    const attemptMap = new Map<string, StudentQuizAttempt>();
    attempts.forEach(attempt => {
      const existing = attemptMap.get(attempt.studentId);
      if (!existing || new Date(attempt.startedAt || new Date()) > new Date(existing.startedAt || new Date())) {
        attemptMap.set(attempt.studentId, attempt);
      }
    });

    // Combine students with their attempts (if any)
    return allStudents.map(student => ({
      student,
      attempt: attemptMap.get(student.id)
    }));
  }

  async getStudentAttempts(studentId: string, quizId?: string): Promise<StudentQuizAttempt[]> {
    console.log(`DEBUG getStudentAttempts: studentId=${studentId}, quizId=${quizId}`);
    
    const whereConditions = [eq(studentQuizAttempts.studentId, studentId)];
    if (quizId) {
      console.log(`Adding quizId filter: ${quizId}`);
      whereConditions.push(eq(studentQuizAttempts.quizId, quizId));
    }
    
    const query = db.select().from(studentQuizAttempts)
      .where(whereConditions.length === 1 ? whereConditions[0] : and(...whereConditions));

    const result = await query.orderBy(desc(studentQuizAttempts.startedAt));
    
    console.log(`getStudentAttempts: studentId=${studentId}, quizId=${quizId}, found ${result.length} attempts`);
    if (result.length > 0) {
      console.log(`First attempt: id=${result[0].id}, quizId=${result[0].quizId}`);
    }
    
    return result;
  }

  async getAttempt(id: string): Promise<StudentQuizAttempt | undefined> {
    const [attempt] = await db.select().from(studentQuizAttempts).where(eq(studentQuizAttempts.id, id));
    return attempt || undefined;
  }

  async createAttempt(attempt: InsertStudentQuizAttempt): Promise<StudentQuizAttempt> {
    const [newAttempt] = await db.insert(studentQuizAttempts).values(attempt).returning();
    return newAttempt;
  }

  async updateAttempt(id: string, attempt: Partial<StudentQuizAttempt>): Promise<StudentQuizAttempt> {
    console.log("Updating attempt:", id, "with data:", attempt);
    
    // First check if the attempt exists
    const existing = await this.getAttempt(id);
    if (!existing) {
      throw new Error(`Attempt with id ${id} not found`);
    }
    
    // Ensure completedAt is a proper Date object if it exists
    const updateData = { ...attempt };
    if (updateData.completedAt && typeof updateData.completedAt === 'string') {
      updateData.completedAt = new Date(updateData.completedAt);
    }
    
    const [updated] = await db.update(studentQuizAttempts).set(updateData).where(eq(studentQuizAttempts.id, id)).returning();
    
    if (!updated) {
      throw new Error(`Failed to update attempt ${id}`);
    }
    
    // If this is a quiz completion (has completedAt), update question performance stats
    if (updateData.completedAt && !existing.completedAt) {
      console.log("Quiz completed - updating question performance stats");
      await this.updateQuestionPerformanceStats(id);
    }
    
    console.log("Attempt updated successfully:", updated);
    return updated;
  }

  async getAttemptWithAnswers(id: string): Promise<StudentQuizAttempt & { answers: (StudentAnswer & { question: Question })[] } | undefined> {
    const attempt = await this.getAttempt(id);
    if (!attempt) return undefined;

    const answersWithQuestions = await db
      .select()
      .from(studentAnswers)
      .innerJoin(questions, eq(studentAnswers.questionId, questions.id))
      .where(eq(studentAnswers.attemptId, id));

    return {
      ...attempt,
      answers: answersWithQuestions.map(row => ({
        ...row.student_answers,
        question: row.questions
      }))
    };
  }

  async submitAnswer(answer: InsertStudentAnswer): Promise<StudentAnswer> {
    const [newAnswer] = await db.insert(studentAnswers).values(answer).returning();
    return newAnswer;
  }

  async getStudentAnswers(attemptId: string): Promise<(StudentAnswer & { question: Question })[]> {
    const result = await db
      .select()
      .from(studentAnswers)
      .innerJoin(questions, eq(studentAnswers.questionId, questions.id))
      .where(eq(studentAnswers.attemptId, attemptId));

    return result.map(row => ({
      ...row.student_answers,
      question: row.questions
    }));
  }

  async getStudentProgress(studentId: string, subjectId?: string): Promise<StudentProgress[]> {
    const conditions = [eq(studentProgress.studentId, studentId)];
    
    if (subjectId) {
      conditions.push(eq(studentProgress.subjectId, subjectId));
    }

    return await db.select().from(studentProgress)
      .where(and(...conditions));
  }

  async updateStudentProgress(progress: InsertStudentProgress): Promise<StudentProgress> {
    const existing = await db.select().from(studentProgress).where(
      and(
        eq(studentProgress.studentId, progress.studentId),
        eq(studentProgress.subjectId, progress.subjectId),
        progress.chapterId ? eq(studentProgress.chapterId, progress.chapterId) : sql`chapter_id IS NULL`,
        progress.learningObjectiveId ? eq(studentProgress.learningObjectiveId, progress.learningObjectiveId) : sql`learning_objective_id IS NULL`
      )
    );

    if (existing.length > 0) {
      const [updated] = await db.update(studentProgress).set({
        ...progress,
        updatedAt: sql`now()`
      }).where(eq(studentProgress.id, existing[0].id)).returning();
      return updated;
    } else {
      const [newProgress] = await db.insert(studentProgress).values(progress).returning();
      return newProgress;
    }
  }

  async getStudentStats(studentId: string): Promise<{
    totalQuizzes: number;
    completedQuizzes: number;
    averageScore: number;
    totalTimeSpent: number;
  }> {
    const attempts = await db.select().from(studentQuizAttempts).where(eq(studentQuizAttempts.studentId, studentId));
    
    const totalQuizzes = attempts.length;
    const completedQuizzes = attempts.filter(a => a.status === 'completed').length;
    const averageScore = completedQuizzes > 0 
      ? attempts.filter(a => a.status === 'completed').reduce((sum, a) => sum + (a.percentage || 0), 0) / completedQuizzes 
      : 0;
    const totalTimeSpent = attempts.reduce((sum, a) => sum + (a.timeSpent || 0), 0);

    return {
      totalQuizzes,
      completedQuizzes,
      averageScore,
      totalTimeSpent
    };
  }


  async getSubjectStats(subjectId: string): Promise<{
    totalQuestions: number;
    totalQuizzes: number;
    totalStudents: number;
    averagePerformance: number;
  }> {
    const totalQuestions = await db.select({ count: sql<number>`count(*)` }).from(questions).where(eq(questions.subjectId, subjectId));
    const totalQuizzes = await db.select({ count: sql<number>`count(*)` }).from(quizzes).where(eq(quizzes.subjectId, subjectId));
    
    // Get unique students who have taken quizzes in this subject
    const studentsResult = await db
      .select({ count: sql<number>`count(distinct ${studentQuizAttempts.studentId})` })
      .from(studentQuizAttempts)
      .innerJoin(quizzes, eq(studentQuizAttempts.quizId, quizzes.id))
      .where(eq(quizzes.subjectId, subjectId));

    // Calculate average performance
    const performanceResult = await db
      .select({ avg: sql<number>`avg(${studentQuizAttempts.percentage})` })
      .from(studentQuizAttempts)
      .innerJoin(quizzes, eq(studentQuizAttempts.quizId, quizzes.id))
      .where(and(
        eq(quizzes.subjectId, subjectId),
        eq(studentQuizAttempts.status, 'completed')
      ));

    return {
      totalQuestions: totalQuestions[0]?.count || 0,
      totalQuizzes: totalQuizzes[0]?.count || 0,
      totalStudents: studentsResult[0]?.count || 0,
      averagePerformance: performanceResult[0]?.avg || 0
    };
  }

  async getDashboardStats(): Promise<{
    totalQuestions: number;
    totalQuizzes: number;
    totalClasses: number;
    averagePerformance: number;
  }> {
    // Get total questions across all subjects
    const totalQuestions = await db
      .select({ count: sql<number>`count(*)` })
      .from(questions);

    // Get total quizzes across all subjects
    const totalQuizzes = await db
      .select({ count: sql<number>`count(*)` })
      .from(quizzes);

    // Get total number of classes
    const totalClasses = await db
      .select({ count: sql<number>`count(*)` })
      .from(classes)
      .where(eq(classes.isActive, true));

    // Calculate average performance across all completed attempts
    const performanceResult = await db
      .select({ avg: sql<number>`avg(${studentQuizAttempts.percentage})` })
      .from(studentQuizAttempts)
      .where(eq(studentQuizAttempts.status, 'completed'));

    return {
      totalQuestions: totalQuestions[0]?.count || 0,
      totalQuizzes: totalQuizzes[0]?.count || 0,
      totalClasses: totalClasses[0]?.count || 0,
      averagePerformance: performanceResult[0]?.avg || 0
    };
  }

  async getRecentActivities(): Promise<{
    id: string;
    type: string;
    message: string;
    time: Date;
    entityType: string;
    entityName: string;
  }[]> {
    // Get recent quiz completions
    const recentCompletions = await db
      .select({
        id: studentQuizAttempts.id,
        type: sql<string>`'completion'`,
        quizTitle: quizzes.title,
        studentName: users.name,
        completedAt: studentQuizAttempts.completedAt,
        entityType: sql<string>`'quiz'`,
        entityName: quizzes.title
      })
      .from(studentQuizAttempts)
      .innerJoin(quizzes, eq(studentQuizAttempts.quizId, quizzes.id))
      .innerJoin(users, eq(studentQuizAttempts.studentId, users.id))
      .where(and(
        eq(studentQuizAttempts.status, 'completed'),
        sql`${studentQuizAttempts.completedAt} IS NOT NULL`
      ))
      .orderBy(desc(studentQuizAttempts.completedAt))
      .limit(10);

    // Get recent quiz creations
    const recentQuizzes = await db
      .select({
        id: quizzes.id,
        type: sql<string>`'quiz_created'`,
        title: quizzes.title,
        createdAt: quizzes.createdAt,
        entityType: sql<string>`'quiz'`,
        entityName: quizzes.title
      })
      .from(quizzes)
      .orderBy(desc(quizzes.createdAt))
      .limit(5);

    // Combine and sort activities
    const activities = [
      ...recentCompletions.map(completion => ({
        id: completion.id,
        type: 'completion',
        message: `Quiz "${completion.quizTitle}" completed by ${completion.studentName}`,
        time: completion.completedAt || new Date(),
        entityType: completion.entityType,
        entityName: completion.entityName
      })),
      ...recentQuizzes.map(quiz => ({
        id: quiz.id,
        type: 'quiz_created',
        message: `New quiz "${quiz.title}" created`,
        time: quiz.createdAt || new Date(),
        entityType: quiz.entityType,
        entityName: quiz.entityName
      }))
    ];

    // Sort by time and take the 5 most recent
    return activities
      .sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime())
      .slice(0, 5);
  }

  async getLearningGaps(studentId: string, subjectId: string, originalQuizId?: string): Promise<{
    learningObjectiveId: string;
    objectiveName: string;
    masteryLevel: number;
    questionsAttempted: number;
    questionsCorrect: number;
    averageScore: number;
    gapDescription?: string;
    gapRecommendations?: string[];
    masteryThreshold: number;
    hasGap: boolean;
  }[]> {
    const result = await db
      .select({
        learningObjectiveId: learningObjectives.id,
        objectiveName: learningObjectives.name,
        gapDescription: learningObjectives.gapDescription,
        gapRecommendations: learningObjectives.gapRecommendations,
        masteryThreshold: learningObjectives.masteryThreshold,
        masteryLevel: sql<number>`coalesce(${studentProgress.masteryLevel}, 0)`,
        questionsAttempted: sql<number>`count(${studentAnswers.id})`,
        questionsCorrect: sql<number>`sum(case when ${studentAnswers.isCorrect} then 1 else 0 end)`,
        averageScore: sql<number>`avg(${studentAnswers.pointsEarned})`
      })
      .from(learningObjectives)
      .innerJoin(chapters, eq(learningObjectives.chapterId, chapters.id))
      .leftJoin(studentProgress, and(
        eq(studentProgress.studentId, studentId),
        eq(studentProgress.learningObjectiveId, learningObjectives.id)
      ))
      .leftJoin(questions, eq(questions.learningObjectiveId, learningObjectives.id))
      .leftJoin(studentQuizAttempts, and(
        eq(studentQuizAttempts.studentId, studentId),
        originalQuizId ? eq(studentQuizAttempts.quizId, originalQuizId) : sql`1=1`
      ))
      .leftJoin(studentAnswers, and(
        eq(studentAnswers.questionId, questions.id),
        eq(studentAnswers.attemptId, studentQuizAttempts.id)
      ))
      .where(eq(chapters.subjectId, subjectId))
      .groupBy(
        learningObjectives.id, 
        learningObjectives.name, 
        learningObjectives.gapDescription,
        learningObjectives.gapRecommendations,
        learningObjectives.masteryThreshold,
        studentProgress.masteryLevel
      );

    return result.map(row => {
      const questionsAttempted = row.questionsAttempted || 0;
      const questionsCorrect = row.questionsCorrect || 0;
      const actualPerformance = questionsAttempted > 0 ? (questionsCorrect / questionsAttempted) * 100 : 0;
      const threshold = row.masteryThreshold || 60;
      
      // Show gap if student has attempted questions and performance is below threshold
      // If filtering by specific quiz, only show gaps for students who actually attempted that quiz
      const hasGap = originalQuizId 
        ? (questionsAttempted >= 1 && actualPerformance < threshold)
        : ((questionsAttempted >= 1 && actualPerformance < threshold) || questionsAttempted === 0);
      
      return {
        learningObjectiveId: row.learningObjectiveId,
        objectiveName: row.objectiveName,
        masteryLevel: row.masteryLevel,
        questionsAttempted,
        questionsCorrect,
        averageScore: row.averageScore || 0,
        gapDescription: row.gapDescription,
        gapRecommendations: row.gapRecommendations,
        masteryThreshold: threshold,
        hasGap
      };
    });
  }

  // Class management methods
  async getAllClasses(): Promise<any[]> {
    // First get all classes with basic info
    const classesWithBasicInfo = await db
      .select({
        id: classes.id,
        name: classes.name,
        description: classes.description,
        teacherId: classes.teacherId,
        subjectId: classes.subjectId,
        academicYear: classes.academicYear,
        isActive: classes.isActive,
        createdAt: classes.createdAt,
        teacher: {
          id: users.id,
          name: users.name,
          email: users.email,
          role: users.role
        },
        subject: {
          id: subjects.id,
          name: subjects.name
        }
      })
      .from(classes)
      .innerJoin(users, eq(classes.teacherId, users.id))
      .innerJoin(subjects, eq(classes.subjectId, subjects.id))
      .orderBy(desc(classes.createdAt));

    // Then get enrollment counts for each class
    const classesWithEnrollmentCount = await Promise.all(
      classesWithBasicInfo.map(async (classItem) => {
        const enrollmentCount = await db
          .select({ count: sql<number>`count(*)` })
          .from(classEnrollments)
          .where(and(
            eq(classEnrollments.classId, classItem.id),
            eq(classEnrollments.isActive, true)
          ));
        
        return {
          ...classItem,
          enrollmentCount: enrollmentCount[0]?.count || 0
        };
      })
    );

    return classesWithEnrollmentCount;
  }

  async getClassesByTeacher(teacherId: string): Promise<Class[]> {
    return await db.select().from(classes).where(eq(classes.teacherId, teacherId)).orderBy(desc(classes.createdAt));
  }

  async getClass(id: string): Promise<Class | undefined> {
    const [classItem] = await db.select().from(classes).where(eq(classes.id, id));
    return classItem || undefined;
  }

  async createClass(classData: InsertClass): Promise<Class> {
    const [newClass] = await db.insert(classes).values(classData).returning();
    return newClass;
  }

  async updateClass(id: string, classData: Partial<Class>): Promise<Class> {
    const [updated] = await db.update(classes).set(classData).where(eq(classes.id, id)).returning();
    return updated;
  }

  async deleteClass(id: string): Promise<void> {
    // Delete enrollments first
    await db.delete(classEnrollments).where(eq(classEnrollments.classId, id));
    // Delete class
    await db.delete(classes).where(eq(classes.id, id));
  }


  // Student management methods
  async getStudents(): Promise<Array<User & { enrollments: Array<{ class: Class & { subject: Subject } }> }>> {
    const students = await db.select()
      .from(users)
      .where(eq(users.role, "student"))
      .orderBy(asc(users.name));

    // Get enrollments for each student
    const studentsWithEnrollments = await Promise.all(
      students.map(async (student) => {
        const enrollments = await db.select({
          class: classes,
          subject: subjects,
        })
        .from(classEnrollments)
        .innerJoin(classes, eq(classEnrollments.classId, classes.id))
        .innerJoin(subjects, eq(classes.subjectId, subjects.id))
        .where(and(
          eq(classEnrollments.studentId, student.id),
          eq(classEnrollments.isActive, true)
        ));

        return {
          ...student,
          enrollments: enrollments.map(e => ({
            class: { ...e.class, subject: e.subject }
          }))
        };
      })
    );

    return studentsWithEnrollments;
  }

  async createStudent(studentData: InsertUser & { classId?: string }): Promise<User> {
    const { classId, ...userData } = studentData;
    const [newStudent] = await db.insert(users).values({
      ...userData,
      role: "student",
    }).returning();
    
    // If classId is provided, automatically enroll the student
    if (classId) {
      await this.enrollStudent(classId, newStudent.id);
    }
    
    return newStudent;
  }

  async updateStudent(id: string, studentData: Partial<InsertUser>): Promise<User> {
    // Explicitly handle nullable fields to ensure they're properly set to NULL in database
    const updateFields: any = {};
    
    // Copy all provided fields
    Object.keys(studentData).forEach(key => {
      const value = studentData[key as keyof typeof studentData];
      updateFields[key] = value;
    });
    
    const [updated] = await db.update(users).set(updateFields).where(eq(users.id, id)).returning();
    return updated;
  }

  async deleteStudent(id: string): Promise<void> {
    // Delete enrollments first
    await db.delete(classEnrollments).where(eq(classEnrollments.studentId, id));
    // Delete student
    await db.delete(users).where(eq(users.id, id));
  }

  // Class enrollment methods
  async getClassEnrollments(classId: string): Promise<{ id: string; student: User; enrolledAt: Date }[]> {
    const enrollments = await db.select({
      id: classEnrollments.id,
      student: users,
      enrolledAt: classEnrollments.enrolledAt,
    })
    .from(classEnrollments)
    .innerJoin(users, eq(classEnrollments.studentId, users.id))
    .where(and(eq(classEnrollments.classId, classId), eq(classEnrollments.isActive, true)))
    .orderBy(asc(users.name));

    return enrollments;
  }

  async enrollStudent(classId: string, studentId: string): Promise<ClassEnrollment> {
    const [enrollment] = await db.insert(classEnrollments).values({
      classId,
      studentId,
    }).returning();
    return enrollment;
  }

  async unenrollStudent(classId: string, studentId: string): Promise<void> {
    await db.update(classEnrollments)
      .set({ isActive: false })
      .where(and(eq(classEnrollments.classId, classId), eq(classEnrollments.studentId, studentId)));
  }

  async getStudentsByClass(classId: string): Promise<User[]> {
    const students = await db.select({
      student: users,
    })
    .from(classEnrollments)
    .innerJoin(users, eq(classEnrollments.studentId, users.id))
    .where(and(eq(classEnrollments.classId, classId), eq(classEnrollments.isActive, true)))
    .orderBy(asc(users.name));

    return students.map(s => s.student);
  }

  // Individual student quiz assignment methods
  async assignQuizToStudent(quizId: string, studentId: string): Promise<StudentQuizAssignment> {
    const [assignment] = await db.insert(studentQuizAssignments).values({
      quizId,
      studentId,
    }).returning();
    return assignment;
  }

  async assignQuizToStudents(quizId: string, studentIds: string[]): Promise<StudentQuizAssignment[]> {
    if (studentIds.length === 0) return [];
    
    const assignments = await db.insert(studentQuizAssignments).values(
      studentIds.map(studentId => ({
        quizId,
        studentId,
      }))
    ).returning();
    return assignments;
  }

  async getStudentsAssignedToQuiz(quizId: string): Promise<User[]> {
    const assignedStudents = await db.select({
      student: users,
    })
    .from(studentQuizAssignments)
    .innerJoin(users, eq(studentQuizAssignments.studentId, users.id))
    .where(and(eq(studentQuizAssignments.quizId, quizId), eq(studentQuizAssignments.isActive, true)))
    .orderBy(asc(users.name));

    return assignedStudents.map(s => s.student);
  }

  async getQuizzesAssignedToStudent(studentId: string): Promise<Quiz[]> {
    const assignedQuizzes = await db.select({
      quiz: quizzes,
    })
    .from(studentQuizAssignments)
    .innerJoin(quizzes, eq(studentQuizAssignments.quizId, quizzes.id))
    .where(and(eq(studentQuizAssignments.studentId, studentId), eq(studentQuizAssignments.isActive, true)))
    .orderBy(desc(quizzes.createdAt));

    return assignedQuizzes.map(q => q.quiz);
  }

  async unassignQuizFromStudent(quizId: string, studentId: string): Promise<void> {
    await db.update(studentQuizAssignments)
      .set({ isActive: false })
      .where(and(eq(studentQuizAssignments.quizId, quizId), eq(studentQuizAssignments.studentId, studentId)));
  }

  // Student Performance Analytics methods
  async getStudentPerformance(studentId: string, classId?: string): Promise<{
    studentId: string;
    studentName: string;
    className: string;
    subject: string;
    lastAssessment: string;
    quizzesTaken: number;
    overallScore: number;
    improvement: number;
    quizAttempts: any[];
    strengths: any[];
    learningGaps: any[];
  }> {
    // Get student info
    const student = await this.getUser(studentId);
    if (!student) {
      throw new Error('Student not found');
    }

    // Get student's class (if classId provided, verify student is in that class)
    let studentClass;
    if (classId) {
      const classStudents = await this.getStudentsByClass(classId);
      const isInClass = classStudents.some(s => s.id === studentId);
      if (!isInClass) {
        throw new Error('Student not found in specified class');
      }
      studentClass = await this.getClass(classId);
    } else {
      // Get first class the student is in
      const allClasses = await this.getAllClasses();
      for (const cls of allClasses) {
        const classStudents = await this.getStudentsByClass(cls.id);
        if (classStudents.some(s => s.id === studentId)) {
          studentClass = cls;
          break;
        }
      }
    }

    if (!studentClass) {
      throw new Error('Student not enrolled in any class');
    }

    // Get all student's quiz attempts
    const studentAttempts = await db.select({
      attempt: studentQuizAttempts,
      quiz: quizzes,
    })
    .from(studentQuizAttempts)
    .innerJoin(quizzes, eq(studentQuizAttempts.quizId, quizzes.id))
    .where(and(
      eq(studentQuizAttempts.studentId, studentId),
      eq(studentQuizAttempts.status, 'completed')
    ))
    .orderBy(desc(studentQuizAttempts.completedAt));

    const quizzesTaken = studentAttempts.length;
    const overallScore = studentAttempts.length > 0 
      ? Math.round(studentAttempts.reduce((sum, sa) => sum + (sa.attempt.percentage || 0), 0) / studentAttempts.length)
      : 0;

    // Calculate improvement (recent vs older attempts)
    let improvement = 0;
    if (studentAttempts.length >= 2) {
      const sortedAttempts = [...studentAttempts].sort((a, b) => 
        (a.attempt.completedAt?.getTime() || Date.now()) - (b.attempt.completedAt?.getTime() || Date.now())
      );
      
      const midpoint = Math.floor(sortedAttempts.length / 2);
      const recentAttempts = sortedAttempts.slice(midpoint);
      const olderAttempts = sortedAttempts.slice(0, midpoint);
      
      const recentAvg = recentAttempts.reduce((sum, sa) => sum + (sa.attempt.percentage || 0), 0) / recentAttempts.length;
      const olderAvg = olderAttempts.reduce((sum, sa) => sum + (sa.attempt.percentage || 0), 0) / olderAttempts.length;
      
      improvement = Math.round(recentAvg - olderAvg);
    }

    const lastAssessment = studentAttempts.length > 0 
      ? studentAttempts[0].attempt.completedAt?.toISOString() || ''
      : '';

    // Get detailed quiz attempts with class averages AND remedial quiz data
    const quizAttemptsDetailed = await Promise.all(
      studentAttempts.map(async (sa) => {
        // Get class average for this quiz
        const classAttempts = await db.select({
          attempt: studentQuizAttempts,
        })
        .from(studentQuizAttempts)
        .innerJoin(users, eq(studentQuizAttempts.studentId, users.id))
        .innerJoin(classEnrollments, eq(users.id, classEnrollments.studentId))
        .where(and(
          eq(studentQuizAttempts.quizId, sa.quiz.id),
          eq(classEnrollments.classId, studentClass.id),
          eq(studentQuizAttempts.status, 'completed')
        ));

        const classAverageScore = classAttempts.length > 0
          ? Math.round(classAttempts.reduce((sum, ca) => sum + (ca.attempt.percentage || 0), 0) / classAttempts.length)
          : 0;

        // Calculate time taken (assuming we have start/end times)
        let timeTaken = 'N/A';
        if (sa.attempt.startedAt && sa.attempt.completedAt) {
          const timeDiff = sa.attempt.completedAt.getTime() - sa.attempt.startedAt.getTime();
          const minutes = Math.round(timeDiff / (1000 * 60));
          timeTaken = `${minutes} min`;
        }

        // Get remedial quiz attempts for this original quiz (only if this is not already a remedial quiz)
        let remedialQuizzes: any[] = [];
        if (!sa.quiz.isRemedial) {
          const remedialAttempts = await db.select({
            attempt: studentQuizAttempts,
            quiz: quizzes,
          })
          .from(studentQuizAttempts)
          .innerJoin(quizzes, eq(studentQuizAttempts.quizId, quizzes.id))
          .where(and(
            eq(studentQuizAttempts.studentId, studentId),
            eq(quizzes.originalQuizId, sa.quiz.id),
            eq(quizzes.isRemedial, true),
            eq(studentQuizAttempts.status, 'completed')
          ))
          .orderBy(desc(studentQuizAttempts.completedAt));

          // Process remedial quiz attempts
          remedialQuizzes = remedialAttempts.map(ra => {
            let remedialTimeTaken = 'N/A';
            if (ra.attempt.startedAt && ra.attempt.completedAt) {
              const timeDiff = ra.attempt.completedAt.getTime() - ra.attempt.startedAt.getTime();
              const minutes = Math.round(timeDiff / (1000 * 60));
              remedialTimeTaken = `${minutes} min`;
            }

            return {
              quizId: ra.quiz.id,
              quizName: ra.quiz.title,
              dateCompleted: ra.attempt.completedAt?.toISOString() || '',
              timeTaken: remedialTimeTaken,
              score: ra.attempt.percentage || 0
            };
          });
        }

        // Analyze learning gap closure if remedial quizzes exist
        let gapClosureStatus = null;
        let gapClosureComment = null;
        
        if (remedialQuizzes.length > 0) {
          const originalScore = sa.attempt.percentage || 0;
          const bestRemedialScore = Math.max(...remedialQuizzes.map(rq => rq.score));
          const improvement = bestRemedialScore - originalScore;
          
          if (improvement >= 10) {
            gapClosureStatus = 'learning_gaps_closed';
            gapClosureComment = 'Learning gaps closed! Excellent progress shown through remedial assessments.';
          } else {
            gapClosureStatus = 'needs_improvement';
            gapClosureComment = 'Needs improvement. Additional practice and targeted support recommended.';
          }
        }

        return {
          quizId: sa.quiz.id,
          quizName: sa.quiz.title,
          dateAssigned: sa.quiz.createdAt?.toISOString() || '',
          dateCompleted: sa.attempt.completedAt?.toISOString() || '',
          timeTaken,
          score: sa.attempt.percentage || 0,
          classAverageScore,
          remedialQuizzes: remedialQuizzes,
          gapClosureStatus,
          gapClosureComment
        };
      })
    );

    // Calculate chapter-based performance from question-level data
    const chapterPerformance = new Map<string, { 
      chapterId: string; 
      chapterName: string; 
      correctAnswers: number;
      totalQuestions: number;
    }>();

    // Get all student answers with chapter info
    for (const studentAttempt of studentAttempts) {
      const answers = await db.select({
        answer: studentAnswers,
        question: questions,
        chapter: chapters,
        learningObjective: learningObjectives,
      })
      .from(studentAnswers)
      .innerJoin(questions, eq(studentAnswers.questionId, questions.id))
      .innerJoin(learningObjectives, eq(questions.learningObjectiveId, learningObjectives.id))
      .innerJoin(chapters, eq(learningObjectives.chapterId, chapters.id))
      .where(eq(studentAnswers.attemptId, studentAttempt.attempt.id));

      for (const answer of answers) {
        const chapterId = answer.chapter.id;
        const chapterName = answer.chapter.name;
        
        if (!chapterPerformance.has(chapterId)) {
          chapterPerformance.set(chapterId, {
            chapterId,
            chapterName,
            correctAnswers: 0,
            totalQuestions: 0
          });
        }
        
        const perf = chapterPerformance.get(chapterId)!;
        perf.totalQuestions++;
        if (answer.answer.isCorrect) {
          perf.correctAnswers++;
        }
      }
    }

    // Calculate strengths (chapters with >65% average)
    const strengths = Array.from(chapterPerformance.values())
      .map(perf => ({
        chapterId: perf.chapterId,
        chapterName: perf.chapterName,
        averageScore: perf.totalQuestions > 0 
          ? Math.round((perf.correctAnswers / perf.totalQuestions) * 100)
          : 0,
        questionCount: perf.totalQuestions
      }))
      .filter(chapter => chapter.averageScore > 65);

    // Calculate learning gaps (chapters with <40% average)
    const gaps = Array.from(chapterPerformance.values())
      .map(perf => ({
        chapterId: perf.chapterId,
        chapterName: perf.chapterName,
        averageScore: perf.totalQuestions > 0 
          ? Math.round((perf.correctAnswers / perf.totalQuestions) * 100)
          : 0,
        questionCount: perf.totalQuestions
      }))
      .filter(chapter => chapter.averageScore < 40);

    // Get learning objectives for gaps
    const gapsWithObjectives = await Promise.all(
      gaps.map(async (gap) => {
        // Get ALL learning objectives for this chapter, not just tested ones
        const allObjectives = await db.select({
          id: learningObjectives.id,
          name: learningObjectives.name,
        })
        .from(learningObjectives)
        .where(eq(learningObjectives.chapterId, gap.chapterId));

        const objectivePerformance = new Map<string, {
          objectiveId: string;
          objectiveName: string;
          correctAnswers: number;
          totalQuestions: number;
        }>();

        // Initialize all objectives with zero performance
        for (const objective of allObjectives) {
          objectivePerformance.set(objective.id, {
            objectiveId: objective.id,
            objectiveName: objective.name,
            correctAnswers: 0,
            totalQuestions: 0
          });
        }

        // Get all student answers for this chapter
        for (const studentAttempt of studentAttempts) {
          const answers = await db.select({
            answer: studentAnswers,
            question: questions,
            learningObjective: learningObjectives,
          })
          .from(studentAnswers)
          .innerJoin(questions, eq(studentAnswers.questionId, questions.id))
          .innerJoin(learningObjectives, eq(questions.learningObjectiveId, learningObjectives.id))
          .where(and(
            eq(studentAnswers.attemptId, studentAttempt.attempt.id),
            eq(learningObjectives.chapterId, gap.chapterId)
          ));

          for (const answer of answers) {
            const objectiveId = answer.learningObjective.id;
            
            if (objectivePerformance.has(objectiveId)) {
              const objPerf = objectivePerformance.get(objectiveId)!;
              objPerf.totalQuestions++;
              if (answer.answer.isCorrect) {
                objPerf.correctAnswers++;
              }
            }
          }
        }

        const objectives = Array.from(objectivePerformance.values()).map(objPerf => ({
          objectiveId: objPerf.objectiveId,
          objectiveName: objPerf.objectiveName,
          averageScore: objPerf.totalQuestions > 0 
            ? Math.round((objPerf.correctAnswers / objPerf.totalQuestions) * 100)
            : null,
          questionCount: objPerf.totalQuestions,
          status: objPerf.totalQuestions === 0 ? 'Not Tested' : `${Math.round((objPerf.correctAnswers / objPerf.totalQuestions) * 100)}%`
        }));

        return {
          ...gap,
          objectives
        };
      })
    );

    return {
      studentId,
      studentName: student.name || `${student.firstName || ''} ${student.lastName || ''}`.trim() || student.email || 'Unknown',
      className: studentClass.name,
      subject: 'Physics', // Assuming Physics from the curriculum
      lastAssessment,
      quizzesTaken,
      overallScore,
      improvement,
      quizAttempts: quizAttemptsDetailed,
      strengths,
      learningGaps: gapsWithObjectives
    };
  }

  // Class Performance Analytics methods
  async getClassPerformance(classId: string): Promise<{
    classId: string;
    className: string;
    lastAssessment: string;
    quizzesTaken: number;
    overallScore: number;
    improvement: number;
    quizAttempts: any[];
    strengths: any[];
    learningGaps: any[];
  }> {
    // Get class info
    const classInfo = await this.getClass(classId);
    if (!classInfo) {
      throw new Error('Class not found');
    }

    // Get all quizzes for this class
    const classQuizzes = await db.select().from(quizzes).where(eq(quizzes.classId, classId));
    
    // Get all attempts for this class with question-level chapter data
    const attempts = await db.select({
      attempt: studentQuizAttempts,
      quiz: quizzes,
      student: users,
      answer: studentAnswers,
      question: questions,
      learningObjective: learningObjectives,
      chapter: chapters,
    })
    .from(studentQuizAttempts)
    .innerJoin(quizzes, eq(studentQuizAttempts.quizId, quizzes.id))
    .innerJoin(users, eq(studentQuizAttempts.studentId, users.id))
    .innerJoin(studentAnswers, eq(studentAnswers.attemptId, studentQuizAttempts.id))
    .innerJoin(questions, eq(studentAnswers.questionId, questions.id))
    .innerJoin(learningObjectives, eq(questions.learningObjectiveId, learningObjectives.id))
    .innerJoin(chapters, eq(learningObjectives.chapterId, chapters.id))
    .where(and(
      eq(quizzes.classId, classId),
      eq(studentQuizAttempts.status, 'completed')
    ));

    // Calculate basic metrics
    const completedAttempts = attempts.map(a => a.attempt);
    const quizzesTaken = new Set(completedAttempts.map(a => a.quizId)).size;
    const overallScore = completedAttempts.length > 0 
      ? Math.round(completedAttempts.reduce((sum, attempt) => sum + (attempt.percentage || 0), 0) / completedAttempts.length)
      : 0;

    // Calculate improvement (last 3 vs previous attempts)
    const sortedAttempts = completedAttempts.sort((a, b) => 
      new Date(a.completedAt || '').getTime() - new Date(b.completedAt || '').getTime()
    );
    let improvement = 0;
    if (sortedAttempts.length >= 6) {
      const recent = sortedAttempts.slice(-3);
      const older = sortedAttempts.slice(0, -3);
      const recentAvg = recent.reduce((sum, attempt) => sum + (attempt.percentage || 0), 0) / recent.length;
      const olderAvg = older.reduce((sum, attempt) => sum + (attempt.percentage || 0), 0) / older.length;
      improvement = Math.round(recentAvg - olderAvg);
    }

    // Get last assessment date
    const lastAssessment = sortedAttempts.length > 0 
      ? sortedAttempts[sortedAttempts.length - 1].completedAt?.toISOString() || ''
      : '';

    // Get quiz attempts overview for the class
    const quizAttemptsOverview = await Promise.all(
      classQuizzes.map(async (quiz) => {
        const quizAttempts = await db.select({
          attempt: studentQuizAttempts,
          student: users,
        })
        .from(studentQuizAttempts)
        .innerJoin(users, eq(studentQuizAttempts.studentId, users.id))
        .where(and(
          eq(studentQuizAttempts.quizId, quiz.id),
          eq(studentQuizAttempts.status, 'completed')
        ));

        // Get total students in class
        const totalStudents = await this.getStudentsByClass(classId);
        const submissionCount = quizAttempts.length;
        const averageScore = quizAttempts.length > 0 
          ? Math.round(quizAttempts.reduce((sum, qa) => sum + (qa.attempt.percentage || 0), 0) / quizAttempts.length)
          : 0;

        return {
          quizId: quiz.id,
          quizName: quiz.title,
          dateAssigned: quiz.createdAt?.toISOString() || '',
          submissionCount,
          totalStudents: totalStudents.length,
          averageScore
        };
      })
    );

    // Sort by date assigned (latest first)
    quizAttemptsOverview.sort((a, b) => 
      new Date(b.dateAssigned).getTime() - new Date(a.dateAssigned).getTime()
    );

    // Calculate chapter-based performance from question-level data
    const chapterPerformance = new Map<string, { 
      chapterId: string; 
      chapterName: string; 
      correctAnswers: number;
      totalQuestions: number;
      quizCount: number; 
    }>();

    attempts.forEach(({ answer, chapter, quiz }) => {
      const key = chapter.id;
      if (!chapterPerformance.has(key)) {
        chapterPerformance.set(key, {
          chapterId: chapter.id,
          chapterName: chapter.name,
          correctAnswers: 0,
          totalQuestions: 0,
          quizCount: 0
        });
      }
      const perf = chapterPerformance.get(key)!;
      if (answer.isCorrect) {
        perf.correctAnswers++;
      }
      perf.totalQuestions++;
      perf.quizCount = new Set(attempts
        .filter(a => a.chapter.id === chapter.id)
        .map(a => a.quiz.id)
      ).size;
    });

    // Calculate strengths (>65% average)
    const strengths = Array.from(chapterPerformance.values())
      .map(perf => ({
        chapterId: perf.chapterId,
        chapterName: perf.chapterName,
        averageScore: Math.round((perf.correctAnswers / perf.totalQuestions) * 100),
        quizCount: perf.quizCount
      }))
      .filter(perf => perf.averageScore > 65)
      .sort((a, b) => b.averageScore - a.averageScore);

    // Calculate learning gaps (<40% average) with objectives
    const learningGaps = Array.from(chapterPerformance.values())
      .map(perf => ({
        chapterId: perf.chapterId,
        chapterName: perf.chapterName,
        averageScore: Math.round((perf.correctAnswers / perf.totalQuestions) * 100),
        quizCount: perf.quizCount
      }))
      .filter(perf => perf.averageScore < 40);

    // Get learning objectives for gaps
    const gapsWithObjectives = await Promise.all(
      learningGaps.map(async (gap) => {
        const objectives = await db.select()
          .from(learningObjectives)
          .where(eq(learningObjectives.chapterId, gap.chapterId));

        // Calculate objective performance from attempts data
        const objectiveGaps = objectives.map((objective) => {
          const objectiveAttempts = attempts.filter(a => 
            a.learningObjective.id === objective.id
          );
          
          if (objectiveAttempts.length === 0) {
            return {
              objectiveId: objective.id,
              objectiveName: objective.name,
              averageScore: null,
              questionCount: 0,
              status: 'not attempted'
            };
          }

          const correctAnswers = objectiveAttempts.filter(a => a.answer.isCorrect).length;
          const totalQuestions = objectiveAttempts.length;
          const averageScore = Math.round((correctAnswers / totalQuestions) * 100);

          return {
            objectiveId: objective.id,
            objectiveName: objective.name,
            averageScore,
            questionCount: totalQuestions,
            status: 'attempted'
          };
        });

        return {
          ...gap,
          objectives: objectiveGaps
        };
      })
    );

    return {
      classId,
      className: classInfo.name,
      lastAssessment,
      quizzesTaken,
      overallScore,
      improvement,
      quizAttempts: quizAttemptsOverview,
      strengths,
      learningGaps: gapsWithObjectives
    };
  }
  // Student Performance Reporting operations
  async getClassStudents(classId: string): Promise<(User & { enrolledAt: Date })[]> {
    const enrollments = await db
      .select({
        id: users.id,
        email: users.email,
        password: users.password,
        role: users.role,
        name: users.name,
        createdAt: users.createdAt,
        firstName: users.firstName,
        lastName: users.lastName,
        profileImageUrl: users.profileImageUrl,
        parentEmail: users.parentEmail,
        parentPhone: users.parentPhone,
        updatedAt: users.updatedAt,
        enrolledAt: classEnrollments.enrolledAt
      })
      .from(classEnrollments)
      .innerJoin(users, eq(classEnrollments.studentId, users.id))
      .where(and(
        eq(classEnrollments.classId, classId),
        eq(classEnrollments.isActive, true),
        eq(users.role, "student")
      ));

    return enrollments.map(enrollment => ({
      ...enrollment,
      enrolledAt: enrollment.enrolledAt || new Date()
    }));
  }

  async getStudentByEmailInClass(classId: string, email: string): Promise<User | null> {
    // Normalize email input - trim whitespace and convert to lowercase for case-insensitive matching
    const normalizedEmail = email.trim().toLowerCase();
    
    const [student] = await db
      .select({
        id: users.id,
        email: users.email,
        password: users.password,
        role: users.role,
        name: users.name,
        createdAt: users.createdAt,
        firstName: users.firstName,
        lastName: users.lastName,
        profileImageUrl: users.profileImageUrl,
        parentEmail: users.parentEmail,
        parentPhone: users.parentPhone,
        updatedAt: users.updatedAt,
      })
      .from(classEnrollments)
      .innerJoin(users, eq(classEnrollments.studentId, users.id))
      .where(and(
        eq(classEnrollments.classId, classId),
        eq(classEnrollments.isActive, true),
        eq(users.role, "student"),
        sql`LOWER(${users.email}) = ${normalizedEmail}`
      ));

    return student || null;
  }

  async getStudentPerformanceReport(studentId: string, classId: string, quizId?: string): Promise<any> {
    // Get student info
    const student = await this.getUser(studentId);
    if (!student) return null;

    // Get class info
    const classInfo = await this.getClass(classId);
    if (!classInfo) return null;

    // Build query conditions
    const whereConditions = [
      eq(studentQuizAttempts.studentId, studentId),
      eq(quizzes.classId, classId),
      eq(studentQuizAttempts.status, "completed")
    ];

    // Add quiz filter if specified
    if (quizId) {
      whereConditions.push(eq(quizzes.id, quizId));
    }

    // Get student's quiz attempts for quizzes assigned to this class
    const quizAttempts = await db
      .select({
        quizId: quizzes.id,
        quizName: quizzes.title,
        attemptId: studentQuizAttempts.id,
        startedAt: studentQuizAttempts.startedAt,
        completedAt: studentQuizAttempts.completedAt,
        totalScore: studentQuizAttempts.totalScore,
        totalPoints: studentQuizAttempts.totalPoints,
        percentage: studentQuizAttempts.percentage,
        timeSpent: studentQuizAttempts.timeSpent,
        subjectName: sql<string>`COALESCE(${subjects.name}, 'Unknown Subject')`
      })
      .from(studentQuizAttempts)
      .innerJoin(quizzes, eq(studentQuizAttempts.quizId, quizzes.id))
      .leftJoin(subjects, eq(quizzes.subjectId, subjects.id))
      .where(and(...whereConditions))
      .orderBy(desc(studentQuizAttempts.completedAt));

    // Get real class averages and detailed learning objective data + linked remedial quiz results
    const quizReports = await Promise.all(
      quizAttempts.map(async (attempt) => {
        // Calculate actual class average for this quiz
        const classAvgResult = await db
          .select({
            averagePercentage: sql<number>`AVG(${studentQuizAttempts.percentage})`
          })
          .from(studentQuizAttempts)
          .innerJoin(classEnrollments, eq(studentQuizAttempts.studentId, classEnrollments.studentId))
          .where(and(
            eq(studentQuizAttempts.quizId, attempt.quizId),
            eq(classEnrollments.classId, classId),
            eq(studentQuizAttempts.status, "completed")
          ));

        // Get detailed learning objective performance for this quiz
        const objectivePerformance = await db
          .select({
            objectiveId: sql<string | null>`${learningObjectives.id}`,
            objectiveName: sql<string>`COALESCE(${learningObjectives.name}, 'Unknown Objective')`,
            chapterId: sql<string | null>`${chapters.id}`,
            chapterName: sql<string>`COALESCE(${chapters.name}, 'Unknown Chapter')`,
            questionId: questions.id,
            isCorrect: studentAnswers.isCorrect,
            pointsEarned: studentAnswers.pointsEarned,
            totalPoints: questions.points
          })
          .from(studentAnswers)
          .innerJoin(questions, eq(studentAnswers.questionId, questions.id))
          .leftJoin(learningObjectives, eq(questions.learningObjectiveId, learningObjectives.id))
          .leftJoin(chapters, eq(learningObjectives.chapterId, chapters.id))
          .innerJoin(quizQuestions, eq(questions.id, quizQuestions.questionId))
          .where(and(
            eq(studentAnswers.attemptId, attempt.attemptId),
            eq(quizQuestions.quizId, attempt.quizId)
          ));

        // Group by chapters and learning objectives
        const chapterMap = new Map();
        
        objectivePerformance.forEach(row => {
          if (!row.chapterId || !row.objectiveId || row.chapterId === null || row.objectiveId === null) return;

          if (!chapterMap.has(row.chapterId)) {
            chapterMap.set(row.chapterId, {
              chapterId: row.chapterId,
              chapterName: row.chapterName,
              learningObjectives: new Map()
            });
          }

          const chapter = chapterMap.get(row.chapterId);
          if (!chapter.learningObjectives.has(row.objectiveId)) {
            chapter.learningObjectives.set(row.objectiveId, {
              objectiveId: row.objectiveId,
              objectiveName: row.objectiveName,
              questions: [],
              totalQuestions: 0,
              correctAnswers: 0,
              totalPoints: 0,
              earnedPoints: 0
            });
          }

          const objective = chapter.learningObjectives.get(row.objectiveId);
          objective.totalQuestions++;
          objective.totalPoints += row.totalPoints || 0;
          objective.earnedPoints += row.pointsEarned || 0;
          if (row.isCorrect) {
            objective.correctAnswers++;
          }
        });

        // Convert maps to arrays and calculate scores
        const chapterResults = Array.from(chapterMap.values()).map(chapter => ({
          chapterId: chapter.chapterId,
          chapterName: chapter.chapterName,
          learningObjectives: Array.from(chapter.learningObjectives.values()).map((obj: any) => ({
            objectiveId: obj.objectiveId,
            objectiveName: obj.objectiveName,
            averageScore: obj.totalQuestions > 0 ? Math.round((obj.correctAnswers / obj.totalQuestions) * 1000) / 10 : 0,
            totalQuestions: obj.totalQuestions,
            correctAnswers: obj.correctAnswers
          }))
        }));

        // Calculate actual total points from quiz questions
        const quizTotalPoints = await db
          .select({
            totalPoints: sql<number>`SUM(${questions.points})`
          })
          .from(quizQuestions)
          .innerJoin(questions, eq(quizQuestions.questionId, questions.id))
          .where(eq(quizQuestions.quizId, attempt.quizId));

        const actualTotalPoints = Number(quizTotalPoints[0]?.totalPoints) || attempt.totalPoints || 0;

        // NEW: Get linked remedial quiz results for this student and original quiz
        console.log("[DEBUG] Q1: About to call getRemedialQuizResults for quizId:", attempt.quizId);
        const remedialQuizResults = await this.getRemedialQuizResults(studentId, attempt.quizId);
        console.log("[DEBUG] Q1: Successfully got remedial quiz results, count:", remedialQuizResults.length);

        return {
          quizId: attempt.quizId,
          quizName: attempt.quizName,
          dateAssigned: attempt.startedAt?.toISOString() || new Date().toISOString(),
          dateCompleted: attempt.completedAt?.toISOString() || new Date().toISOString(),
          timeTaken: attempt.timeSpent || 0,
          studentScore: attempt.totalScore || 0,
          totalPoints: actualTotalPoints,
          studentPercentage: Math.round((attempt.percentage || 0) * 10) / 10,
          classAveragePercentage: Math.round((classAvgResult[0]?.averagePercentage || 0) * 10) / 10,
          chapters: chapterResults,
          remedialQuizzes: remedialQuizResults
        };
      })
    );

    return {
      studentId,
      studentName: student.name,
      className: classInfo.name,
      subject: quizAttempts[0]?.subjectName || "Unknown",
      quizzes: quizReports
    };
  }

  async getRemedialQuizResults(studentId: string, originalQuizId: string): Promise<any[]> {
    console.log('[RQR v3] enter');
    // First, get the student's learning gaps from the original quiz to filter relevant remedials
    const originalPerformance = await this.getOriginalQuizObjectivePerformance(studentId, originalQuizId);
    console.log(`[RQR v3] perfLen=${originalPerformance.length}`);
    
    // Flatten the nested chapter/objective structure
    const flatObjectives = originalPerformance.flatMap(chapter => 
      chapter.learningObjectives || []
    );
    
    console.log(`[RQR v3] flatObjectives.length=${flatObjectives.length}`);
    
    const gapObjectiveIds = new Set(
      flatObjectives
        .filter(obj => {
          // Use averageScore field (which is the percentage) and check if below 60%
          const score = obj.averageScore ?? 0;
          const hasGap = obj.totalQuestions > 0 && score < 60;
          console.log(`[DEBUG] Objective ${obj.objectiveId}: score=${score}, totalQuestions=${obj.totalQuestions}, hasGap=${hasGap}`);
          return hasGap;
        })
        .map(obj => obj.objectiveId)
        .filter(id => id) // Filter out null/undefined IDs
    );

    console.log(`[RQR v3] gaps=${gapObjectiveIds.size}`);

    // Find remedial quizzes assigned to this student and linked to the original quiz
    const remedialQuizzes = await db
      .select({
        quizId: quizzes.id,
        quizName: quizzes.title,
        attemptId: studentQuizAttempts.id,
        startedAt: studentQuizAttempts.startedAt,
        completedAt: studentQuizAttempts.completedAt,
        totalScore: studentQuizAttempts.totalScore,
        totalPoints: studentQuizAttempts.totalPoints,
        percentage: studentQuizAttempts.percentage,
        timeSpent: studentQuizAttempts.timeSpent,
        status: studentQuizAttempts.status
      })
      .from(quizzes)
      .innerJoin(studentQuizAssignments, and(
        eq(studentQuizAssignments.quizId, quizzes.id),
        eq(studentQuizAssignments.studentId, studentId),
        eq(studentQuizAssignments.isActive, true)
      ))
      .leftJoin(studentQuizAttempts, and(
        eq(studentQuizAttempts.quizId, quizzes.id),
        eq(studentQuizAttempts.studentId, studentId)
      ))
      .where(and(
        eq(quizzes.isRemedial, true),
        eq(quizzes.originalQuizId, originalQuizId)
      ));

    if (remedialQuizzes.length === 0) {
      return [];
    }

    // Get detailed performance data for each remedial quiz
    const remedialResults = await Promise.all(
      remedialQuizzes.map(async (remedialQuiz) => {
        if (!remedialQuiz.attemptId || !remedialQuiz.completedAt) {
          // Quiz assigned but not completed yet
          return {
            quizId: remedialQuiz.quizId,
            quizName: remedialQuiz.quizName,
            status: "assigned",
            dateAssigned: remedialQuiz.startedAt?.toISOString() || new Date().toISOString(),
            dateCompleted: null,
            timeTaken: 0,
            studentScore: 0,
            totalPoints: 0,
            studentPercentage: 0,
            chapters: [],
            learningGapsClosed: false,
            gapAnalysis: {
              status: "not_completed",
              message: "Remedial quiz assigned but not yet completed"
            }
          };
        }

        // Quiz has been completed - get actual results

        // Get detailed learning objective performance for the completed remedial quiz
        const remedialObjectivePerformance = await db
          .select({
            objectiveId: sql<string | null>`${learningObjectives.id}`,
            objectiveName: sql<string>`COALESCE(${learningObjectives.name}, 'Unknown Objective')`,
            chapterId: sql<string | null>`${chapters.id}`,
            chapterName: sql<string>`COALESCE(${chapters.name}, 'Unknown Chapter')`,
            questionId: questions.id,
            isCorrect: studentAnswers.isCorrect,
            pointsEarned: studentAnswers.pointsEarned,
            totalPoints: questions.points
          })
          .from(studentAnswers)
          .innerJoin(questions, eq(studentAnswers.questionId, questions.id))
          .leftJoin(learningObjectives, eq(questions.learningObjectiveId, learningObjectives.id))
          .leftJoin(chapters, eq(learningObjectives.chapterId, chapters.id))
          .innerJoin(quizQuestions, eq(questions.id, quizQuestions.questionId))
          .where(and(
            eq(studentAnswers.attemptId, remedialQuiz.attemptId),
            eq(quizQuestions.quizId, remedialQuiz.quizId)
          ));

        // Group by chapters and learning objectives (same logic as original quiz)
        const chapterMap = new Map();
        
        remedialObjectivePerformance.forEach(row => {
          if (!row.chapterId || !row.objectiveId || row.chapterId === null || row.objectiveId === null) return;

          if (!chapterMap.has(row.chapterId)) {
            chapterMap.set(row.chapterId, {
              chapterId: row.chapterId,
              chapterName: row.chapterName,
              learningObjectives: new Map()
            });
          }

          const chapter = chapterMap.get(row.chapterId);
          if (!chapter.learningObjectives.has(row.objectiveId)) {
            chapter.learningObjectives.set(row.objectiveId, {
              objectiveId: row.objectiveId,
              objectiveName: row.objectiveName,
              totalQuestions: 0,
              correctAnswers: 0,
              totalPoints: 0,
              earnedPoints: 0
            });
          }

          const objective = chapter.learningObjectives.get(row.objectiveId);
          objective.totalQuestions++;
          objective.totalPoints += row.totalPoints || 0;
          objective.earnedPoints += row.pointsEarned || 0;
          if (row.isCorrect) {
            objective.correctAnswers++;
          }
        });

        // Convert to result format
        const remedialChapterResults = Array.from(chapterMap.values()).map(chapter => ({
          chapterId: chapter.chapterId,
          chapterName: chapter.chapterName,
          learningObjectives: Array.from(chapter.learningObjectives.values()).map((obj: any) => ({
            objectiveId: obj.objectiveId,
            objectiveName: obj.objectiveName,
            averageScore: obj.totalQuestions > 0 ? Math.round((obj.correctAnswers / obj.totalQuestions) * 1000) / 10 : 0,
            totalQuestions: obj.totalQuestions,
            correctAnswers: obj.correctAnswers
          }))
        }));

        // Get original quiz performance for gap analysis
        console.log("[DEBUG] Q4: About to call getOriginalQuizObjectivePerformance for originalQuizId:", originalQuizId);
        const originalPerformance = await this.getOriginalQuizObjectivePerformance(studentId, originalQuizId);
        console.log("[DEBUG] Q4: Successfully got original performance");
        const gapAnalysis = this.analyzeGapClosure(originalPerformance, remedialChapterResults);

        // Calculate actual total points from remedial quiz questions
        const quizTotalPoints = await db
          .select({
            totalPoints: sql<number>`SUM(${questions.points})`
          })
          .from(quizQuestions)
          .innerJoin(questions, eq(quizQuestions.questionId, questions.id))
          .where(eq(quizQuestions.quizId, remedialQuiz.quizId));

        const actualTotalPoints = Number(quizTotalPoints[0]?.totalPoints) || remedialQuiz.totalPoints || 0;

        return {
          quizId: remedialQuiz.quizId,
          quizName: remedialQuiz.quizName,
          status: "completed",
          dateAssigned: remedialQuiz.startedAt?.toISOString() || new Date().toISOString(),
          dateCompleted: remedialQuiz.completedAt?.toISOString() || new Date().toISOString(),
          timeTaken: remedialQuiz.timeSpent || 0,
          studentScore: remedialQuiz.totalScore || 0,
          totalPoints: actualTotalPoints,
          studentPercentage: Math.round((remedialQuiz.percentage || 0) * 10) / 10,
          chapters: remedialChapterResults,
          learningGapsClosed: gapAnalysis.overallGapsClosed,
          gapAnalysis: gapAnalysis
        };
      })
    );

    // Filter remedial results to only include those that target the student's actual learning gaps
    const gapAlignedResults = await Promise.all(
      remedialResults.map(async (remedial) => {
        // Get objectives for this remedial quiz, regardless of status
        const remedialObjectives = await db
          .select({
            objectiveId: learningObjectives.id
          })
          .from(quizQuestions)
          .innerJoin(questions, eq(quizQuestions.questionId, questions.id))
          .innerJoin(learningObjectives, eq(questions.learningObjectiveId, learningObjectives.id))
          .where(eq(quizQuestions.quizId, remedial.quizId));

        const remedialObjectiveIds = new Set(
          remedialObjectives.map(obj => obj.objectiveId).filter(id => id)
        );

        // Find overlap between remedial objectives and student's gaps
        const overlap = Array.from(remedialObjectiveIds).filter(objId => gapObjectiveIds.has(objId));
        
        // Include if there's meaningful overlap (at least 1 gap objective covered)
        const isGapAligned = remedialObjectiveIds.size > 0 && overlap.length > 0;

        return isGapAligned ? { ...remedial, overlapObjectiveIds: overlap } : null;
      })
    );

    // Remove null entries
    const validResults = gapAlignedResults.filter(r => r !== null);
    
    // Guard: If no gaps detected, return all remedials to prevent section disappearing
    if (gapObjectiveIds.size === 0) {
      console.log('[RQR v3] early return guard triggered');
      console.log('[DEBUG] No gaps detected, returning all remedials to prevent empty section');
      return remedialResults;
    }

    // Deduplicate by overlap set, preferring completed over assigned
    const deduplicatedResults = [];
    const seenObjectiveSets = new Set();

    // Sort by status priority (completed first) and date
    validResults.sort((a, b) => {
      if (a.status === "completed" && b.status === "assigned") return -1;
      if (a.status === "assigned" && b.status === "completed") return 1;
      const aDate = new Date(a.dateCompleted || a.dateAssigned).getTime();
      const bDate = new Date(b.dateCompleted || b.dateAssigned).getTime();
      return bDate - aDate;
    });

    for (const result of validResults) {
      // Create a key based on the overlapping objectives 
      const objectiveKey = result.overlapObjectiveIds.slice().sort().join(',');

      if (!seenObjectiveSets.has(objectiveKey)) {
        seenObjectiveSets.add(objectiveKey);
        // Remove the temporary overlap field before returning
        const { overlapObjectiveIds, ...cleanResult } = result;
        deduplicatedResults.push(cleanResult);
      }
    }

    return deduplicatedResults;
  }

  async getOriginalQuizObjectivePerformance(studentId: string, quizId: string): Promise<any[]> {
    // Get the student's attempt on the original quiz
    console.log("[DEBUG] Q5: About to query original attempt for quizId:", quizId);
    const originalAttempt = await db
      .select({
        attemptId: studentQuizAttempts.id
      })
      .from(studentQuizAttempts)
      .where(and(
        eq(studentQuizAttempts.studentId, studentId),
        eq(studentQuizAttempts.quizId, quizId),
        eq(studentQuizAttempts.status, "completed")
      ))
      .limit(1);

    if (originalAttempt.length === 0) {
      return [];
    }

    // Get detailed learning objective performance for the original quiz
    const originalObjectivePerformance = await db
      .select({
        objectiveId: sql<string | null>`${learningObjectives.id}`,
        objectiveName: sql<string>`COALESCE(${learningObjectives.name}, 'Unknown Objective')`,
        chapterId: sql<string | null>`${chapters.id}`,
        chapterName: sql<string>`COALESCE(${chapters.name}, 'Unknown Chapter')`,
        questionId: questions.id,
        isCorrect: studentAnswers.isCorrect,
        pointsEarned: studentAnswers.pointsEarned,
        totalPoints: questions.points
      })
      .from(studentAnswers)
      .innerJoin(questions, eq(studentAnswers.questionId, questions.id))
      .leftJoin(learningObjectives, eq(questions.learningObjectiveId, learningObjectives.id))
      .leftJoin(chapters, eq(learningObjectives.chapterId, chapters.id))
      .innerJoin(quizQuestions, eq(questions.id, quizQuestions.questionId))
      .where(and(
        eq(studentAnswers.attemptId, originalAttempt[0].attemptId),
        eq(quizQuestions.quizId, quizId)
      ));

    console.log('[DEBUG] Raw objective performance:', originalObjectivePerformance.slice(0, 2));
    
    // Group by chapters and learning objectives
    const chapterMap = new Map();
    
    originalObjectivePerformance.forEach(row => {
      if (!row.chapterId || !row.objectiveId || row.chapterId === null || row.objectiveId === null) return;

      if (!chapterMap.has(row.chapterId)) {
        chapterMap.set(row.chapterId, {
          chapterId: row.chapterId,
          chapterName: row.chapterName,
          learningObjectives: new Map()
        });
      }

      const chapter = chapterMap.get(row.chapterId);
      if (!chapter.learningObjectives.has(row.objectiveId)) {
        chapter.learningObjectives.set(row.objectiveId, {
          objectiveId: row.objectiveId,
          objectiveName: row.objectiveName,
          totalQuestions: 0,
          correctAnswers: 0,
          totalPoints: 0,
          earnedPoints: 0
        });
      }

      const objective = chapter.learningObjectives.get(row.objectiveId);
      objective.totalQuestions++;
      objective.totalPoints += row.totalPoints || 0;
      objective.earnedPoints += row.pointsEarned || 0;
      if (row.isCorrect) {
        objective.correctAnswers++;
      }
    });

    // Convert to result format
    return Array.from(chapterMap.values()).map(chapter => ({
      chapterId: chapter.chapterId,
      chapterName: chapter.chapterName,
      learningObjectives: Array.from(chapter.learningObjectives.values()).map((obj: any) => ({
        objectiveId: obj.objectiveId,
        objectiveName: obj.objectiveName,
        averageScore: obj.totalQuestions > 0 ? Math.round((obj.correctAnswers / obj.totalQuestions) * 1000) / 10 : 0,
        totalQuestions: obj.totalQuestions,
        correctAnswers: obj.correctAnswers
      }))
    }));
  }

  analyzeGapClosure(originalPerformance: any[], remedialPerformance: any[]): any {
    const improvedObjectives: any[] = [];
    const persistentGaps: any[] = [];
    const newMasteries: any[] = [];
    
    // Create maps for easier lookup
    const originalMap = new Map();
    originalPerformance.forEach(chapter => {
      chapter.learningObjectives.forEach((obj: any) => {
        originalMap.set(obj.objectiveId, obj);
      });
    });

    const remedialMap = new Map();
    remedialPerformance.forEach(chapter => {
      chapter.learningObjectives.forEach((obj: any) => {
        remedialMap.set(obj.objectiveId, obj);
      });
    });

    // Analyze each objective that appears in both original and remedial
    for (const [objectiveId, remedialObj] of remedialMap) {
      const originalObj = originalMap.get(objectiveId);
      
      if (originalObj) {
        const originalScore = originalObj.averageScore;
        const remedialScore = remedialObj.averageScore;
        const improvement = remedialScore - originalScore;
        
        // Define thresholds
        const MASTERY_THRESHOLD = 70; // 70% or above is considered mastery
        const SIGNIFICANT_IMPROVEMENT = 20; // 20% improvement is significant
        
        if (remedialScore >= MASTERY_THRESHOLD && originalScore < MASTERY_THRESHOLD) {
          // Achieved mastery in remedial after struggling in original
          newMasteries.push({
            objectiveId,
            objectiveName: remedialObj.objectiveName,
            originalScore,
            remedialScore,
            improvement,
            status: "mastery_achieved"
          });
        } else if (improvement >= SIGNIFICANT_IMPROVEMENT) {
          // Significant improvement
          improvedObjectives.push({
            objectiveId,
            objectiveName: remedialObj.objectiveName,
            originalScore,
            remedialScore,
            improvement,
            status: "improved"
          });
        } else if (remedialScore < MASTERY_THRESHOLD) {
          // Still struggling
          persistentGaps.push({
            objectiveId,
            objectiveName: remedialObj.objectiveName,
            originalScore,
            remedialScore,
            improvement,
            status: "persistent_gap"
          });
        }
      }
    }

    // Determine overall gap closure status
    const totalObjectives = remedialMap.size;
    const closedGaps = newMasteries.length + improvedObjectives.length;
    const overallGapsClosed = totalObjectives > 0 && (closedGaps / totalObjectives) >= 0.7; // 70% of gaps need to be closed

    let overallMessage = "";
    if (totalObjectives === 0) {
      overallMessage = "No learning objectives to analyze";
    } else if (overallGapsClosed) {
      overallMessage = `Excellent progress! ${closedGaps} out of ${totalObjectives} learning objectives have been improved or mastered.`;
    } else if (closedGaps > 0) {
      overallMessage = `Good progress on ${closedGaps} out of ${totalObjectives} learning objectives. ${persistentGaps.length} areas still need attention.`;
    } else {
      overallMessage = `Additional practice needed. Focus on the ${persistentGaps.length} learning objectives that require more attention.`;
    }

    return {
      overallGapsClosed,
      overallMessage,
      totalObjectives,
      closedGaps,
      improvedObjectives,
      persistentGaps,
      newMasteries,
      summary: {
        masteryAchieved: newMasteries.length,
        improved: improvedObjectives.length,
        persistentGaps: persistentGaps.length,
        improvementRate: totalObjectives > 0 ? Math.round((closedGaps / totalObjectives) * 100) : 0
      }
    };
  }


  async getQuizzesByClass(classId: string): Promise<Quiz[]> {
    return await db
      .select()
      .from(quizzes)
      .where(and(
        eq(quizzes.classId, classId),
        eq(quizzes.isRemedial, false), // Exclude remedial quizzes from reporting dropdown
        eq(quizzes.isArchived, false)
      ))
      .orderBy(desc(quizzes.createdAt));
  }

  // System settings operations
  async getSystemSetting(key: string): Promise<SystemSetting | undefined> {
    const [setting] = await db.select().from(systemSettings).where(eq(systemSettings.key, key));
    return setting;
  }

  async setSystemSetting(setting: InsertSystemSetting): Promise<SystemSetting> {
    const [created] = await db.insert(systemSettings).values(setting).returning();
    return created;
  }

  async updateSystemSetting(key: string, value: string): Promise<SystemSetting> {
    const [updated] = await db.update(systemSettings).set({
      value,
      updatedAt: new Date(),
    }).where(eq(systemSettings.key, key)).returning();
    return updated;
  }

  async deleteSystemSetting(key: string): Promise<void> {
    await db.delete(systemSettings).where(eq(systemSettings.key, key));
  }

  async getAllSystemSettings(): Promise<SystemSetting[]> {
    return db.select().from(systemSettings);
  }

}

export const storage = new DatabaseStorage();
