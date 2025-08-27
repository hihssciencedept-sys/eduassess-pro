import { 
  users, subjects, chapters, learningObjectives, questions, quizzes, quizQuestions,
  studentQuizAttempts, studentAnswers, studentProgress, classes, classEnrollments,
  type User, type InsertUser, type UpsertUser, type Subject, type InsertSubject, type Chapter, type InsertChapter,
  type LearningObjective, type InsertLearningObjective, type Question, type InsertQuestion,
  type Quiz, type InsertQuiz, type QuizQuestion, type InsertQuizQuestion,
  type StudentQuizAttempt, type InsertStudentQuizAttempt, type StudentAnswer, type InsertStudentAnswer,
  type StudentProgress, type InsertStudentProgress, type Class, type InsertClass, 
  type ClassEnrollment, type InsertClassEnrollment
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
  getQuiz(id: string): Promise<Quiz | undefined>;
  getQuizWithQuestions(id: string): Promise<Quiz & { questions: (QuizQuestion & { question: Question })[] } | undefined>;
  createQuiz(quiz: InsertQuiz): Promise<Quiz>;
  updateQuiz(id: string, quiz: Partial<Quiz>): Promise<Quiz>;
  deleteQuiz(id: string): Promise<void>;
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
    if (filters?.search) {
      conditions.push(like(questions.questionStem, `%${filters.search}%`));
    }
    if (filters?.showIncomplete === true) {
      // Show only questions that are missing answer, subject, chapter, or learning objective
      conditions.push(
        sql`(
          ${questions.correctAnswer} IS NULL OR 
          ${questions.subjectId} IS NULL OR 
          ${questions.chapterId} IS NULL OR 
          ${questions.learningObjectiveId} IS NULL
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

  async getQuizzes(createdBy?: string): Promise<(Quiz & { class?: { id: string; name: string; subject: { name: string } }; submissionCount: number; totalStudents: number })[]> {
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
    .leftJoin(subjects, eq(classes.subjectId, subjects.id));
    
    if (createdBy) {
      query = query.where(eq(quizzes.createdBy, createdBy));
    }

    const quizzesWithBasicInfo = await query.orderBy(desc(quizzes.createdAt));

    // Add submission counts for each quiz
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

        return {
          ...quiz,
          submissionCount,
          totalStudents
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
    
    // Calculate target counts for each difficulty
    const easyCount = Math.round((questionCount * easyPercentage) / 100);
    const mediumCount = Math.round((questionCount * mediumPercentage) / 100);
    const hardCount = Math.round((questionCount * hardPercentage) / 100);
    
    // Build comprehensive filters - handle multiple chapters and learning objectives
    const baseFilters = {
      subjectId: quiz.subjectId,
      limit: 1000 // Get more questions to work with
    };

    // Try multiple query strategies to find enough questions
    let availableQuestions: Question[] = [];
    let queryStrategy = '';

    // Strategy 1: Use selected chapters and objectives if provided
    if (quiz.selectedChapters?.length && quiz.selectedObjectives?.length) {
      queryStrategy = 'chapters + objectives';
      // Query each combination of chapter and objective
      for (const chapterId of quiz.selectedChapters) {
        for (const learningObjectiveId of quiz.selectedObjectives) {
          const { questions: chapterObjectiveQuestions } = await this.getQuestions({
            ...baseFilters,
            chapterId,
            learningObjectiveId
          });
          availableQuestions.push(...chapterObjectiveQuestions);
        }
      }
    }
    
    // Strategy 2: If not enough, try just chapters
    if (availableQuestions.length < questionCount && quiz.selectedChapters?.length) {
      queryStrategy += (queryStrategy ? ' -> ' : '') + 'chapters only';
      for (const chapterId of quiz.selectedChapters) {
        const { questions: chapterQuestions } = await this.getQuestions({
          ...baseFilters,
          chapterId
        });
        availableQuestions.push(...chapterQuestions);
      }
    }

    // Strategy 3: Fall back to all subject questions (including unassigned)
    if (availableQuestions.length < questionCount) {
      queryStrategy += (queryStrategy ? ' -> ' : '') + 'all subject questions';
      const { questions: subjectQuestions } = await this.getQuestions(baseFilters);
      availableQuestions.push(...subjectQuestions);
      
      // Include unassigned questions if still not enough
      if (subjectQuestions.length < questionCount) {
        queryStrategy += ' + unassigned';
        const { questions: unassignedQuestions } = await this.getQuestions({ limit: 1000 });
        availableQuestions.push(...unassignedQuestions.filter(q => !q.subjectId));
      }
    }

    // Remove duplicates
    const uniqueQuestions = availableQuestions.filter((q, index, arr) => 
      arr.findIndex(item => item.id === q.id) === index
    );

    if (uniqueQuestions.length === 0) {
      throw new Error('No questions available for the specified criteria');
    }
    
    // Separate questions by difficulty
    const easyQuestions = uniqueQuestions.filter(q => q.difficulty === 'easy');
    const mediumQuestions = uniqueQuestions.filter(q => q.difficulty === 'medium');
    const hardQuestions = uniqueQuestions.filter(q => q.difficulty === 'hard');
    
    // Check if we have enough for requested distribution
    const availableByDifficulty = {
      easy: easyQuestions.length,
      medium: mediumQuestions.length,
      hard: hardQuestions.length,
      total: uniqueQuestions.length
    };

    if (uniqueQuestions.length < questionCount) {
      throw new Error(
        `Not enough questions available. Requested: ${questionCount}, Available: ${uniqueQuestions.length}. ` +
        `Breakdown: ${availableByDifficulty.easy} easy, ${availableByDifficulty.medium} medium, ${availableByDifficulty.hard} hard. ` +
        `Query strategy: ${queryStrategy}. Consider assigning more questions to chapters/objectives.`
      );
    }
    
    // Select questions for each difficulty level
    const selectedQuestionIds: string[] = [];
    
    // Select easy questions
    const selectedEasy = easyQuestions.slice(0, Math.min(easyCount, easyQuestions.length));
    selectedQuestionIds.push(...selectedEasy.map(q => q.id));
    
    // Select medium questions
    const selectedMedium = mediumQuestions.slice(0, Math.min(mediumCount, mediumQuestions.length));
    selectedQuestionIds.push(...selectedMedium.map(q => q.id));
    
    // Select hard questions
    const selectedHard = hardQuestions.slice(0, Math.min(hardCount, hardQuestions.length));
    selectedQuestionIds.push(...selectedHard.map(q => q.id));
    
    // If we don't have enough questions of specific difficulties, fill with any available
    const remaining = questionCount - selectedQuestionIds.length;
    if (remaining > 0) {
      const unusedQuestions = uniqueQuestions.filter(q => !selectedQuestionIds.includes(q.id));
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
    await db.delete(quizzes).where(eq(quizzes.id, id));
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
  }

  async removeQuestionFromQuiz(quizId: string, questionId: string): Promise<void> {
    await db.delete(quizQuestions).where(
      and(
        eq(quizQuestions.quizId, quizId),
        eq(quizQuestions.questionId, questionId)
      )
    );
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
    for (const [studentId, attempts] of studentGroups) {
      if (attempts.length > 1) {
        // Sort by startedAt date (latest first)
        attempts.sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime());
        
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
    if (!quiz || !quiz.classId) {
      // If no class assigned, fall back to showing only students who attempted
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
      if (!existing || new Date(attempt.startedAt) > new Date(existing.startedAt)) {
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
    const conditions = [eq(studentQuizAttempts.studentId, studentId)];
    
    if (quizId) {
      conditions.push(eq(studentQuizAttempts.quizId, quizId));
    }

    return await db.select().from(studentQuizAttempts)
      .where(and(...conditions))
      .orderBy(desc(studentQuizAttempts.startedAt));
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

  async getStudentAttempts(studentId: string): Promise<any[]> {
    const result = await db
      .select()
      .from(studentQuizAttempts)
      .innerJoin(quizzes, eq(studentQuizAttempts.quizId, quizzes.id))
      .innerJoin(subjects, eq(quizzes.subjectId, subjects.id))
      .where(eq(studentQuizAttempts.studentId, studentId))
      .orderBy(desc(studentQuizAttempts.startedAt));

    return result.map(row => ({
      ...row.student_quiz_attempts,
      quiz: {
        ...row.quizzes,
        subject: row.subjects
      }
    }));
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

  async getLearningGaps(studentId: string, subjectId: string): Promise<{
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
      .leftJoin(studentAnswers, and(
        eq(studentAnswers.questionId, questions.id)
      ))
      .leftJoin(studentQuizAttempts, and(
        eq(studentAnswers.attemptId, studentQuizAttempts.id),
        eq(studentQuizAttempts.studentId, studentId)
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
      // OR if no questions attempted yet (to show what they need to work on)
      const hasGap = (questionsAttempted >= 2 && actualPerformance < threshold) || questionsAttempted === 0;
      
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

  async getStudentByEmailInClass(email: string, classId: string): Promise<User | undefined> {
    const [student] = await db
      .select()
      .from(users)
      .innerJoin(classEnrollments, eq(users.id, classEnrollments.studentId))
      .where(
        and(
          eq(users.email, email),
          eq(users.role, "student"),
          eq(classEnrollments.classId, classId)
        )
      );
    return student?.users;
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
    const [updated] = await db.update(users).set(studentData).where(eq(users.id, id)).returning();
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
}

export const storage = new DatabaseStorage();
