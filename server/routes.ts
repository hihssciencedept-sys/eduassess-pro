import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated, loginUser } from "./simpleAuth";
import bcrypt from "bcrypt";
import { 
  insertUserSchema, insertSubjectSchema, insertChapterSchema, insertLearningObjectiveSchema,
  insertQuestionSchema, updateQuestionSchema, insertQuizSchema, insertStudentQuizAttemptSchema, insertStudentAnswerSchema,
  insertClassSchema, insertSystemSettingSchema
} from "@shared/schema";
import { sendEmail, sendQuizResultEmail, sendReportEmail, sendQuizInvitationEmail } from "./services/email";
import multer from "multer";
import AdmZip from "adm-zip";
import { ObjectStorageService, ObjectNotFoundError } from "./objectStorage";
import { parseCSV, processBatch, createLookupMap } from "./csvUtils";

// Configure multer for file uploads
const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

// Pure utility functions for fingerprint handling
function buildFingerprint(ids: string[]): string {
  return ids.map(id => id.trim()).filter(Boolean).sort().join('|');
}

function parseFingerprint(description: string): string | null {
  const match = description?.match(/Pattern:\s*([0-9a-f\-|]+)/i);
  return match?.[1]?.trim() ?? null;
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.post('/api/auth/login', async (req, res) => {
    try {
      const { email, password } = req.body;
      const { user, success } = await loginUser(email, password);
      
      if (success && user) {
        (req.session as any).userId = user.id;
        res.json(user);
      } else {
        res.status(401).json({ message: "Invalid credentials" });
      }
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ message: "Login failed" });
    }
  });

  app.post('/api/auth/logout', (req, res) => {
    req.session.destroy(() => {
      res.json({ message: "Logged out successfully" });
    });
  });

  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const user = await storage.getUser(userId);
      if (user) {
        res.json({ id: user.id, email: user.email, name: user.name, role: user.role });
      } else {
        res.status(404).json({ message: "User not found" });
      }
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  app.put('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const { name, email, password, newPassword } = req.body;
      
      // Get current user
      const currentUser = await storage.getUser(userId);
      if (!currentUser) {
        return res.status(404).json({ message: "User not found" });
      }

      // Verify current password if changing password
      if (newPassword) {
        const isValid = await bcrypt.compare(password, currentUser.password);
        if (!isValid) {
          return res.status(400).json({ message: "Current password is incorrect" });
        }
      }

      // Prepare update data
      const updateData: any = {};
      if (name) updateData.name = name;
      if (email) updateData.email = email;
      if (newPassword) {
        updateData.password = await bcrypt.hash(newPassword, 10);
      }

      // Update user
      const updatedUser = await storage.updateUser(userId, updateData);
      res.json({ id: updatedUser.id, email: updatedUser.email, name: updatedUser.name, role: updatedUser.role });
    } catch (error) {
      console.error("Error updating user:", error);
      res.status(500).json({ message: "Failed to update user" });
    }
  });

  // Object storage routes
  app.get("/objects/:objectPath(*)", async (req, res) => {
    const objectStorageService = new ObjectStorageService();
    try {
      const objectFile = await objectStorageService.getObjectEntityFile(
        req.path,
      );
      objectStorageService.downloadObject(objectFile, res);
    } catch (error) {
      console.error("Error checking object access:", error);
      if (error instanceof ObjectNotFoundError) {
        return res.sendStatus(404);
      }
      return res.sendStatus(500);
    }
  });

  app.post("/api/objects/upload", async (req, res) => {
    const objectStorageService = new ObjectStorageService();
    const uploadURL = await objectStorageService.getObjectEntityUploadURL();
    res.json({ uploadURL });
  });

  app.put("/api/question-images", async (req, res) => {
    if (!req.body.imageURL) {
      return res.status(400).json({ error: "imageURL is required" });
    }

    try {
      const objectStorageService = new ObjectStorageService();
      const objectPath = await objectStorageService.trySetObjectEntityAclPolicy(
        req.body.imageURL,
        {
          owner: (req.session as any)?.userId || "b6ad4227-b910-4c4a-8315-c81e9bb3eb5a", // Dynamic user ID from session
          visibility: "public",
        },
      );

      res.status(200).json({
        objectPath: objectPath,
      });
    } catch (error) {
      console.error("Error setting question image:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // User routes (protected)
  app.get("/api/users/:id", isAuthenticated, async (req, res) => {
    try {
      const user = await storage.getUser(req.params.id);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json(user);
    } catch (error) {
      res.status(500).json({ message: "Failed to get user" });
    }
  });

  app.post("/api/users", isAuthenticated, async (req, res) => {
    try {
      const userData = insertUserSchema.parse(req.body);
      const user = await storage.createUser(userData);
      res.status(201).json(user);
    } catch (error) {
      res.status(400).json({ message: "Invalid user data" });
    }
  });

  // Subject routes (protected)
  app.get("/api/subjects", isAuthenticated, async (req, res) => {
    try {
      const subjects = await storage.getSubjects();
      res.json(subjects);
    } catch (error) {
      res.status(500).json({ message: "Failed to get subjects" });
    }
  });

  app.get("/api/subjects/:id", isAuthenticated, async (req, res) => {
    try {
      const subject = await storage.getSubject(req.params.id);
      if (!subject) {
        return res.status(404).json({ message: "Subject not found" });
      }
      res.json(subject);
    } catch (error) {
      res.status(500).json({ message: "Failed to get subject" });
    }
  });

  app.post("/api/subjects", isAuthenticated, async (req, res) => {
    try {
      const subjectData = insertSubjectSchema.parse(req.body);
      const subject = await storage.createSubject(subjectData);
      res.status(201).json(subject);
    } catch (error) {
      res.status(400).json({ message: "Invalid subject data" });
    }
  });

  app.put("/api/subjects/:id", isAuthenticated, async (req, res) => {
    try {
      const subject = await storage.updateSubject(req.params.id, req.body);
      res.json(subject);
    } catch (error) {
      res.status(400).json({ message: "Failed to update subject" });
    }
  });

  app.delete("/api/subjects/:id", isAuthenticated, async (req, res) => {
    try {
      await storage.deleteSubject(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Delete subject error:", error);
      res.status(500).json({ message: "Failed to delete subject", error: (error as Error).message });
    }
  });

  app.post("/api/subjects/import", isAuthenticated, upload.single("file"), async (req: any, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const csvContent = req.file.buffer.toString();
      const lines = csvContent.split('\n').filter(line => line.trim());
      
      if (lines.length < 2) {
        return res.status(400).json({ message: "CSV file must have at least a header and one data row" });
      }

      const subjects = [];
      // Use the authenticated user's ID instead of hardcoded one
      const userId = (req.session as any).userId;
      const createdBy = userId;
      const errors = [];

      // Parse CSV properly handling quoted fields
      for (let i = 1; i < lines.length; i++) {
        try {
          const line = lines[i].trim();
          if (!line) continue;

          // Simple CSV parsing that handles quotes
          const values = [];
          let current = '';
          let inQuotes = false;
          
          for (let j = 0; j < line.length; j++) {
            const char = line[j];
            if (char === '"') {
              inQuotes = !inQuotes;
            } else if (char === ',' && !inQuotes) {
              values.push(current.trim());
              current = '';
            } else {
              current += char;
            }
          }
          values.push(current.trim());

          if (values.length >= 2 && values[0] && values[1]) {
            const subjectData = insertSubjectSchema.parse({
              name: values[0],
              description: values[1],
              createdBy
            });
            const subject = await storage.createSubject(subjectData);
            subjects.push(subject);
          }
        } catch (error) {
          console.error(`Error processing line ${i + 1}:`, error);
          errors.push(`Line ${i + 1}: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
      }

      console.log(`Successfully imported ${subjects.length} subjects`);
      if (errors.length > 0) {
        console.log(`Errors during import:`, errors);
      }

      res.status(201).json({ count: subjects.length, subjects, errors });
    } catch (error) {
      console.error("Subject import error:", error);
      res.status(500).json({ message: "Failed to import subjects", error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  // Chapter routes
  app.get("/api/chapters", async (req, res) => {
    try {
      const chapters = await storage.getAllChapters();
      res.json(chapters);
    } catch (error) {
      res.status(500).json({ message: "Failed to get chapters" });
    }
  });

  app.get("/api/chapters/stats", async (req, res) => {
    try {
      const chapterStats = await storage.getChapterQuestionCounts();
      res.json(chapterStats);
    } catch (error) {
      res.status(500).json({ message: "Failed to get chapter statistics" });
    }
  });

  app.get("/api/subjects/:subjectId/chapters", async (req, res) => {
    try {
      const chapters = await storage.getChaptersBySubject(req.params.subjectId);
      res.json(chapters);
    } catch (error) {
      res.status(500).json({ message: "Failed to get chapters" });
    }
  });

  app.post("/api/chapters", async (req, res) => {
    try {
      const chapterData = insertChapterSchema.parse(req.body);
      const chapter = await storage.createChapter(chapterData);
      res.status(201).json(chapter);
    } catch (error) {
      console.error("Chapter creation error:", error);
      res.status(400).json({ 
        message: "Invalid chapter data",
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  app.put("/api/chapters/:id", async (req, res) => {
    try {
      const chapter = await storage.updateChapter(req.params.id, req.body);
      res.json(chapter);
    } catch (error) {
      res.status(400).json({ message: "Failed to update chapter" });
    }
  });

  app.delete("/api/chapters/:id", async (req, res) => {
    try {
      await storage.deleteChapter(req.params.id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete chapter" });
    }
  });

  app.post("/api/chapters/import", upload.single("file"), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const csvContent = req.file.buffer.toString();
      const lines = csvContent.split('\n').filter(line => line.trim());
      
      if (lines.length < 2) {
        return res.status(400).json({ message: "CSV file must have at least a header and one data row" });
      }

      const chapters = [];
      const subjects = await storage.getSubjects();
      const subjectMap = new Map(subjects.map(s => [s.name.toLowerCase(), s.id]));
      const errors = [];

      console.log(`Available subjects: ${subjects.map(s => s.name).join(', ')}`);

      // Parse CSV properly handling quoted fields
      for (let i = 1; i < lines.length; i++) {
        try {
          const line = lines[i].trim();
          if (!line) continue;

          // Simple CSV parsing that handles quotes
          const values = [];
          let current = '';
          let inQuotes = false;
          
          for (let j = 0; j < line.length; j++) {
            const char = line[j];
            if (char === '"') {
              inQuotes = !inQuotes;
            } else if (char === ',' && !inQuotes) {
              values.push(current.trim());
              current = '';
            } else {
              current += char;
            }
          }
          values.push(current.trim());

          if (values.length >= 3 && values[0] && values[1] && values[2]) {
            const subjectId = subjectMap.get(values[0].toLowerCase());
            console.log(`Looking for subject "${values[0]}" -> ${subjectId ? 'found' : 'not found'}`);
            
            if (subjectId) {
              const existingChapters = await storage.getChaptersBySubject(subjectId);
              const chapterData = insertChapterSchema.parse({
                name: values[1],
                description: values[2],
                subjectId,
                orderIndex: existingChapters.length + 1
              });
              const chapter = await storage.createChapter(chapterData);
              chapters.push(chapter);
            } else {
              errors.push(`Line ${i + 1}: Subject "${values[0]}" not found`);
            }
          }
        } catch (error) {
          console.error(`Error processing line ${i + 1}:`, error);
          errors.push(`Line ${i + 1}: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
      }

      console.log(`Successfully imported ${chapters.length} chapters`);
      if (errors.length > 0) {
        console.log(`Errors during import:`, errors);
      }

      res.status(201).json({ count: chapters.length, chapters, errors });
    } catch (error) {
      console.error("Chapter import error:", error);
      res.status(500).json({ message: "Failed to import chapters", error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  // Unified curriculum import route
  app.post("/api/curriculum/import", isAuthenticated, upload.single("file"), async (req: any, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      console.log(`Received file: ${req.file.originalname}, size: ${req.file.size} bytes`);
      
      const csvContent = req.file.buffer.toString();
      const lines = csvContent.split('\n').filter(line => line.trim());
      
      console.log(`CSV content preview: "${csvContent.substring(0, 200)}..."`);
      console.log(`Found ${lines.length} lines in CSV`);
      
      if (lines.length < 2) {
        return res.status(400).json({ 
          message: "CSV file must have at least a header and one data row", 
          details: `Found ${lines.length} lines. Expected format: subjectName,chapterName,learningObjective,bloomLevel`,
          preview: lines.slice(0, 3)
        });
      }

      const errors = [];
      // Use the authenticated user's ID instead of hardcoded one
      const userId = (req.session as any).userId;
      const createdBy = userId;
      
      // Track what we create
      const createdSubjects = new Map();
      const createdChapters = new Map();
      const createdObjectives = [];

      // Parse CSV properly handling quoted fields
      for (let i = 1; i < lines.length; i++) {
        try {
          const line = lines[i].trim();
          if (!line) continue;

          // Simple CSV parsing that handles quotes
          const values = [];
          let current = '';
          let inQuotes = false;
          
          for (let j = 0; j < line.length; j++) {
            const char = line[j];
            if (char === '"') {
              inQuotes = !inQuotes;
            } else if (char === ',' && !inQuotes) {
              values.push(current.trim());
              current = '';
            } else {
              current += char;
            }
          }
          values.push(current.trim());

          // Need at least 4 values: subjectName,chapterName,learningObjective,bloomLevel
          if (values.length >= 4 && values[0] && values[1] && values[2] && values[3]) {
            const subjectName = values[0];
            const chapterName = values[1]; 
            const objectiveName = values[2];
            const bloomLevel = values[3].toLowerCase();

            // Create or get subject
            let subject = createdSubjects.get(subjectName.toLowerCase());
            if (!subject) {
              const existingSubjects = await storage.getSubjects();
              subject = existingSubjects.find(s => s.name.toLowerCase() === subjectName.toLowerCase());
              
              if (!subject) {
                // Create new subject (without description)
                const subjectData = insertSubjectSchema.parse({
                  name: subjectName,
                  createdBy
                });
                subject = await storage.createSubject(subjectData);
              }
              createdSubjects.set(subjectName.toLowerCase(), subject);
            }

            // Create or get chapter
            const chapterKey = `${subjectName.toLowerCase()}-${chapterName.toLowerCase()}`;
            let chapter = createdChapters.get(chapterKey);
            if (!chapter) {
              const existingChapters = await storage.getChaptersBySubject(subject.id);
              chapter = existingChapters.find(c => c.name.toLowerCase() === chapterName.toLowerCase());
              
              if (!chapter) {
                // Create new chapter (without description)
                const chapterData = insertChapterSchema.parse({
                  name: chapterName,
                  subjectId: subject.id,
                  orderIndex: existingChapters.length + 1
                });
                chapter = await storage.createChapter(chapterData);
              }
              createdChapters.set(chapterKey, chapter);
            }

            // Create learning objective
            const objectiveData = insertLearningObjectiveSchema.parse({
              name: objectiveName,
              chapterId: chapter.id,
              bloomLevel: bloomLevel
            });
            const objective = await storage.createLearningObjective(objectiveData);
            createdObjectives.push(objective);
          }
        } catch (error) {
          console.error(`Error processing line ${i + 1}:`, error);
          errors.push(`Line ${i + 1}: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
      }

      const subjectCount = createdSubjects.size;
      const chapterCount = createdChapters.size;
      const objectiveCount = createdObjectives.length;

      console.log(`Successfully imported ${subjectCount} subjects, ${chapterCount} chapters, and ${objectiveCount} learning objectives`);
      if (errors.length > 0) {
        console.log(`Errors during import:`, errors);
      }

      res.status(201).json({ 
        subjectCount, 
        chapterCount, 
        objectiveCount, 
        errors 
      });
    } catch (error) {
      console.error("Unified curriculum import error:", error);
      res.status(500).json({ message: "Failed to import curriculum data", error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  // Learning objective routes
  app.get("/api/objectives", async (req, res) => {
    try {
      const objectives = await storage.getAllLearningObjectives();
      res.json(objectives);
    } catch (error) {
      res.status(500).json({ message: "Failed to get learning objectives" });
    }
  });

  app.get("/api/chapters/:chapterId/objectives", async (req, res) => {
    try {
      const objectives = await storage.getLearningObjectivesByChapter(req.params.chapterId);
      res.json(objectives);
    } catch (error) {
      res.status(500).json({ message: "Failed to get learning objectives" });
    }
  });

  app.post("/api/objectives", async (req, res) => {
    try {
      const objectiveData = insertLearningObjectiveSchema.parse(req.body);
      const objective = await storage.createLearningObjective(objectiveData);
      res.status(201).json(objective);
    } catch (error) {
      console.error("Learning objective creation error:", error);
      res.status(400).json({ 
        message: "Invalid learning objective data",
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  app.put("/api/objectives/:id", async (req, res) => {
    try {
      // Validate the request body using the same schema as POST but with partial data
      const objectiveData = insertLearningObjectiveSchema.partial().parse(req.body);
      const objective = await storage.updateLearningObjective(req.params.id, objectiveData);
      res.json(objective);
    } catch (error) {
      console.error("Learning objective update error:", error);
      res.status(400).json({ 
        message: "Failed to update learning objective",
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  app.delete("/api/objectives/:id", async (req, res) => {
    try {
      await storage.deleteLearningObjective(req.params.id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete learning objective" });
    }
  });

  app.post("/api/objectives/import", upload.single("file"), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const csvContent = req.file.buffer.toString();
      const lines = csvContent.split('\n').filter(line => line.trim());
      
      if (lines.length < 2) {
        return res.status(400).json({ message: "CSV file must have at least a header and one data row" });
      }

      const objectives = [];
      const subjects = await storage.getSubjects();
      const chapters = await storage.getAllChapters();
      const errors = [];
      
      // Create lookup maps
      const chapterMap = new Map();
      chapters.forEach(c => {
        const subject = subjects.find(s => s.id === c.subjectId);
        if (subject) {
          const key = `${subject.name.toLowerCase()}-${c.name.toLowerCase()}`;
          chapterMap.set(key, c.id);
        }
      });

      console.log(`Available chapters: ${Array.from(chapterMap.keys()).join(', ')}`);

      // Parse CSV properly handling quoted fields
      for (let i = 1; i < lines.length; i++) {
        try {
          const line = lines[i].trim();
          if (!line) continue;

          // Simple CSV parsing that handles quotes
          const values = [];
          let current = '';
          let inQuotes = false;
          
          for (let j = 0; j < line.length; j++) {
            const char = line[j];
            if (char === '"') {
              inQuotes = !inQuotes;
            } else if (char === ',' && !inQuotes) {
              values.push(current.trim());
              current = '';
            } else {
              current += char;
            }
          }
          values.push(current.trim());

          if (values.length >= 4 && values[0] && values[1] && values[2] && values[3]) {
            const chapterKey = `${values[0].toLowerCase()}-${values[1].toLowerCase()}`;
            const chapterId = chapterMap.get(chapterKey);
            
            console.log(`Looking for chapter "${values[0]}-${values[1]}" -> ${chapterId ? 'found' : 'not found'}`);
            
            if (chapterId) {
              const objectiveData = insertLearningObjectiveSchema.parse({
                name: values[2],
                chapterId,
                bloomLevel: values[3].toLowerCase()
              });
              const objective = await storage.createLearningObjective(objectiveData);
              objectives.push(objective);
            } else {
              errors.push(`Line ${i + 1}: Chapter "${values[0]}-${values[1]}" not found`);
            }
          }
        } catch (error) {
          console.error(`Error processing line ${i + 1}:`, error);
          errors.push(`Line ${i + 1}: ${error.message}`);
        }
      }

      console.log(`Successfully imported ${objectives.length} learning objectives`);
      if (errors.length > 0) {
        console.log(`Errors during import:`, errors);
      }

      res.status(201).json({ count: objectives.length, objectives, errors });
    } catch (error) {
      console.error("Learning objective import error:", error);
      res.status(500).json({ message: "Failed to import learning objectives", error: error.message });
    }
  });

  // Question routes
  app.get("/api/questions", async (req, res) => {
    try {
      const filters = {
        subjectId: req.query.subjectId as string,
        chapterId: req.query.chapterId as string,
        learningObjectiveId: req.query.learningObjectiveId as string,
        difficulty: req.query.difficulty as string,
        bloomLevel: req.query.bloomLevel as string,
        questionSource: req.query.questionSource as string,
        search: req.query.search as string,
        showIncomplete: req.query.showIncomplete === 'true',
        limit: req.query.limit ? parseInt(req.query.limit as string) : undefined,
        offset: req.query.offset ? parseInt(req.query.offset as string) : undefined,
      };
      const result = await storage.getQuestions(filters);
      res.json(result);
    } catch (error) {
      res.status(500).json({ message: "Failed to get questions" });
    }
  });

  app.get("/api/questions/:id", async (req, res) => {
    try {
      const question = await storage.getQuestion(req.params.id);
      if (!question) {
        return res.status(404).json({ message: "Question not found" });
      }
      res.json(question);
    } catch (error) {
      res.status(500).json({ message: "Failed to get question" });
    }
  });

  app.post("/api/questions", isAuthenticated, async (req: any, res) => {
    try {
      // Add the authenticated user's ID to the question data
      const userId = (req.session as any).userId;
      const questionDataWithUser = {
        ...req.body,
        createdBy: userId
      };
      
      const questionData = insertQuestionSchema.parse(questionDataWithUser);
      const question = await storage.createQuestion(questionData);
      res.status(201).json(question);
    } catch (error) {
      console.error("Question creation error:", error);
      res.status(400).json({ 
        message: "Invalid question data",
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Bulk update questions - assign multiple questions to a chapter (MUST come before :id route)
  app.put("/api/questions/bulk", isAuthenticated, async (req: any, res) => {
    try {
      const { questionIds, chapterId, subjectId, learningObjectiveId } = req.body;
      
      if (!Array.isArray(questionIds) || questionIds.length === 0) {
        return res.status(400).json({ message: "questionIds array is required" });
      }

      const updates: { chapterId?: string; subjectId?: string; learningObjectiveId?: string } = {};
      if (chapterId) updates.chapterId = chapterId;
      if (subjectId) updates.subjectId = subjectId;
      if (learningObjectiveId) updates.learningObjectiveId = learningObjectiveId;

      if (Object.keys(updates).length === 0) {
        return res.status(400).json({ message: "At least one assignment field is required" });
      }

      const updatedQuestions = [];
      const errors = [];

      for (const questionId of questionIds) {
        try {
          const updatedQuestion = await storage.updateQuestion(questionId, updates);
          updatedQuestions.push(updatedQuestion);
        } catch (error) {
          errors.push(`Failed to update question ${questionId}: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
      }

      res.json({ 
        message: `Successfully updated ${updatedQuestions.length} questions${errors.length > 0 ? ` with ${errors.length} errors` : ''}`,
        updatedCount: updatedQuestions.length,
        errors: errors.length > 0 ? errors : undefined
      });
    } catch (error) {
      console.error("Bulk question update error:", error);
      res.status(500).json({ message: "Failed to update questions" });
    }
  });

  app.put("/api/questions/:id", isAuthenticated, async (req: any, res) => {
    try {
      // Add the authenticated user's ID to the question data (for update tracking)
      const userId = (req.session as any).userId;
      const questionDataWithUser = {
        ...req.body,
        createdBy: userId
      };
      
      // Use the more flexible update schema that allows partial updates
      const questionData = updateQuestionSchema.parse(questionDataWithUser);
      const question = await storage.updateQuestion(req.params.id, questionData);
      res.json(question);
    } catch (error) {
      console.error("Question update error:", error);
      console.error("Request body:", req.body);
      console.error("Validation error details:", error instanceof Error ? error.message : error);
      res.status(400).json({ 
        message: "Invalid question data",
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  app.delete("/api/questions/:id", async (req, res) => {
    try {
      await storage.deleteQuestion(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Question delete error:", error);
      res.status(500).json({ message: "Failed to delete question" });
    }
  });

  // Bulk delete questions - for cleanup operations
  app.delete("/api/questions", async (req, res) => {
    try {
      const { ids, afterDate } = req.body;
      
      if (ids && Array.isArray(ids)) {
        // Delete specific IDs
        for (const id of ids) {
          await storage.deleteQuestion(id);
        }
        res.json({ message: `Deleted ${ids.length} questions`, deletedCount: ids.length });
      } else if (afterDate) {
        // Delete all questions created after a specific date
        const deletedQuestions = await storage.deleteQuestionsAfterDate(afterDate);
        res.json({ message: `Deleted ${deletedQuestions.length} questions`, deletedCount: deletedQuestions.length });
      } else {
        res.status(400).json({ message: "Must provide either 'ids' array or 'afterDate'" });
      }
    } catch (error) {
      console.error("Bulk delete error:", error);
      res.status(500).json({ message: "Failed to delete questions" });
    }
  });

  // Quiz import route
  app.post("/api/questions/import", isAuthenticated, upload.single("file"), async (req: any, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const { subjectId } = req.body; // Optional for bulk imports
      // Use the authenticated user's ID instead of the one from request body
      const userId = (req.session as any).userId;
      const createdBy = userId;
      
      // For bulk imports, subjectId is optional - questions can be organized later
      let validatedSubjectId = null;
      if (subjectId) {
        // If subjectId is provided, verify it exists and belongs to the user
        const existingSubjects = await storage.getSubjects();
        const subject = existingSubjects.find(s => s.id === subjectId && s.createdBy === createdBy);
        if (subject) {
          validatedSubjectId = subjectId;
        } else {
          console.warn(`Invalid subject ID provided: ${subjectId}, importing without subject assignment`);
        }
      }
      const fileContent = req.file.buffer.toString('utf-8');
      const questions = [];
      const errors = [];

      // Detect file format based on content and file extension
      const fileName = req.file.originalname.toLowerCase();
      let parsedQuestions = [];

      if (fileName.endsWith('.zip')) {
        // Handle ZIP format (GetMark ZIP export with questions and images)
        try {
          const zip = new AdmZip(req.file.buffer);
          const zipEntries = zip.getEntries();
          
          // Find question files (CSV, JSON, or XML) in the ZIP
          const questionFiles = [];
          const imageFiles = new Map<string, string>(); // filename -> base64 data
          
          // Log all files in ZIP for debugging
          console.log(`Processing ZIP file with ${zipEntries.length} entries:`);
          zipEntries.forEach(entry => {
            console.log(`- ${entry.entryName} (${entry.header.size} bytes)`);
          });
          
          zipEntries.forEach(entry => {
            const entryName = entry.entryName.toLowerCase();
            const fileName = entry.entryName.split('/').pop() || entry.entryName; // Handle nested folders
            const fileNameLower = fileName.toLowerCase();
            
            // Skip manifest files - these are metadata, not questions
            if (fileNameLower.includes('manifest') || fileNameLower.includes('package-info') || fileNameLower.includes('assessment_test')) {
              return;
            }
            
            // Look for questions files - handle different GetMark export formats
            if (fileNameLower.endsWith('.csv') || fileNameLower.endsWith('.json') || 
                (fileNameLower.endsWith('.xml') && (fileNameLower.includes('question') || fileNameLower.includes('quiz'))) ||
                fileNameLower.includes('question') || fileNameLower.includes('quiz') ||
                entryName.endsWith('.csv') || entryName.endsWith('.json') ||
                // Handle individual question XML files (Q001_*.xml, Q002_*.xml, etc.)
                (entryName.startsWith('items/') && fileNameLower.endsWith('.xml') && fileNameLower.match(/^q\d+_/))) {
              questionFiles.push(entry);
              console.log(`Found potential questions file: ${entry.entryName}`);
            } else if (fileNameLower.match(/\.(jpg|jpeg|png|gif|bmp|svg)$/)) {
              // Store image as base64 for potential future use
              const imageData = entry.getData().toString('base64');
              imageFiles.set(entry.entryName, `data:image/${fileNameLower.split('.').pop()};base64,${imageData}`);
              console.log(`Found image file: ${entry.entryName}`);
            }
          });
          
          if (questionFiles.length === 0) {
            const fileList = zipEntries.map(e => e.entryName).join(', ');
            return res.status(400).json({ 
              message: `No questions file found in ZIP. Files found: ${fileList}. Please ensure your GetMark export contains CSV, JSON, or XML files with questions.` 
            });
          }
          
          // Parse all question files
          console.log(`Found ${questionFiles.length} question files to parse`);
          
          if (questionFiles.length === 1) {
            // Single file format (large XML or CSV/JSON)
            const questionsFile = questionFiles[0];
            console.log(`Parsing single questions file: ${questionsFile.entryName}`);
            const questionsContent = questionsFile.getData().toString('utf-8');
            
            if (questionsFile.entryName.toLowerCase().endsWith('.json')) {
              parsedQuestions = parseGetMarkJSON(JSON.parse(questionsContent));
            } else if (questionsFile.entryName.toLowerCase().endsWith('.xml')) {
              parsedQuestions = parseQTIXML(questionsContent);
            } else {
              parsedQuestions = parseGetMarkCSV(questionsContent);
            }
          } else {
            // Multiple individual XML files format
            console.log(`Parsing ${questionFiles.length} individual question XML files`);
            questionFiles.forEach((file, index) => {
              try {
                const content = file.getData().toString('utf-8');
                const fileQuestions = parseQTIXML(content);
                parsedQuestions = parsedQuestions.concat(fileQuestions);
                console.log(`Parsed ${fileQuestions.length} questions from ${file.entryName}`);
              } catch (error) {
                console.error(`Error parsing ${file.entryName}:`, error);
              }
            });
          }
          
          console.log(`Total parsed questions from ZIP file: ${parsedQuestions.length}`);
          
          // Update image URLs to reference local files if they exist in the ZIP
          parsedQuestions.forEach(question => {
            if (question.imageUrl) {
              // Try exact match first
              if (imageFiles.has(question.imageUrl)) {
                question.imageUrl = imageFiles.get(question.imageUrl);
                console.log(`Mapped image: ${question.imageUrl.substring(0, 50)}...`);
              } else {
                // Try with assets/ prefix
                const assetPath = `assets/${question.imageUrl}`;
                if (imageFiles.has(assetPath)) {
                  question.imageUrl = imageFiles.get(assetPath);
                  console.log(`Mapped image with assets/ prefix: ${assetPath}`);
                } else {
                  // Try finding by filename only
                  const filename = question.imageUrl.split('/').pop();
                  for (const [imagePath, imageData] of imageFiles.entries()) {
                    if (imagePath.endsWith(filename)) {
                      question.imageUrl = imageData;
                      console.log(`Mapped image by filename: ${filename} -> ${imagePath}`);
                      break;
                    }
                  }
                }
              }
            }
          });
          
        } catch (error) {
          return res.status(400).json({ message: "Invalid ZIP file or corrupted archive" });
        }
      } else if (fileName.endsWith('.json')) {
        // Handle JSON format (GetMark JSON export)
        try {
          const jsonData = JSON.parse(fileContent);
          parsedQuestions = parseGetMarkJSON(jsonData);
        } catch (error) {
          return res.status(400).json({ message: "Invalid JSON format" });
        }
      } else if (fileName.endsWith('.csv')) {
        // Handle CSV format (GetMark CSV export or custom format)
        parsedQuestions = parseGetMarkCSV(fileContent);
      } else if (fileName.endsWith('.xml')) {
        // Handle XML/QTI format (GetMark XML export)
        parsedQuestions = parseQTIXML(fileContent);
      } else {
        return res.status(400).json({ message: "Unsupported file format. Please upload ZIP, CSV, JSON or XML files." });
      }

      // Process each parsed question
      for (let i = 0; i < parsedQuestions.length; i++) {
        try {
          const parsedQ = parsedQuestions[i];
          
          if (!parsedQ.content || !parsedQ.title) {
            errors.push(`Question ${i + 1}: Missing title or content`);
            continue;
          }

          const questionData = {
            questionStem: parsedQ.content, // Map content to questionStem (required field)
            type: parsedQ.type || 'multiple_choice',
            options: parsedQ.options || null,
            correctAnswer: parsedQ.correctAnswer || '',
            difficulty: 'medium', // Default - can be edited later
            bloomLevel: 'understand', // Default - can be edited later
            subjectId: validatedSubjectId, // Optional - can be null for bulk imports
            chapterId: null, // Will be assigned manually later
            learningObjectiveId: null, // Will be assigned manually later
            concepts: [],
            createdBy: createdBy,
            imageUrl: parsedQ.imageUrl || null, // Support for question images
            explanation: parsedQ.explanation || null
          };

          const question = await storage.createQuestion(questionData);
          questions.push(question);
        } catch (error) {
          console.error(`Question ${i + 1} creation failed:`, error);
          errors.push(`Question ${i + 1}: ${error.message}`);
        }
      }

      res.status(201).json({ 
        message: `Successfully imported ${questions.length} questions${errors.length > 0 ? ` with ${errors.length} errors` : ''}`,
        questions,
        errors: errors.length > 0 ? errors : undefined
      });
    } catch (error) {
      console.error('Import error:', error);
      res.status(500).json({ message: "Failed to import questions", error: error.message });
    }
  });

  // Helper function to parse GetMark JSON format
  function parseGetMarkJSON(jsonData: any): any[] {
    const questions = [];
    
    // Handle array of questions or nested structure
    const questionArray = Array.isArray(jsonData) ? jsonData : (jsonData.questions || [jsonData]);
    
    questionArray.forEach(item => {
      if (!item) return;
      
      const question = {
        title: item.title || item.question || item.text || `Question ${questions.length + 1}`,
        content: item.content || item.question || item.text || '',
        type: mapQuestionType(item.type),
        options: parseQuestionOptions(item),
        correctAnswer: parseCorrectAnswer(item),
        imageUrl: item.image || item.imageUrl || item.diagram,
        explanation: item.explanation || item.feedback,
        questionSource: null
      };
      
      questions.push(question);
    });
    
    return questions;
  }

  // Helper function to parse GetMark CSV format
  function parseGetMarkCSV(csvContent: string): any[] {
    const questions = [];
    const lines = csvContent.split('\n').filter(line => line.trim());
    
    if (lines.length < 2) return questions;
    
    // Parse header to understand column structure
    const header = lines[0].toLowerCase();
    const isGetMarkFormat = header.includes('question') || header.includes('title') || header.includes('content');
    
    for (let i = 1; i < lines.length; i++) {
      try {
        const values = parseCSVLine(lines[i]);
        if (values.length === 0) continue;
        
        let question;
        
        if (isGetMarkFormat && values.length >= 3) {
          // GetMark CSV format: Question, Type, Option A, Option B, Option C, Option D, Correct, Image, Explanation
          question = {
            title: values[0] ? values[0].substring(0, 100) : `Question ${i}`,
            content: values[0] || '',
            type: mapQuestionType(values[1]),
            options: values.length >= 6 ? [
              values[2], values[3], values[4], values[5]
            ].filter(opt => opt && opt.trim()) : null,
            correctAnswer: values[6] || '',
            imageUrl: values[7] || null,
            explanation: values[8] || null,
            questionSource: null
          };
        } else {
          // Fallback to simple format
          question = {
            title: values[0] ? values[0].substring(0, 100) : `Question ${i}`,
            content: values[0] || '',
            type: 'multiple_choice',
            options: values.length > 1 ? values.slice(1, 5).filter(opt => opt && opt.trim()) : null,
            correctAnswer: values[values.length - 1] || '',
            questionSource: null
          };
        }
        
        questions.push(question);
      } catch (error) {
        console.error(`Error parsing line ${i}:`, error);
        continue;
      }
    }
    
    return questions;
  }

  // Helper function to parse CSV line handling quotes
  function parseCSVLine(line: string): string[] {
    const values = [];
    let current = '';
    let inQuotes = false;
    
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      const nextChar = line[i + 1];
      
      if (char === '"') {
        if (inQuotes && nextChar === '"') {
          // Escaped quote
          current += '"';
          i++; // Skip next quote
        } else {
          // Toggle quote state
          inQuotes = !inQuotes;
        }
      } else if (char === ',' && !inQuotes) {
        values.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    
    values.push(current.trim());
    return values.map(v => v.replace(/^["']|["']$/g, ''));
  }

  // Helper function to map question types
  function mapQuestionType(type: any): string {
    if (!type) return 'multiple_choice';
    
    const typeStr = type.toLowerCase();
    if (typeStr.includes('multiple') || typeStr.includes('choice')) return 'multiple_choice';
    if (typeStr.includes('true') || typeStr.includes('false')) return 'true_false';
    if (typeStr.includes('short') || typeStr.includes('fill')) return 'short_answer';
    if (typeStr.includes('essay') || typeStr.includes('long')) return 'essay';
    
    return 'multiple_choice'; // Default
  }

  // Helper function to parse question options
  function parseQuestionOptions(item: any): string[] | null {
    // Handle different option formats
    if (item.options && Array.isArray(item.options)) {
      return item.options.filter(opt => opt && opt.trim());
    }
    
    if (item.choices && Array.isArray(item.choices)) {
      return item.choices.filter(opt => opt && opt.trim());
    }
    
    // Handle option properties (A, B, C, D)
    const options = [];
    ['a', 'b', 'c', 'd', 'e'].forEach(letter => {
      const option = item[letter] || item[letter.toUpperCase()] || item[`option${letter.toUpperCase()}`];
      if (option && option.trim()) {
        options.push(option.trim());
      }
    });
    
    return options.length > 0 ? options : null;
  }

  // Helper function to parse correct answer
  function parseCorrectAnswer(item: any): string {
    if (item.correct) return item.correct;
    if (item.correctAnswer) return item.correctAnswer;
    if (item.answer) return item.answer;
    if (item.solution) return item.solution;
    
    return '';
  }

  // Helper function to parse QTI XML format
  function parseQTIXML(xmlContent: string): any[] {
    const questions = [];
    
    try {
      // Extract question items from QTI XML - handle both <item> and <assessmentItem> formats
      let itemMatches = xmlContent.match(/<item[^>]*>[\s\S]*?<\/item>/gi);
      
      // If no <item> found, try <assessmentItem> (QTI 2.1 format)
      if (!itemMatches) {
        itemMatches = xmlContent.match(/<assessmentItem[^>]*>[\s\S]*?<\/assessmentItem>/gi);
      }
      
      if (!itemMatches) return questions;
      
      itemMatches.forEach((itemXml, index) => {
        try {
          // Extract question title/identifier - handle both <item> and <assessmentItem>
          let titleMatch = itemXml.match(/<(?:item|assessmentItem)[^>]*title\s*=\s*["']([^"']*)/i);
          let identMatch = itemXml.match(/<(?:item|assessmentItem)[^>]*(?:ident|identifier)\s*=\s*["']([^"']*)/i);
          
          let questionText = '';
          let imageUrl = null;
          let options = [];
          let optionIds = [];
          let correctAnswer = '';
          
          // Check if this is QTI 2.1 format (assessmentItem)
          if (itemXml.includes('<assessmentItem')) {
            // QTI 2.1 format parsing
            
            // Extract question text from prompt
            const promptMatch = itemXml.match(/<prompt>([\s\S]*?)<\/prompt>/i);
            if (promptMatch) {
              let promptContent = promptMatch[1];
              
              // Extract image src before removing HTML tags
              const imgMatch = promptContent.match(/<img[^>]+src\s*=\s*["']([^"'\s>]+)/i);
              if (imgMatch) {
                imageUrl = imgMatch[1].replace('../', ''); // Remove ../ prefix
              }
              
              // Clean up HTML and extract text content while preserving rich formatting
              questionText = promptContent
                .replace(/<img[^>]*>/gi, '') // Remove img tags
                .replace(/<\/?(div|p|span|blockquote)[^>]*>/gi, ' ') // Replace block elements with spaces
                .replace(/<br\s*\/?>/gi, ' ') // Replace br with spaces
                // Preserve rich text formatting tags
                .replace(/<(sup|sub|strong|b|i|em)([^>]*)>/gi, '<$1>') // Clean attributes but keep formatting tags
                .replace(/<\/(sup|sub|strong|b|i|em)>/gi, '</$1>')
                // Remove all other HTML tags
                .replace(/<(?!\/?(?:sup|sub|strong|b|i|em)\b)[^>]*>/gi, '')
                .replace(/&lt;/g, '<')
                .replace(/&gt;/g, '>')
                .replace(/&amp;/g, '&')
                .replace(/&quot;/g, '"')
                .replace(/&#10;/g, ' ')
                .replace(/\s+/g, ' ') // Normalize whitespace
                .trim();
            }
            
            // Extract options from simpleChoice elements
            const choiceMatches = itemXml.match(/<simpleChoice[^>]*>[\s\S]*?<\/simpleChoice>/gi);
            if (choiceMatches) {
              choiceMatches.forEach(choiceXml => {
                const choiceIdentMatch = choiceXml.match(/identifier\s*=\s*["']([^"']*)/i);
                
                // Extract option text while preserving rich formatting
                let optionText = choiceXml
                  .replace(/<simpleChoice[^>]*>/gi, '')
                  .replace(/<\/simpleChoice>/gi, '')
                  .replace(/<\/?(div|p|span)[^>]*>/gi, ' ')
                  // Preserve rich text formatting tags
                  .replace(/<(sup|sub|strong|b|i|em)([^>]*)>/gi, '<$1>') // Clean attributes but keep formatting tags
                  .replace(/<\/(sup|sub|strong|b|i|em)>/gi, '</$1>')
                  // Remove all other HTML tags
                  .replace(/<(?!\/?(?:sup|sub|strong|b|i|em)\b)[^>]*>/gi, '')
                  .replace(/&lt;/g, '<')
                  .replace(/&gt;/g, '>')
                  .replace(/&amp;/g, '&')
                  .replace(/&quot;/g, '"')
                  .replace(/\s+/g, ' ')
                  .trim();
                
                if (optionText && choiceIdentMatch) {
                  options.push(optionText);
                  optionIds.push(choiceIdentMatch[1]);
                }
              });
            }
            
            // Find correct answer from correctResponse
            const correctResponseMatch = itemXml.match(/<correctResponse>\s*<value>([^<]*)<\/value>\s*<\/correctResponse>/i);
            if (correctResponseMatch) {
              const correctId = correctResponseMatch[1].trim();
              const correctIndex = optionIds.indexOf(correctId);
              if (correctIndex >= 0 && correctIndex < options.length) {
                correctAnswer = options[correctIndex];
              }
            }
            
          } else {
            // Original QTI 1.x format parsing (mattext, response_label, etc.)
            
            // Extract question text from CDATA sections in mattext
            const mattextMatches = itemXml.match(/<mattext[^>]*>[\s\S]*?<\/mattext>/gi);
            
            if (mattextMatches && mattextMatches.length > 0) {
              // Process the first mattext which typically contains the question
              let mattextContent = mattextMatches[0];
              
              // Extract CDATA content
              const cdataMatch = mattextContent.match(/<!\[CDATA\[([\s\S]*?)\]\]>/);
              if (cdataMatch) {
                let htmlContent = cdataMatch[1];
                
                // Extract image src before removing HTML tags
                const imgMatch = htmlContent.match(/<img[^>]+src\s*=\s*["']?([^"'\s>]+)/i);
                if (imgMatch) {
                  imageUrl = imgMatch[1];
                }
                
                // Clean up HTML and extract text content while preserving rich formatting
                questionText = htmlContent
                  .replace(/<img[^>]*>/gi, '') // Remove img tags
                  .replace(/<\/?(div|p|span|blockquote)[^>]*>/gi, ' ') // Replace block elements with spaces
                  .replace(/<br\s*\/?>/gi, ' ') // Replace br with spaces
                  // Preserve rich text formatting tags
                  .replace(/<(sup|sub|strong|b|i|em)([^>]*)>/gi, '<$1>') // Clean attributes but keep formatting tags
                  .replace(/<\/(sup|sub|strong|b|i|em)>/gi, '</$1>')
                  // Remove all other HTML tags
                  .replace(/<(?!\/?(?:sup|sub|strong|b|i|em)\b)[^>]*>/gi, '')
                  .replace(/&lt;/g, '<')
                  .replace(/&gt;/g, '>')
                  .replace(/&amp;/g, '&')
                  .replace(/&quot;/g, '"')
                  .replace(/&#10;/g, ' ')
                  .replace(/\s+/g, ' ') // Normalize whitespace
                  .trim();
              } else {
                // Fallback: extract text without CDATA
                questionText = mattextContent
                  .replace(/<mattext[^>]*>/gi, '')
                  .replace(/<\/mattext>/gi, '')
                  .replace(/<[^>]*>/g, '')
                  .replace(/&lt;/g, '<')
                  .replace(/&gt;/g, '>')
                  .replace(/&amp;/g, '&')
                  .replace(/&quot;/g, '"')
                  .replace(/\s+/g, ' ')
                  .trim();
              }
            }
            
            // Extract multiple choice options
            const responseMatches = itemXml.match(/<response_label[^>]*>[\s\S]*?<\/response_label>/gi);
            
            if (responseMatches) {
              responseMatches.forEach(responseXml => {
                const optionIdentMatch = responseXml.match(/ident\s*=\s*["']([^"']*)/i);
                const optionMattextMatch = responseXml.match(/<mattext[^>]*>([\s\S]*?)<\/mattext>/i);
                
                if (optionMattextMatch) {
                  let optionContent = optionMattextMatch[1];
                  
                  // Handle CDATA in options
                  const optionCdataMatch = optionContent.match(/<!\[CDATA\[([\s\S]*?)\]\]>/);
                  if (optionCdataMatch) {
                    optionContent = optionCdataMatch[1];
                  }
                  
                  const optionText = optionContent
                    // Preserve rich text formatting tags
                    .replace(/<(sup|sub|strong|b|i|em)([^>]*)>/gi, '<$1>') // Clean attributes but keep formatting tags
                    .replace(/<\/(sup|sub|strong|b|i|em)>/gi, '</$1>')
                    // Remove all other HTML tags
                    .replace(/<(?!\/?(?:sup|sub|strong|b|i|em)\b)[^>]*>/gi, '')
                    .replace(/&lt;/g, '<')
                    .replace(/&gt;/g, '>')
                    .replace(/&amp;/g, '&')
                    .replace(/&quot;/g, '"')
                    .replace(/\s+/g, ' ')
                    .trim();
                  
                  if (optionText) {
                    options.push(optionText);
                    if (optionIdentMatch) {
                      optionIds.push(optionIdentMatch[1]);
                    }
                  }
                }
              });
            }
            
            // Find correct answer
            const responseProcMatch = itemXml.match(/<resprocessing>[\s\S]*?<\/resprocessing>/i);
            if (responseProcMatch) {
              const correctResponseMatch = responseProcMatch[0].match(/<varequal[^>]*>(.*?)<\/varequal>/i);
              if (correctResponseMatch) {
                const correctId = correctResponseMatch[1].trim();
                const correctIndex = optionIds.indexOf(correctId);
                if (correctIndex >= 0 && correctIndex < options.length) {
                  correctAnswer = options[correctIndex];
                }
              }
            }
          }
          
          // Determine question type
          let questionType = 'multiple_choice';
          if (options.length === 0) {
            questionType = 'short_answer';
          } else if (options.length === 2 && 
                     (options.some(opt => opt.toLowerCase().includes('true')) || 
                      options.some(opt => opt.toLowerCase().includes('false')))) {
            questionType = 'true_false';
          }
          
          // Only add question if we have meaningful content
          if (questionText && questionText.length > 10) {
            const question = {
              title: titleMatch?.[1] || identMatch?.[1] || `Question ${index + 1}`,
              content: questionText,
              type: questionType,
              options: options.length > 0 ? options : null,
              correctAnswer: correctAnswer,
              imageUrl: imageUrl,
              explanation: null,
              questionSource: null
            };
            
            questions.push(question);
            console.log(`Parsed question ${index + 1}: "${questionText.substring(0, 50)}..."`);
          }
        } catch (error) {
          console.error(`Error parsing question ${index + 1}:`, error);
        }
      });
      
    } catch (error) {
      console.error('Error parsing QTI XML:', error);
    }
    
    console.log(`Successfully extracted ${questions.length} valid questions from QTI XML`);
    return questions;
  }

  // Quiz routes
  app.get("/api/quizzes", async (req, res) => {
    try {
      const createdBy = req.query.createdBy as string;
      const includeRemedial = req.query.includeRemedial === 'true';
      const quizzes = await storage.getQuizzes(createdBy, includeRemedial);
      res.json(quizzes);
    } catch (error) {
      res.status(500).json({ message: "Failed to get quizzes" });
    }
  });

  app.get("/api/quizzes/remedial", async (req, res) => {
    try {
      const createdBy = req.query.createdBy as string;
      const remedialQuizzes = await storage.getRemedialQuizzes(createdBy);
      res.json(remedialQuizzes);
    } catch (error) {
      res.status(500).json({ message: "Failed to get remedial quizzes" });
    }
  });

  app.get("/api/quizzes/archived", async (req, res) => {
    try {
      console.log("Fetching archived quizzes...");
      const archivedQuizzes = await storage.getArchivedQuizzes();
      console.log(`Found ${archivedQuizzes.length} archived quizzes`);
      res.json(archivedQuizzes);
    } catch (error) {
      console.error("Error getting archived quizzes:", error);
      res.status(500).json({ message: "Failed to get archived quizzes" });
    }
  });

  app.get("/api/quizzes/:id", async (req, res) => {
    try {
      const quiz = await storage.getQuiz(req.params.id);
      if (!quiz) {
        return res.status(404).json({ message: "Quiz not found" });
      }
      res.json(quiz);
    } catch (error) {
      res.status(500).json({ message: "Failed to get quiz" });
    }
  });

  app.get("/api/quizzes/:id/questions", async (req, res) => {
    try {
      const quiz = await storage.getQuizWithQuestions(req.params.id);
      if (!quiz) {
        return res.status(404).json({ message: "Quiz not found" });
      }
      res.json(quiz);
    } catch (error) {
      res.status(500).json({ message: "Failed to get quiz questions" });
    }
  });

  app.post("/api/quizzes", async (req, res) => {
    try {
      // Add createdBy from authenticated user session
      const userId = (req.session as any).userId;
      if (!userId) {
        return res.status(401).json({ message: "User not authenticated" });
      }
      
      const requestWithUser = {
        ...req.body,
        createdBy: userId
      };
      
      const quizData = insertQuizSchema.parse(requestWithUser);
      
      // Validate difficulty distribution adds up to 100%
      const { easyPercentage = 0, mediumPercentage = 0, hardPercentage = 0 } = quizData;
      const totalPercentage = (easyPercentage || 0) + (mediumPercentage || 0) + (hardPercentage || 0);
      if (totalPercentage !== 100) {
        return res.status(400).json({ 
          message: "Difficulty percentages must add up to 100%",
          current: totalPercentage
        });
      }
      
      // Include selectedChapters and selectedObjectives from request body
      const extendedQuizData = {
        ...quizData,
        selectedChapters: req.body.selectedChapters,
        selectedObjectives: req.body.selectedObjectives
      };
      
      // Use the new method that creates quiz with questions
      const quiz = await storage.createQuizWithQuestions(extendedQuizData);
      res.status(201).json(quiz);
    } catch (error) {
      console.error("Quiz creation error:", error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      
      if (errorMessage.includes('Not enough questions') || errorMessage.includes('No questions available')) {
        return res.status(400).json({ 
          message: errorMessage.includes('Not enough questions') ? errorMessage : "No questions available for the specified criteria. Please add questions or change your selection.",
          error: errorMessage,
          suggestion: "Try selecting fewer questions, different chapters, or assign more questions to your selected chapters and learning objectives."
        });
      }
      
      res.status(400).json({ 
        message: "Failed to create quiz. Please try again.",
        error: errorMessage
      });
    }
  });

  app.put("/api/quizzes/:id", async (req, res) => {
    try {
      const quiz = await storage.updateQuiz(req.params.id, req.body);
      res.json(quiz);
    } catch (error) {
      res.status(400).json({ message: "Failed to update quiz" });
    }
  });

  app.delete("/api/quizzes/:id", async (req, res) => {
    try {
      await storage.deleteQuiz(req.params.id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete quiz" });
    }
  });


  app.put("/api/quizzes/:id/archive", async (req, res) => {
    try {
      const quiz = await storage.archiveQuiz(req.params.id);
      res.json(quiz);
    } catch (error) {
      res.status(500).json({ message: "Failed to archive quiz" });
    }
  });

  app.put("/api/quizzes/:id/unarchive", async (req, res) => {
    try {
      const quiz = await storage.unarchiveQuiz(req.params.id);
      res.json(quiz);
    } catch (error) {
      res.status(500).json({ message: "Failed to unarchive quiz" });
    }
  });

  // Quiz question management
  app.post("/api/quizzes/:id/questions", async (req, res) => {
    try {
      const { questionIds } = req.body;
      await storage.addQuestionsToQuiz(req.params.id, questionIds);
      res.status(201).json({ message: "Questions added to quiz" });
    } catch (error) {
      res.status(500).json({ message: "Failed to add questions to quiz" });
    }
  });

  app.delete("/api/quizzes/:quizId/questions/:questionId", async (req, res) => {
    try {
      await storage.removeQuestionFromQuiz(req.params.quizId, req.params.questionId);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to remove question from quiz" });
    }
  });

  // Quiz assignment to classes
  app.post("/api/quizzes/:id/assign", async (req, res) => {
    try {
      const { classId } = req.body;
      if (!classId) {
        return res.status(400).json({ message: "Class ID is required" });
      }

      const updatedQuiz = await storage.assignQuizToClass(req.params.id, classId);
      res.json(updatedQuiz);
    } catch (error) {
      console.error("Quiz assignment error:", error);
      res.status(500).json({ message: "Failed to assign quiz to class" });
    }
  });

  // Cleanup duplicate attempts for a quiz
  app.post("/api/quizzes/:quizId/cleanup", async (req, res) => {
    try {
      await storage.cleanupDuplicateAttempts(req.params.quizId);
      res.json({ message: "Duplicate attempts cleaned up successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to cleanup attempts" });
    }
  });

  // Get all attempts for a specific quiz  
  app.get("/api/quizzes/:quizId/attempts", async (req, res) => {
    try {
      const attempts = await storage.getQuizAttempts(req.params.quizId);
      res.json(attempts);
    } catch (error) {
      res.status(500).json({ message: "Failed to get quiz attempts" });
    }
  });

  // Get all students from assigned class with their attempts (if any)
  app.get("/api/quizzes/:quizId/students", async (req, res) => {
    try {
      const studentsWithAttempts = await storage.getQuizAttemptsWithAllStudents(req.params.quizId);
      res.json(studentsWithAttempts);
    } catch (error) {
      res.status(500).json({ message: "Failed to get quiz students" });
    }
  });

  // Student quiz attempts
  app.get("/api/students/:studentId/attempts", async (req, res) => {
    try {
      const quizId = req.query.quizId as string;
      console.log(`Route: GET /api/students/${req.params.studentId}/attempts?quizId=${quizId}`);
      
      const attempts = await storage.getStudentAttempts(req.params.studentId, quizId);
      console.log(`Route: Found ${attempts.length} attempts`);
      
      res.json(attempts);
    } catch (error) {
      console.error("Get student attempts error:", error);
      res.status(500).json({ message: "Failed to get student attempts" });
    }
  });

  app.post("/api/attempts", async (req, res) => {
    try {
      const attemptData = insertStudentQuizAttemptSchema.parse(req.body);
      const attempt = await storage.createAttempt(attemptData);
      res.status(201).json(attempt);
    } catch (error) {
      res.status(400).json({ message: "Invalid attempt data" });
    }
  });

  app.put("/api/attempts/:id", async (req, res) => {
    try {
      console.log("PUT /api/attempts/:id called with:", {
        id: req.params.id,
        body: req.body
      });
      
      // Convert ISO string back to Date object for database
      const updateData = { ...req.body };
      if (updateData.completedAt && typeof updateData.completedAt === 'string') {
        updateData.completedAt = new Date(updateData.completedAt);
      }
      
      const attempt = await storage.updateAttempt(req.params.id, updateData);
      console.log("Attempt updated successfully:", attempt);
      res.json(attempt);
    } catch (error) {
      console.error("Error updating attempt:", error);
      res.status(400).json({ 
        message: "Failed to update attempt", 
        error: error instanceof Error ? error.message : String(error) 
      });
    }
  });

  app.get("/api/attempts/:id", async (req, res) => {
    try {
      const attempt = await storage.getAttemptWithAnswers(req.params.id);
      if (!attempt) {
        return res.status(404).json({ message: "Attempt not found" });
      }
      res.json(attempt);
    } catch (error) {
      res.status(500).json({ message: "Failed to get attempt" });
    }
  });

  // Student answers
  app.post("/api/answers", async (req, res) => {
    try {
      const answerData = insertStudentAnswerSchema.parse(req.body);
      const answer = await storage.submitAnswer(answerData);
      res.status(201).json(answer);
    } catch (error) {
      res.status(400).json({ message: "Invalid answer data" });
    }
  });

  app.get("/api/attempts/:attemptId/answers", async (req, res) => {
    try {
      const answers = await storage.getStudentAnswers(req.params.attemptId);
      res.json(answers);
    } catch (error) {
      res.status(500).json({ message: "Failed to get student answers" });
    }
  });

  // Student progress and analytics
  app.get("/api/students/:studentId/progress", async (req, res) => {
    try {
      const subjectId = req.query.subjectId as string;
      const progress = await storage.getStudentProgress(req.params.studentId, subjectId);
      res.json(progress);
    } catch (error) {
      res.status(500).json({ message: "Failed to get student progress" });
    }
  });

  app.get("/api/students/:studentId/stats", async (req, res) => {
    try {
      const stats = await storage.getStudentStats(req.params.studentId);
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Failed to get student stats" });
    }
  });

  app.get("/api/students/:studentId/learning-gaps", async (req, res) => {
    try {
      const subjectId = req.query.subjectId as string;
      if (!subjectId) {
        return res.status(400).json({ message: "Subject ID is required" });
      }
      const gaps = await storage.getLearningGaps(req.params.studentId, subjectId);
      res.json(gaps);
    } catch (error) {
      res.status(500).json({ message: "Failed to get learning gaps" });
    }
  });

  // Generate remedial quiz based on student's learning gaps
  app.post("/api/quizzes/:quizId/remedial/:studentId", isAuthenticated, async (req: any, res) => {
    try {
      const { quizId, studentId: targetStudentId } = req.params;
      const currentUserId = (req.session as any).userId;
      
      console.info(`[remedial] POST /api/quizzes/${quizId}/remedial/${targetStudentId}`);
      
      // Get the original quiz to determine subject
      const originalQuiz = await storage.getQuiz(quizId);
      if (!originalQuiz) {
        return res.status(404).json({ message: "Original quiz not found" });
      }

      // Authorization: Only quiz creator can generate remedial quizzes
      if (originalQuiz.createdBy !== currentUserId) {
        return res.status(403).json({ message: "Only the quiz creator can generate remedial quizzes" });
      }
      
      // Get THIS SPECIFIC student's learning gaps from the original quiz ONLY
      const targetStudentGaps = await storage.getLearningGaps(targetStudentId, originalQuiz.subjectId, quizId);
      const targetStudentFilteredGaps = targetStudentGaps.filter(gap => Boolean(gap.hasGap) === true && gap.questionsAttempted >= 1);
      
      console.info(`[remedial] Student ${targetStudentId} all gaps (before filtering):`, targetStudentGaps.map(g => ({ 
        id: g.learningObjectiveId, 
        name: g.objectiveName, 
        hasGap: g.hasGap, 
        questionsAttempted: g.questionsAttempted,
        questionsCorrect: g.questionsCorrect,
        performance: g.questionsAttempted > 0 ? Math.round((g.questionsCorrect / g.questionsAttempted) * 100) : 0
      })));
      console.info(`[remedial] Student ${targetStudentId} filtered gaps:`, targetStudentFilteredGaps.map(g => ({ 
        id: g.learningObjectiveId, 
        name: g.objectiveName, 
        hasGap: g.hasGap, 
        questionsAttempted: g.questionsAttempted,
        questionsCorrect: g.questionsCorrect,
        performance: g.questionsAttempted > 0 ? Math.round((g.questionsCorrect / g.questionsAttempted) * 100) : 0
      })));
      
      if (targetStudentFilteredGaps.length === 0) {
        return res.status(400).json({ message: "No learning gaps found for remedial quiz generation" });
      }
      
      // Create learning gap fingerprint for THIS SPECIFIC student - no contamination
      const targetStudentObjectiveIds = [...new Set(targetStudentFilteredGaps.map(gap => gap.learningObjectiveId))].sort();
      const targetStudentFingerprint = targetStudentObjectiveIds.join('|');
      
      console.info(`[remedial] Student ${targetStudentId} objective IDs: [${targetStudentObjectiveIds.join(', ')}]`);
      console.info(`[remedial] Student ${targetStudentId} fingerprint: "${targetStudentFingerprint}"`);
      
      
      // Check if a remedial quiz already exists for this EXACT gap pattern
      const existingQuizzes = await storage.getQuizzes();
      const existingRemedialQuiz = existingQuizzes.find(quiz => {
        if (!quiz.isRemedial || quiz.originalQuizId !== quizId || !quiz.description) {
          return false;
        }
        // Extract fingerprint from description and compare exactly
        const patternMatch = quiz.description.match(/Pattern: ([^|]+(?:\|[^|]+)*)/); 
        const existingFingerprint = patternMatch ? patternMatch[1] : null;
        return existingFingerprint === targetStudentFingerprint;
      });
      
      let remedialQuiz;
      let allQuestions: string[] = []; // Declare at function scope
      
      if (existingRemedialQuiz) {
        // Use existing quiz that matches this gap pattern
        remedialQuiz = existingRemedialQuiz;
        console.info(`[remedial] Reusing existing remedial quiz for fingerprint: "${targetStudentFingerprint}"`);
        
        // Check if the requesting student is already assigned to this existing quiz
        const studentsAssignedToQuiz = await storage.getStudentsAssignedToQuiz(existingRemedialQuiz.id);
        const isStudentAlreadyAssigned = studentsAssignedToQuiz.some(s => s.id === targetStudentId);
        
        if (!isStudentAlreadyAssigned) {
          console.info(`[remedial] Assigning existing remedial quiz to student: ${targetStudentId}`);
          await storage.assignQuizToStudent(existingRemedialQuiz.id, targetStudentId);
        }
      } else {
        // Generate questions for each learning gap (2 easy, 1 medium, 1 hard)
        
        for (const gap of targetStudentFilteredGaps) {
          const questionsResult = await storage.getQuestions({
            learningObjectiveId: gap.learningObjectiveId,
            subjectId: originalQuiz.subjectId
          });
          
          // Filter by difficulty
          const easyQuestions = questionsResult.questions.filter(q => q.difficulty === 'easy');
          const mediumQuestions = questionsResult.questions.filter(q => q.difficulty === 'medium');
          const hardQuestions = questionsResult.questions.filter(q => q.difficulty === 'hard');
          
          // Select 2 easy, 1 medium, 1 hard (or as many as available)
          const selectedEasy = easyQuestions.slice(0, 2).map(q => q.id);
          const selectedMedium = mediumQuestions.slice(0, 1).map(q => q.id);
          const selectedHard = hardQuestions.slice(0, 1).map(q => q.id);
          
          allQuestions.push(...selectedEasy, ...selectedMedium, ...selectedHard);
        }
        
        if (allQuestions.length === 0) {
          return res.status(400).json({ message: "No suitable questions found for remedial quiz" });
        }
        
        // Create descriptive title based on learning objectives
        const objectiveNames = targetStudentFilteredGaps.map(gap => gap.objectiveName).slice(0, 2); // Limit to first 2 for readability
        const titleSuffix = objectiveNames.length > 1 
          ? `${objectiveNames[0]} & ${targetStudentFilteredGaps.length - 1} more`
          : objectiveNames[0] || 'Learning Gaps';
        
        // Create new remedial quiz
        remedialQuiz = await storage.createQuiz({
          title: `Remedial: ${titleSuffix}`,
          description: `Learning gaps: ${targetStudentFilteredGaps.map(g => g.objectiveName).join(', ')} | Pattern: ${targetStudentFingerprint}`,
          subjectId: originalQuiz.subjectId,
          classId: originalQuiz.classId, // Inherit class assignment from original quiz
          chapterId: originalQuiz.chapterId,
          timeLimit: Math.max(30, Math.ceil(allQuestions.length * 2)), // 2 minutes per question, minimum 30
          totalPoints: allQuestions.length,
          passingScore: 70,
          isActive: true,
          instructions: `This quiz focuses on specific learning areas where you need additional practice: ${targetStudentFilteredGaps.map(g => g.objectiveName).join(', ')}. Take your time and review the explanations.`,
          easyPercentage: 50,
          mediumPercentage: 25,
          hardPercentage: 25,
          isRemedial: true,
          originalQuizId: quizId,
          targetStudentId: null, // Remove individual targeting
          createdBy: originalQuiz.createdBy
        });
        
        // Add questions to the quiz
        await storage.addQuestionsToQuiz(remedialQuiz.id, allQuestions);
        
        // Update total points based on actual question points
        const quizQuestions = await storage.getQuizQuestions(remedialQuiz.id);
        const totalPoints = quizQuestions.reduce((sum, qq) => sum + (qq.points || 1), 0);
        await storage.updateQuiz(remedialQuiz.id, { totalPoints });
        
        // Assign to the student who requested the remedial quiz
        console.info(`[remedial] Created new remedial quiz for fingerprint: "${targetStudentFingerprint}"`);
        console.info(`[remedial] Assigning new remedial quiz to student: ${targetStudentId}`);
        await storage.assignQuizToStudent(remedialQuiz.id, targetStudentId);
      }
      
      // Check for other students in the same class with matching learning gaps and assign them too
      const allClasses = await storage.getAllClasses();
      let studentsWithSameGaps = [targetStudentId]; // Start with the requesting student
      let studentsToAssign: string[] = []; // Students who need to be assigned to this remedial quiz
      
      for (const classItem of allClasses) {
        if (classItem.subjectId === originalQuiz.subjectId) {
          const classStudents = await storage.getStudentsByClass(classItem.id);
          
          for (const classStudent of classStudents) {
            if (classStudent.id !== targetStudentId) {
              // Check if this student has the same learning gaps
              const studentGaps = await storage.getLearningGaps(classStudent.id, originalQuiz.subjectId);
              const studentFilteredGaps = studentGaps.filter(gap => Boolean(gap.hasGap) === true && gap.questionsAttempted >= 1);
              // Use same standardized fingerprint calculation
              const studentObjectiveIds = [...new Set(studentFilteredGaps.map(gap => gap.learningObjectiveId))].sort();
              const studentFingerprint = studentObjectiveIds.join('|');
              
              console.info(`[remedial] Comparing student ${classStudent.id} fingerprint: "${studentFingerprint}" vs "${targetStudentFingerprint}"`);
              
              if (studentFingerprint === targetStudentFingerprint && studentFingerprint !== '') {
                console.info(`[remedial] Match found! Student ${classStudent.id} has same learning gaps`);
                studentsWithSameGaps.push(classStudent.id);
                studentsToAssign.push(classStudent.id);
              } else {
                console.info(`[remedial] No match for student ${classStudent.id}`);
              }
            }
          }
        }
      }
      
      // Assign the remedial quiz to all students with matching learning gaps
      if (studentsToAssign.length > 0) {
        console.info(`[remedial] Assigning remedial quiz to ${studentsToAssign.length} additional students with matching gaps`);
        await storage.assignQuizToStudents(remedialQuiz.id, studentsToAssign);
      }
      
      console.info(`[remedial] Total students with matching fingerprint "${targetStudentFingerprint}": ${studentsWithSameGaps.length}`);
      console.info(`[remedial] All students with matching gaps now have individual access to this remedial quiz`);
      
      res.json({
        success: true,
        message: "Remedial quiz generated successfully",
        quiz: remedialQuiz,
        questionsGenerated: existingRemedialQuiz ? 'reused' : allQuestions.length,
        learningGapsAddressed: targetStudentFilteredGaps.length,
        studentsWithMatchingGaps: studentsWithSameGaps.length,
        reusedExisting: !!existingRemedialQuiz,
        gapFingerprint: targetStudentFingerprint, // Add for debugging
        ...(process.env.NODE_ENV === 'development' && {
          debug: {
            gapIds: targetStudentObjectiveIds,
            fingerprint: targetStudentFingerprint,
            matchedQuizId: existingRemedialQuiz?.id || null
          }
        })
      });
      
    } catch (error) {
      console.error("Error generating remedial quiz:", error);
      res.status(500).json({ message: "Failed to generate remedial quiz" });
    }
  });

  // Bulk generate remedial quizzes for all students in a class
  app.post("/api/quizzes/:quizId/remedial-bulk", isAuthenticated, async (req: any, res) => {
    try {
      const { quizId } = req.params;
      const { classId } = req.body;
      const currentUserId = (req.session as any).userId;
      
      console.info(`[remedial-bulk] POST /api/quizzes/${quizId}/remedial-bulk for class ${classId}`);
      
      // Get the original quiz to determine subject
      const originalQuiz = await storage.getQuiz(quizId);
      if (!originalQuiz) {
        return res.status(404).json({ message: "Original quiz not found" });
      }

      // Authorization: Only quiz creator can generate remedial quizzes
      if (originalQuiz.createdBy !== currentUserId) {
        return res.status(403).json({ message: "Only the quiz creator can generate remedial quizzes" });
      }

      // Validate classId matches the quiz's assigned class
      if (!originalQuiz.classId || originalQuiz.classId !== classId) {
        return res.status(400).json({ message: "Invalid class ID for this quiz" });
      }

      // Additional authorization: For cross-class operations, verify the user is also the teacher of the class
      // (Quiz creator already verified above, but for bulk operations we want to ensure they can modify the class)
      const classInfo = await storage.getClass(classId);
      if (!classInfo) {
        return res.status(404).json({ message: "Class not found" });
      }
      
      // Allow if user is either the quiz creator (already verified) OR the class teacher
      // Quiz creators have the right to generate remedial content for their own quizzes
      
      // Get all students in the class
      const classStudents = await storage.getStudentsByClass(classId);
      if (classStudents.length === 0) {
        return res.status(400).json({ message: "No students found in this class" });
      }
      
      console.info(`[remedial-bulk] Processing ${classStudents.length} students in class`);
      
      const results = {
        processedStudents: 0,
        generatedQuizzes: 0,
        reusedQuizzes: 0,
        studentsWithNoGaps: 0,
        uniqueFingerprints: new Set<string>(),
        studentResults: [] as any[]
      };
      
      // Process each student to find their learning gaps
      for (const student of classStudents) {
        console.info(`[remedial-bulk] Processing student: ${student.name} (${student.id})`);
        results.processedStudents++;
        
        try {
          // Get THIS SPECIFIC student's learning gaps from the original quiz ONLY
          const studentGaps = await storage.getLearningGaps(student.id, originalQuiz.subjectId, quizId);
          const filteredGaps = studentGaps.filter(gap => Boolean(gap.hasGap) === true && gap.questionsAttempted >= 1);
          
          if (filteredGaps.length === 0) {
            console.info(`[remedial-bulk] Student ${student.id} has no learning gaps - skipping`);
            results.studentsWithNoGaps++;
            results.studentResults.push({
              studentId: student.id,
              studentName: student.name,
              status: 'no_gaps',
              message: 'No learning gaps found'
            });
            continue;
          }
          
          // Create learning gap fingerprint
          const objectiveIds = [...new Set(filteredGaps.map(gap => gap.learningObjectiveId))].sort();
          const fingerprint = objectiveIds.join('|');
          
          console.info(`[remedial-bulk] Student ${student.id} fingerprint: "${fingerprint}"`);
          results.uniqueFingerprints.add(fingerprint);
          
          // Check if a remedial quiz already exists for this fingerprint
          const existingQuizzes = await storage.getQuizzes();
          const existingRemedialQuiz = existingQuizzes.find(quiz => {
            if (!quiz.isRemedial || quiz.originalQuizId !== quizId || !quiz.description) {
              return false;
            }
            const patternMatch = quiz.description.match(/Pattern: ([^|]+(?:\|[^|]+)*)/); 
            const existingFingerprint = patternMatch ? patternMatch[1] : null;
            return existingFingerprint === fingerprint;
          });
          
          if (existingRemedialQuiz) {
            // Check if student is already assigned
            const studentsAssignedToQuiz = await storage.getStudentsAssignedToQuiz(existingRemedialQuiz.id);
            const isAlreadyAssigned = studentsAssignedToQuiz.some(s => s.id === student.id);
            
            if (!isAlreadyAssigned) {
              await storage.assignQuizToStudent(existingRemedialQuiz.id, student.id);
            }
            
            results.reusedQuizzes++;
            results.studentResults.push({
              studentId: student.id,
              studentName: student.name,
              status: 'reused_existing',
              quizId: existingRemedialQuiz.id,
              quizTitle: existingRemedialQuiz.title,
              fingerprint,
              learningGapsCount: filteredGaps.length
            });
            
            console.info(`[remedial-bulk] Assigned existing quiz to student ${student.id}`);
          } else {
            // Generate new remedial quiz
            const allQuestions: string[] = [];
            
            // Generate questions for each learning gap (2 easy, 1 medium, 1 hard)
            for (const gap of filteredGaps) {
              const questionsResult = await storage.getQuestions({
                learningObjectiveId: gap.learningObjectiveId,
                subjectId: originalQuiz.subjectId
              });
              
              const easyQuestions = questionsResult.questions.filter(q => q.difficulty === 'easy');
              const mediumQuestions = questionsResult.questions.filter(q => q.difficulty === 'medium');
              const hardQuestions = questionsResult.questions.filter(q => q.difficulty === 'hard');
              
              const selectedEasy = easyQuestions.slice(0, 2).map(q => q.id);
              const selectedMedium = mediumQuestions.slice(0, 1).map(q => q.id);
              const selectedHard = hardQuestions.slice(0, 1).map(q => q.id);
              
              allQuestions.push(...selectedEasy, ...selectedMedium, ...selectedHard);
            }
            
            if (allQuestions.length === 0) {
              results.studentResults.push({
                studentId: student.id,
                studentName: student.name,
                status: 'no_questions',
                message: 'No suitable questions found for remedial quiz'
              });
              continue;
            }
            
            // Create descriptive title
            const objectiveNames = filteredGaps.map(gap => gap.objectiveName).slice(0, 2);
            const titleSuffix = objectiveNames.length > 1 
              ? `${objectiveNames[0]} & ${filteredGaps.length - 1} more`
              : objectiveNames[0] || 'Learning Gaps';
            
            // Create new remedial quiz
            const newRemedialQuiz = await storage.createQuiz({
              title: `Remedial: ${titleSuffix}`,
              description: `Learning gaps: ${filteredGaps.map(g => g.objectiveName).join(', ')} | Pattern: ${fingerprint}`,
              subjectId: originalQuiz.subjectId,
              classId: originalQuiz.classId, // Inherit class assignment from original quiz
              chapterId: originalQuiz.chapterId,
              timeLimit: Math.max(30, Math.ceil(allQuestions.length * 2)),
              totalPoints: allQuestions.length,
              passingScore: 70,
              isActive: true,
              instructions: `This quiz focuses on specific learning areas where you need additional practice: ${filteredGaps.map(g => g.objectiveName).join(', ')}. Take your time and review the explanations.`,
              easyPercentage: 50,
              mediumPercentage: 25,
              hardPercentage: 25,
              isRemedial: true,
              originalQuizId: quizId,
              targetStudentId: null,
              createdBy: originalQuiz.createdBy
            });
            
            // Add questions to the quiz
            await storage.addQuestionsToQuiz(newRemedialQuiz.id, allQuestions);
            
            // Update total points based on actual question points
            const quizQuestions = await storage.getQuizQuestions(newRemedialQuiz.id);
            const totalPoints = quizQuestions.reduce((sum, qq) => sum + (qq.points || 1), 0);
            await storage.updateQuiz(newRemedialQuiz.id, { totalPoints });
            
            // Assign to student
            await storage.assignQuizToStudent(newRemedialQuiz.id, student.id);
            
            results.generatedQuizzes++;
            results.studentResults.push({
              studentId: student.id,
              studentName: student.name,
              status: 'generated_new',
              quizId: newRemedialQuiz.id,
              quizTitle: newRemedialQuiz.title,
              fingerprint,
              learningGapsCount: filteredGaps.length,
              questionsCount: allQuestions.length
            });
            
            console.info(`[remedial-bulk] Generated new quiz for student ${student.id}`);
          }
          
        } catch (studentError) {
          console.error(`[remedial-bulk] Error processing student ${student.id}:`, studentError);
          results.studentResults.push({
            studentId: student.id,
            studentName: student.name,
            status: 'error',
            message: studentError instanceof Error ? studentError.message : 'Unknown error'
          });
        }
      }
      
      console.info(`[remedial-bulk] Bulk generation complete. Generated: ${results.generatedQuizzes}, Reused: ${results.reusedQuizzes}, No gaps: ${results.studentsWithNoGaps}`);
      
      res.json({
        success: true,
        message: "Bulk remedial quiz generation completed",
        summary: {
          totalStudentsProcessed: results.processedStudents,
          generatedQuizzes: results.generatedQuizzes,
          reusedQuizzes: results.reusedQuizzes,
          studentsWithNoGaps: results.studentsWithNoGaps,
          uniqueFingerprintsFound: results.uniqueFingerprints.size
        },
        studentResults: results.studentResults
      });
      
    } catch (error) {
      console.error("Error in bulk remedial quiz generation:", error);
      res.status(500).json({ message: "Failed to generate bulk remedial quizzes" });
    }
  });

  app.get("/api/students/:studentId/attempts", async (req, res) => {
    try {
      const attempts = await storage.getStudentAttempts(req.params.studentId);
      res.json(attempts);
    } catch (error) {
      res.status(500).json({ message: "Failed to get student attempts" });
    }
  });

  // Subject statistics
  app.get("/api/subjects/:subjectId/stats", async (req, res) => {
    try {
      const stats = await storage.getSubjectStats(req.params.subjectId);
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Failed to get subject stats" });
    }
  });

  // Database seeding endpoint (protected) - Uses real curriculum data
  app.post('/api/admin/seed-database', isAuthenticated, async (req: any, res) => {
    try {
      // Import real curriculum seed function
      const { seedRealCurriculum, cleanMockData } = await import("./seed-real-curriculum");
      
      // Clean mock data first, then seed real curriculum
      await cleanMockData();
      await seedRealCurriculum();
      
      res.json({ 
        success: true, 
        message: "Database seeded successfully with your real Science Physics curriculum" 
      });
    } catch (error) {
      console.error("Database seeding error:", error);
      res.status(500).json({ 
        success: false, 
        message: "Failed to seed database", 
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Dashboard routes
  app.get("/api/dashboard/stats", async (req, res) => {
    try {
      const stats = await storage.getDashboardStats();
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Failed to get dashboard stats" });
    }
  });

  app.get("/api/dashboard/activities", async (req, res) => {
    try {
      const activities = await storage.getRecentActivities();
      res.json(activities);
    } catch (error) {
      res.status(500).json({ message: "Failed to get recent activities" });
    }
  });

  // Class management routes
  app.get("/api/classes", async (req, res) => {
    try {
      const classes = await storage.getAllClasses();
      res.json(classes);
    } catch (error) {
      console.error("Get classes error:", error);
      res.status(500).json({ message: "Failed to get classes" });
    }
  });

  app.get("/api/classes/:id", async (req, res) => {
    try {
      const classItem = await storage.getClass(req.params.id);
      if (!classItem) {
        return res.status(404).json({ message: "Class not found" });
      }
      res.json(classItem);
    } catch (error) {
      console.error("Get class error:", error);
      res.status(500).json({ message: "Failed to get class" });
    }
  });

  app.post("/api/classes", isAuthenticated, async (req: any, res) => {
    try {
      const classData = insertClassSchema.parse(req.body);
      const classItem = await storage.createClass(classData);
      res.status(201).json(classItem);
    } catch (error) {
      console.error("Create class error:", error);
      // Return more specific error message
      if (error instanceof Error) {
        res.status(400).json({ message: error.message });
      } else {
        res.status(400).json({ message: "Invalid class data" });
      }
    }
  });

  app.put("/api/classes/:id", async (req, res) => {
    try {
      // Remove timestamps and ID from update data to prevent conflicts
      const { id, createdAt, ...updateData } = req.body;
      const classItem = await storage.updateClass(req.params.id, updateData);
      res.json(classItem);
    } catch (error) {
      console.error("Update class error:", error);
      res.status(400).json({ message: "Failed to update class" });
    }
  });

  app.delete("/api/classes/:id", async (req, res) => {
    try {
      await storage.deleteClass(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Delete class error:", error);
      res.status(500).json({ message: "Failed to delete class" });
    }
  });

  // Student Performance Analytics
  app.get("/api/students/:id/performance", async (req, res) => {
    try {
      const { classId } = req.query;
      const studentPerformance = await storage.getStudentPerformance(req.params.id, classId as string);
      res.json(studentPerformance);
    } catch (error) {
      console.error("Get student performance error:", error);
      res.status(500).json({ message: "Failed to get student performance" });
    }
  });

  // Class Performance Analytics
  app.get("/api/classes/:id/performance", async (req, res) => {
    try {
      const classPerformance = await storage.getClassPerformance(req.params.id);
      res.json(classPerformance);
    } catch (error) {
      console.error("Get class performance error:", error);
      res.status(500).json({ message: "Failed to get class performance" });
    }
  });

  // Class enrollment routes
  app.get("/api/classes/:id/students", async (req, res) => {
    try {
      const classStudents = await storage.getClassStudents(req.params.id);
      res.json(classStudents);
    } catch (error) {
      console.error("Get class students error:", error);
      res.status(500).json({ message: "Failed to get class students" });
    }
  });

  // Student Performance Reporting routes
  
  // Shared report access - lookup student by email for a specific class
  // IMPORTANT: This route is PUBLIC and should NOT use authentication middleware
  app.get('/api/shared-report/:classId', async (req, res) => {
    try {
      const { classId } = req.params;
      const { email, quizId, reportType } = req.query;

      console.log(`[SHARED-REPORT] Request for classId: ${classId}, email: ${email}, quizId: ${quizId}`);

      if (!email) {
        console.log(`[SHARED-REPORT] Missing email parameter`);
        return res.status(400).json({ error: 'Email is required' });
      }

      // Find student by email in the specified class (with case-insensitive matching)
      const student = await storage.getStudentByEmailInClass(classId, email as string);
      
      if (!student) {
        console.log(`[SHARED-REPORT] Student not found: email=${email}, classId=${classId}`);
        return res.status(404).json({ error: 'Student not found in this class' });
      }

      console.log(`[SHARED-REPORT] Student found: ${student.id}, email: ${student.email}`);

      // Get the student's performance report with strengths and learning gaps
      // If quizId is provided, get specific quiz performance report
      let report;
      if (quizId) {
        console.log(`[SHARED-REPORT] Fetching specific quiz report for quizId: ${quizId}`);
        
        // Validate that the quiz exists first
        const quiz = await storage.getQuiz(quizId as string);
        if (!quiz) {
          console.log(`[SHARED-REPORT] Quiz not found: ${quizId}`);
          return res.status(404).json({ error: 'Quiz not found' });
        }
        
        report = await storage.getStudentPerformanceReport(student.id, classId, quizId as string);
      } else {
        console.log(`[SHARED-REPORT] Fetching general performance report`);
        report = await storage.getStudentPerformance(student.id, classId);
      }
      
      console.log(`[SHARED-REPORT] Report generated successfully`);
      res.json(report);
    } catch (error) {
      console.error('Error fetching shared student report:', error);
      res.status(500).json({ error: 'Failed to fetch student report' });
    }
  });

  app.get("/api/students/:studentId/performance-report/:classId", async (req, res) => {
    try {
      const { studentId, classId } = req.params;
      const { quizId } = req.query;
      const studentReportData = await storage.getStudentPerformanceReport(studentId, classId, quizId as string);
      res.json(studentReportData);
    } catch (error) {
      console.error("Get student performance report error:", error);
      res.status(500).json({ message: "Failed to get student performance report" });
    }
  });

  // Get quizzes for a specific class
  app.get("/api/classes/:classId/quizzes", async (req, res) => {
    try {
      const { classId } = req.params;
      const quizzes = await storage.getQuizzesByClass(classId);
      res.json(quizzes);
    } catch (error) {
      console.error("Get class quizzes error:", error);
      res.status(500).json({ message: "Failed to get class quizzes" });
    }
  });

  app.post("/api/reports/send-email", async (req, res) => {
    try {
      const { studentIds, recipients } = req.body;
      
      // Note: This is a placeholder for email functionality
      // In a real implementation, you would integrate with an email service like:
      // - SendGrid, Mailgun, AWS SES, etc.
      // For WhatsApp, you'd need to integrate with WhatsApp Business API
      
      console.log(`Sending performance reports to ${recipients} for students:`, studentIds);
      
      // Simulate email sending
      const emailResults = await Promise.all(
        studentIds.map(async (studentId: string) => {
          const student = await storage.getUser(studentId);
          if (!student) return { studentId, success: false, error: 'Student not found' };
          
          // Here you would send actual emails
          // await sendEmail(student, recipients);
          
          return { studentId, success: true };
        })
      );
      
      res.json({
        success: true,
        message: `Performance reports sent successfully to ${recipients}`,
        results: emailResults
      });
    } catch (error) {
      console.error("Send email error:", error);
      res.status(500).json({ message: "Failed to send emails" });
    }
  });

  // Student management routes
  app.get("/api/students", async (req, res) => {
    try {
      const students = await storage.getStudents();
      res.json(students);
    } catch (error) {
      console.error("Get students error:", error);
      res.status(500).json({ message: "Failed to get students" });
    }
  });

  app.put("/api/students/:id", async (req, res) => {
    try {
      // Ensure null values are explicitly handled for parent fields
      const updateData = { ...req.body };
      
      // Convert empty strings to null for parent contact fields
      if (updateData.parentEmail === "" || updateData.parentEmail === null) {
        updateData.parentEmail = null;
      }
      if (updateData.parentPhone === "" || updateData.parentPhone === null) {
        updateData.parentPhone = null;  
      }
      
      const updated = await storage.updateStudent(req.params.id, updateData);
      res.json(updated);
    } catch (error) {
      console.error("Update student error:", error);
      res.status(500).json({ message: "Failed to update student" });
    }
  });

  app.delete("/api/students/:id", async (req, res) => {
    try {
      await storage.deleteStudent(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Delete student error:", error);
      res.status(500).json({ message: "Failed to delete student" });
    }
  });

  app.post("/api/students", async (req, res) => {
    try {
      const { classId, ...userData } = req.body;
      const studentData = insertUserSchema.parse(userData);
      const student = await storage.createStudent({ ...studentData, classId });
      res.status(201).json(student);
    } catch (error) {
      console.error("Create student error:", error);
      res.status(400).json({ message: "Invalid student data" });
    }
  });

  app.post("/api/students/import", upload.single("file"), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const csvContent = req.file.buffer.toString();
      const lines = csvContent.split('\n').filter(line => line.trim());
      
      if (lines.length < 2) {
        return res.status(400).json({ message: "CSV file must have at least a header and one data row" });
      }

      const students = [];
      const errors = [];

      // Parse CSV properly handling quoted fields
      for (let i = 1; i < lines.length; i++) {
        try {
          const line = lines[i].trim();
          if (!line) continue;

          // Simple CSV parsing that handles quotes
          const values = [];
          let current = '';
          let inQuotes = false;
          
          for (let j = 0; j < line.length; j++) {
            const char = line[j];
            if (char === '"') {
              inQuotes = !inQuotes;
            } else if (char === ',' && !inQuotes) {
              values.push(current.trim());
              current = '';
            } else {
              current += char;
            }
          }
          values.push(current.trim()); // Don't forget the last value

          // Clean up quotes
          const cleanValues = values.map(v => v.replace(/^["']|["']$/g, ''));

          if (cleanValues.length < 2) {
            errors.push(`Row ${i + 1}: Insufficient columns (expected: name,email,parent_email,parent_phone,class_name)`);
            continue;
          }

          const [name, email, parentEmail, parentPhone, className] = cleanValues;

          if (!name || !email) {
            errors.push(`Row ${i + 1}: Missing required fields`);
            continue;
          }

          // Find class by name if provided
          let classId = undefined;
          if (className) {
            const allClasses = await storage.getAllClasses();
            const matchingClass = allClasses.find(c => c.name.toLowerCase() === className.toLowerCase());
            if (matchingClass) {
              classId = matchingClass.id;
            } else {
              errors.push(`Row ${i + 1}: Class '${className}' not found`);
              continue;
            }
          }

          students.push({
            name,
            email,
            parentEmail: parentEmail || undefined,
            parentPhone: parentPhone || undefined,
            password: email, // Default password as email
            role: "student",
            classId
          });

        } catch (error) {
          errors.push(`Row ${i + 1}: ${(error as Error).message}`);
        }
      }

      if (errors.length > 0) {
        return res.status(400).json({ message: "Import errors", errors });
      }

      // Create students
      let successCount = 0;
      let duplicateCount = 0;
      for (const studentData of students) {
        try {
          await storage.createStudent(studentData);
          successCount++;
        } catch (error: any) {
          if (error?.code === '23505' && error?.constraint === 'users_email_unique') {
            duplicateCount++;
            console.log(`Skipped duplicate email: ${studentData.email}`);
          } else {
            console.error("Error creating student:", error);
            errors.push(`Failed to create student ${studentData.name}: ${error.message}`);
          }
        }
      }

      const totalProcessed = successCount + duplicateCount;
      let message = `Successfully imported ${successCount} students`;
      if (duplicateCount > 0) {
        message += `, ${duplicateCount} already existed (skipped)`;
      }
      
      res.status(201).json({ 
        message,
        studentCount: successCount,
        duplicateCount,
        totalProcessed
      });

    } catch (error) {
      console.error("Import students error:", error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      res.status(500).json({ 
        message: "Failed to import students", 
        error: errorMessage,
        details: "Check server logs for more information"
      });
    }
  });

  // Class enrollment routes
  app.get("/api/classes/:id/students", async (req, res) => {
    try {
      const students = await storage.getStudentsByClass(req.params.id);
      res.json(students);
    } catch (error) {
      console.error("Get class students error:", error);
      res.status(500).json({ message: "Failed to get class students" });
    }
  });

  app.post("/api/classes/enroll", async (req, res) => {
    try {
      const { classId, studentId } = req.body;
      const enrollment = await storage.enrollStudent(classId, studentId);
      res.status(201).json(enrollment);
    } catch (error) {
      console.error("Enroll student error:", error);
      res.status(400).json({ message: "Failed to enroll student" });
    }
  });

  app.delete("/api/classes/unenroll", async (req, res) => {
    try {
      const { classId, studentId } = req.body;
      await storage.unenrollStudent(classId, studentId);
      res.status(204).send();
    } catch (error) {
      console.error("Unenroll student error:", error);
      res.status(500).json({ message: "Failed to unenroll student" });
    }
  });

  // Validate student email for quiz access
  app.post("/api/quizzes/:quizId/validate-student", async (req, res) => {
    try {
      const { quizId } = req.params;
      const { email } = req.body;

      if (!email) {
        return res.status(400).json({ message: "Email is required" });
      }

      // Get quiz and its assigned class
      const quiz = await storage.getQuiz(quizId);
      if (!quiz) {
        return res.status(404).json({ message: "Quiz not found" });
      }

      if (!quiz.classId) {
        return res.status(400).json({ message: "Quiz is not assigned to a class" });
      }

      // Find student by email in the assigned class
      const student = await storage.getStudentByEmailInClass(quiz.classId, email);
      if (!student) {
        return res.status(403).json({ message: "Student not found in this class or email not registered" });
      }

      res.json({ 
        success: true, 
        student: { 
          id: student.id, 
          name: student.name, 
          email: student.email,
          // Removed username field 
        } 
      });
    } catch (error) {
      console.error("Validate student error:", error);
      res.status(500).json({ message: "Failed to validate student" });
    }
  });

  // System settings routes
  app.get('/api/settings', isAuthenticated, async (req: any, res) => {
    try {
      const settings = await storage.getAllSystemSettings();
      res.json(settings);
    } catch (error) {
      console.error('Error fetching settings:', error);
      res.status(500).json({ message: 'Failed to fetch settings' });
    }
  });

  app.get('/api/settings/:key', isAuthenticated, async (req: any, res) => {
    try {
      const setting = await storage.getSystemSetting(req.params.key);
      if (!setting) {
        return res.status(404).json({ message: 'Setting not found' });
      }
      res.json(setting);
    } catch (error) {
      console.error('Error fetching setting:', error);
      res.status(500).json({ message: 'Failed to fetch setting' });
    }
  });

  app.post('/api/settings', isAuthenticated, async (req: any, res) => {
    try {
      const userId = (req.session as any).userId;
      const validatedData = insertSystemSettingSchema.parse({
        ...req.body,
        createdBy: userId
      });
      
      const setting = await storage.setSystemSetting(validatedData);
      res.json(setting);
    } catch (error) {
      console.error('Error creating setting:', error);
      res.status(500).json({ message: 'Failed to create setting' });
    }
  });

  app.put('/api/settings/:key', isAuthenticated, async (req: any, res) => {
    try {
      const { value } = req.body;
      const setting = await storage.updateSystemSetting(req.params.key, value);
      res.json(setting);
    } catch (error) {
      console.error('Error updating setting:', error);
      res.status(500).json({ message: 'Failed to update setting' });
    }
  });

  app.delete('/api/settings/:key', isAuthenticated, async (req: any, res) => {
    try {
      await storage.deleteSystemSetting(req.params.key);
      res.json({ message: 'Setting deleted successfully' });
    } catch (error) {
      console.error('Error deleting setting:', error);
      res.status(500).json({ message: 'Failed to delete setting' });
    }
  });

  // Email routes
  app.post('/api/email/send', isAuthenticated, async (req: any, res) => {
    try {
      const { to, subject, text, html } = req.body;
      
      // Get system email setting
      const systemEmailSetting = await storage.getSystemSetting('system_email');
      if (!systemEmailSetting) {
        return res.status(400).json({ message: 'System email not configured. Please set up your sending email address first.' });
      }

      const success = await sendEmail({
        to,
        from: systemEmailSetting.value,
        subject,
        text,
        html
      });

      if (success) {
        res.json({ message: 'Email sent successfully' });
      } else {
        res.status(500).json({ message: 'Failed to send email' });
      }
    } catch (error) {
      console.error('Error sending email:', error);
      res.status(500).json({ message: 'Failed to send email' });
    }
  });

  app.post('/api/email/send-quiz-result', isAuthenticated, async (req: any, res) => {
    try {
      const { studentEmail, studentName, quizTitle, score, totalQuestions } = req.body;
      
      // Get system email setting
      const systemEmailSetting = await storage.getSystemSetting('system_email');
      if (!systemEmailSetting) {
        return res.status(400).json({ message: 'System email not configured. Please set up your sending email address first.' });
      }

      const success = await sendQuizResultEmail(
        studentEmail,
        systemEmailSetting.value,
        studentName,
        quizTitle,
        score,
        totalQuestions
      );

      if (success) {
        res.json({ message: 'Quiz result email sent successfully' });
      } else {
        res.status(500).json({ message: 'Failed to send quiz result email' });
      }
    } catch (error) {
      console.error('Error sending quiz result email:', error);
      res.status(500).json({ message: 'Failed to send quiz result email' });
    }
  });

  app.post('/api/email/send-report', isAuthenticated, async (req: any, res) => {
    try {
      const { recipientEmail, recipientName, reportType, reportContent } = req.body;
      
      // Get system email setting
      const systemEmailSetting = await storage.getSystemSetting('system_email');
      if (!systemEmailSetting) {
        return res.status(400).json({ message: 'System email not configured. Please set up your sending email address first.' });
      }

      const success = await sendReportEmail(
        recipientEmail,
        systemEmailSetting.value,
        recipientName,
        reportType,
        reportContent
      );

      if (success) {
        res.json({ message: 'Report email sent successfully' });
      } else {
        res.status(500).json({ message: 'Failed to send report email' });
      }
    } catch (error) {
      console.error('Error sending report email:', error);
      res.status(500).json({ message: 'Failed to send report email' });
    }
  });

  // Send quiz invitations to all students in a class
  app.post('/api/quizzes/:quizId/send-student-notifications', isAuthenticated, async (req: any, res) => {
    try {
      const { quizId } = req.params;
      const currentUserId = (req.session as any).userId;

      // Get system email setting
      const systemEmailSetting = await storage.getSystemSetting('system_email');
      if (!systemEmailSetting?.value) {
        return res.status(400).json({ message: 'System email not configured. Please set up your sending email address first.' });
      }

      // Get quiz information
      const quiz = await storage.getQuiz(quizId);
      if (!quiz) {
        return res.status(404).json({ message: 'Quiz not found' });
      }

      // Authorization: Only quiz creator can send student notifications
      if (quiz.createdBy !== currentUserId) {
        return res.status(403).json({ message: 'Only the quiz creator can send student notifications' });
      }

      // Ensure all quizzes have a class assignment (both regular and remedial)
      if (!quiz.classId) {
        return res.status(400).json({ message: 'Quiz is not assigned to a class' });
      }

      // Verify the user is authorized for this class
      const classInfo = await storage.getClass(quiz.classId);
      if (!classInfo) {
        return res.status(404).json({ message: 'Class not found' });
      }
      
      if (classInfo.teacherId !== currentUserId) {
        return res.status(403).json({ message: 'Only the class teacher can send notifications to students' });
      }

      // Get class information  
      const className = classInfo?.name || 'Your Class';

      // Get students - use individual assignments for remedial quizzes, class enrollment for regular quizzes
      let students;
      
      if (quiz.isRemedial) {
        // For remedial quizzes, only email students individually assigned to this quiz
        students = await storage.getStudentsAssignedToQuiz(quizId);
        if (students.length === 0) {
          return res.status(400).json({ message: 'No students assigned to this remedial quiz' });
        }
      } else {
        // For regular quizzes, email all students in the class
        students = await storage.getStudentsByClass(quiz.classId);
        if (students.length === 0) {
          return res.status(400).json({ message: 'No students found in this class' });
        }
      }

      const quizUrl = `${req.get('origin') || req.get('host')}/quiz/${quizId}`;
      let emailsSent = 0;
      let emailsFailed = 0;

      // Send email to each student
      for (const student of students) {
        try {
          const success = await sendQuizInvitationEmail(
            student.email,
            systemEmailSetting.value,
            student.name,
            quiz.title,
            quizUrl,
            className
          );
          
          if (success) {
            emailsSent++;
          } else {
            emailsFailed++;
          }
        } catch (error) {
          console.error(`Failed to send quiz invitation to ${student.email}:`, error);
          emailsFailed++;
        }
      }

      res.json({
        message: 'Student quiz invitations processed',
        emailsSent,
        emailsFailed,
        totalStudents: students.length
      });

    } catch (error) {
      console.error('Error sending student quiz invitations:', error);
      res.status(500).json({ message: 'Failed to send student quiz invitations' });
    }
  });

  // Send report notifications to all parents in a class
  app.post('/api/reports/send-parent-notifications', isAuthenticated, async (req: any, res) => {
    try {
      const { classId, shareUrl, reportType } = req.body;

      // Get system email setting
      const systemEmailSetting = await storage.getSystemSetting('system_email');
      if (!systemEmailSetting) {
        return res.status(400).json({ message: 'System email not configured. Please set up your sending email address first.' });
      }

      // Get all students in the class
      const students = await storage.getClassStudents(classId);
      if (!students || students.length === 0) {
        return res.status(404).json({ message: 'No students found in this class' });
      }

      // Get class information for the email
      const classInfo = await storage.getClass(classId);
      const className = classInfo?.name || 'Your Class';

      // Filter students who have parent email addresses
      const studentsWithParentEmails = students.filter(student => student.parentEmail);
      
      if (studentsWithParentEmails.length === 0) {
        return res.status(400).json({ message: 'No parent email addresses found for students in this class' });
      }

      // Send emails to all parents
      let emailsSent = 0;
      let emailsFailed = 0;

      for (const student of studentsWithParentEmails) {
        const emailContent = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #333;">Student Performance Report Available</h2>
            <p>Dear Parent/Guardian,</p>
            <p>A new <strong>${reportType}</strong> performance report is now available for your child <strong>${student.name}</strong> in class <strong>${className}</strong>.</p>
            
            <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0; text-align: center;">
              <h3 style="margin: 0 0 15px 0; color: #2563eb;">Access Your Child's Report</h3>
              <a href="${shareUrl}" style="display: inline-block; background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">View Performance Report</a>
            </div>
            
            <p><strong>How to access the report:</strong></p>
            <ol style="color: #666;">
              <li>Click the button above or visit: <a href="${shareUrl}">${shareUrl}</a></li>
              <li>Enter your child's email address: <strong>${student.email}</strong></li>
              <li>View the detailed performance analysis</li>
            </ol>
            
            <p style="color: #666; font-size: 14px;">This report contains detailed information about your child's academic performance, learning objectives mastery, and personalized recommendations for improvement.</p>
            
            <p>If you have any questions about the report, please don't hesitate to contact us.</p>
            
            <p>Best regards,<br>
            <strong>EduAssess Pro Academic Team</strong></p>
            
            <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
            <p style="color: #999; font-size: 12px;">This is an automated notification. Please do not reply to this email.</p>
          </div>
        `;

        const success = await sendEmail({
          to: student.parentEmail!,
          from: systemEmailSetting.value,
          subject: `${reportType} Performance Report Available for ${student.name}`,
          html: emailContent,
          text: `
            Student Performance Report Available
            
            Dear Parent/Guardian,
            
            A new ${reportType} performance report is now available for your child ${student.name} in class ${className}.
            
            To access the report:
            1. Visit: ${shareUrl}
            2. Enter your child's email address: ${student.email}
            3. View the detailed performance analysis
            
            This report contains detailed information about your child's academic performance, learning objectives mastery, and personalized recommendations for improvement.
            
            If you have any questions about the report, please don't hesitate to contact us.
            
            Best regards,
            EduAssess Pro Academic Team
          `
        });

        if (success) {
          emailsSent++;
        } else {
          emailsFailed++;
        }
      }

      res.json({
        message: 'Parent notifications processed',
        emailsSent,
        emailsFailed,
        totalParents: studentsWithParentEmails.length,
        studentsWithoutParentEmails: students.length - studentsWithParentEmails.length
      });

    } catch (error) {
      console.error('Error sending parent notifications:', error);
      res.status(500).json({ message: 'Failed to send parent notifications' });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
