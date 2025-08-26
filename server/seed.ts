import { db } from "./db";
import { subjects, chapters, learningObjectives, users } from "@shared/schema";
import { eq } from "drizzle-orm";

export async function seedDatabase() {
  try {
    console.log("Starting database seeding...");

    // Check if teacher already exists, otherwise create one
    let teacher = (await db.select().from(users).where(eq(users.email, "teacher@school.edu")).limit(1))[0];
    
    if (!teacher) {
      [teacher] = await db.insert(users).values({
        email: "teacher@school.edu", 
        password: "hashedpassword", // In real app, this would be properly hashed
        role: "teacher",
        name: "Desmond Chan"
      }).returning();
    }

    // Create subjects
    // Check if subjects already exist, otherwise create them
    let mathSubject = (await db.select().from(subjects).where(eq(subjects.name, "Mathematics")).limit(1))[0];
    if (!mathSubject) {
      [mathSubject] = await db.insert(subjects).values({
        name: "Mathematics",
        description: "Core mathematics curriculum",
        createdBy: teacher.id
      }).returning();
    }

    let scienceSubject = (await db.select().from(subjects).where(eq(subjects.name, "Science")).limit(1))[0];
    if (!scienceSubject) {
      [scienceSubject] = await db.insert(subjects).values({
        name: "Science", 
        description: "General science curriculum",
        createdBy: teacher.id
      }).returning();
    }

    let englishSubject = (await db.select().from(subjects).where(eq(subjects.name, "English")).limit(1))[0];
    if (!englishSubject) {
      [englishSubject] = await db.insert(subjects).values({
        name: "English",
        description: "English language and literature",
        createdBy: teacher.id
      }).returning();
    }

    // Create Math chapters (check for existing first)
    let algebraChapter = (await db.select().from(chapters).where(eq(chapters.name, "Algebra")).limit(1))[0];
    if (!algebraChapter) {
      [algebraChapter] = await db.insert(chapters).values({
        name: "Algebra",
        description: "Basic algebraic concepts and operations",
        subjectId: mathSubject.id,
        orderIndex: 1
      }).returning();
    }

    let geometryChapter = (await db.select().from(chapters).where(eq(chapters.name, "Geometry")).limit(1))[0];
    if (!geometryChapter) {
      [geometryChapter] = await db.insert(chapters).values({
        name: "Geometry", 
        description: "Shapes, angles, and spatial relationships",
        subjectId: mathSubject.id,
        orderIndex: 2
      }).returning();
    }

    let statisticsChapter = (await db.select().from(chapters).where(eq(chapters.name, "Statistics")).limit(1))[0];
    if (!statisticsChapter) {
      [statisticsChapter] = await db.insert(chapters).values({
        name: "Statistics",
        description: "Data analysis and probability",
        subjectId: mathSubject.id,
        orderIndex: 3
      }).returning();
    }

    // Create Science chapters  
    let biologyChapter = (await db.select().from(chapters).where(eq(chapters.name, "Biology")).limit(1))[0];
    if (!biologyChapter) {
      [biologyChapter] = await db.insert(chapters).values({
        name: "Biology",
        description: "Living organisms and life processes",
        subjectId: scienceSubject.id,
        orderIndex: 1
      }).returning();
    }

    let physicsChapter = (await db.select().from(chapters).where(eq(chapters.name, "Physics")).limit(1))[0];
    if (!physicsChapter) {
      [physicsChapter] = await db.insert(chapters).values({
        name: "Physics",
        description: "Matter, energy, and motion",
        subjectId: scienceSubject.id,
        orderIndex: 2
      }).returning();
    }

    let chemistryChapter = (await db.select().from(chapters).where(eq(chapters.name, "Chemistry")).limit(1))[0];
    if (!chemistryChapter) {
      [chemistryChapter] = await db.insert(chapters).values({
        name: "Chemistry",
        description: "Chemical reactions and compounds",
        subjectId: scienceSubject.id,
        orderIndex: 3
      }).returning();
    }

    // Create English chapters
    let grammarChapter = (await db.select().from(chapters).where(eq(chapters.name, "Grammar")).limit(1))[0];
    if (!grammarChapter) {
      [grammarChapter] = await db.insert(chapters).values({
        name: "Grammar",
        description: "Language structure and rules",
        subjectId: englishSubject.id,
        orderIndex: 1
      }).returning();
    }

    let literatureChapter = (await db.select().from(chapters).where(eq(chapters.name, "Literature")).limit(1))[0];
    if (!literatureChapter) {
      [literatureChapter] = await db.insert(chapters).values({
        name: "Literature",
        description: "Reading and analyzing texts",
        subjectId: englishSubject.id,
        orderIndex: 2
      }).returning();
    }

    // Create learning objectives for Algebra (check if they exist first)
    const existingAlgebraObjectives = await db.select().from(learningObjectives).where(eq(learningObjectives.chapterId, algebraChapter.id));
    if (existingAlgebraObjectives.length === 0) {
      await db.insert(learningObjectives).values([
        {
          name: "Solve linear equations",
          description: "Students can solve single-variable linear equations",
          chapterId: algebraChapter.id,
          bloomLevel: "apply",
          gapDescription: "Struggles with solving linear equations and isolating variables",
          gapRecommendations: [
            "Practice isolating variables step-by-step",
            "Review basic arithmetic operations",
            "Work through guided examples of equation solving",
            "Focus on identifying like terms and constants"
          ],
          masteryThreshold: 60
        },
        {
          name: "Identify algebraic expressions", 
          description: "Students can recognize and classify algebraic expressions",
          chapterId: algebraChapter.id,
          bloomLevel: "recall",
          gapDescription: "Difficulty recognizing and classifying algebraic expressions and terms",
          gapRecommendations: [
            "Study vocabulary of algebraic terms (variable, coefficient, constant)",
            "Practice identifying different types of expressions",
            "Use visual aids to distinguish between terms",
            "Complete classification exercises with immediate feedback"
          ],
          masteryThreshold: 70
        },
        {
          name: "Simplify algebraic expressions",
          description: "Students can combine like terms and simplify expressions",
          chapterId: algebraChapter.id,
          bloomLevel: "understanding",
          gapDescription: "Challenges with combining like terms and simplifying complex expressions",
          gapRecommendations: [
            "Practice identifying like terms systematically",
            "Work on distributive property applications",
            "Use color-coding to group similar terms",
            "Start with simpler expressions before advancing"
          ],
          masteryThreshold: 65
        }
      ]);
    }

    // Create learning objectives for Geometry (check if they exist first)
    const existingGeometryObjectives = await db.select().from(learningObjectives).where(eq(learningObjectives.chapterId, geometryChapter.id));
    if (existingGeometryObjectives.length === 0) {
      await db.insert(learningObjectives).values([
        {
          name: "Calculate area and perimeter",
          description: "Students can find area and perimeter of basic shapes",
          chapterId: geometryChapter.id,
          bloomLevel: "apply",
          gapDescription: "Difficulty applying area and perimeter formulas to geometric shapes",
          gapRecommendations: [
            "Review and memorize basic area and perimeter formulas",
            "Practice with real-world measurement problems",
            "Use visual diagrams to understand shape properties",
            "Work through step-by-step calculation examples"
          ],
          masteryThreshold: 60
        },
        {
          name: "Identify geometric shapes",
          description: "Students can name and classify 2D and 3D shapes",
          chapterId: geometryChapter.id,
          bloomLevel: "recall",
          gapDescription: "Struggles with recognizing and naming geometric shapes accurately",
          gapRecommendations: [
            "Study shape properties and characteristics",
            "Use flashcards for shape identification practice",
            "Compare and contrast similar shapes",
            "Practice with interactive geometry tools"
          ],
          masteryThreshold: 75
        },
        {
          name: "Understand angle relationships",
          description: "Students can explain relationships between different types of angles",
          chapterId: geometryChapter.id,
          bloomLevel: "understanding",
          gapDescription: "Confusion about angle relationships and geometric properties",
          gapRecommendations: [
            "Learn angle types and their definitions",
            "Practice measuring angles with protractors",
            "Study complementary and supplementary angle pairs",
            "Use visual diagrams to understand angle relationships"
          ],
          masteryThreshold: 65
        }
      ]);
    }

    // Create learning objectives for Biology (check if they exist first)
    const existingBiologyObjectives = await db.select().from(learningObjectives).where(eq(learningObjectives.chapterId, biologyChapter.id));
    if (existingBiologyObjectives.length === 0) {
      await db.insert(learningObjectives).values([
        {
          name: "Identify cell parts",
          description: "Students can name and locate major cell organelles",
          chapterId: biologyChapter.id,
          bloomLevel: "recall",
          gapDescription: "Difficulty identifying and locating major cell organelles",
          gapRecommendations: [
            "Study labeled cell diagrams and microscopy images",
            "Use interactive cell models and simulations",
            "Create flashcards for organelle names and functions",
            "Practice with cell labeling exercises"
          ],
          masteryThreshold: 70
        },
        {
          name: "Explain photosynthesis process",
          description: "Students can describe how plants make food from sunlight",
          chapterId: biologyChapter.id,
          bloomLevel: "understanding",
          gapDescription: "Struggles with understanding the photosynthesis process and its components",
          gapRecommendations: [
            "Review the photosynthesis equation and reactants/products",
            "Study the role of chloroplasts and chlorophyll",
            "Use visual diagrams to understand energy conversion",
            "Practice explaining the process in your own words"
          ],
          masteryThreshold: 65
        },
        {
          name: "Compare plant and animal cells",
          description: "Students can analyze similarities and differences between cell types",
          chapterId: biologyChapter.id,
          bloomLevel: "apply",
          gapDescription: "Challenges comparing and contrasting plant and animal cell structures",
          gapRecommendations: [
            "Create comparison charts of plant vs animal cells",
            "Focus on unique organelles in each cell type",
            "Study the reasons for structural differences",
            "Practice identifying cell types from microscope images"
          ],
          masteryThreshold: 60
        }
      ]);
    }

    // Create learning objectives for Grammar (check if they exist first)
    const existingGrammarObjectives = await db.select().from(learningObjectives).where(eq(learningObjectives.chapterId, grammarChapter.id));
    if (existingGrammarObjectives.length === 0) {
      await db.insert(learningObjectives).values([
        {
          name: "Identify parts of speech",
          description: "Students can classify words as nouns, verbs, adjectives, etc.",
          chapterId: grammarChapter.id,
          bloomLevel: "recall",
          gapDescription: "Difficulty identifying and classifying different parts of speech",
          gapRecommendations: [
            "Study definitions and examples of each part of speech",
            "Practice with word classification exercises",
            "Use mnemonic devices to remember part-of-speech rules",
            "Analyze sentences to identify word functions"
          ],
          masteryThreshold: 75
        },
        {
          name: "Construct complete sentences",
          description: "Students can write grammatically correct sentences",
          chapterId: grammarChapter.id,
          bloomLevel: "apply",
          gapDescription: "Struggles with writing grammatically correct and complete sentences",
          gapRecommendations: [
            "Review basic sentence structure (subject + predicate)",
            "Practice identifying and correcting sentence fragments",
            "Study proper punctuation and capitalization rules",
            "Write and revise sentences with teacher feedback"
          ],
          masteryThreshold: 60
        },
        {
          name: "Understand sentence structure",
          description: "Students can explain subject-predicate relationships",
          chapterId: grammarChapter.id,
          bloomLevel: "understanding",
          gapDescription: "Confusion about sentence structure and subject-predicate relationships",
          gapRecommendations: [
            "Learn to identify subjects and predicates in sentences",
            "Practice diagramming simple sentences",
            "Study different sentence types and patterns",
            "Analyze complex sentences to understand structure"
          ],
          masteryThreshold: 65
        }
      ]);
    }

    console.log("Database seeding completed successfully!");
    console.log(`Created subjects: ${mathSubject.name}, ${scienceSubject.name}, ${englishSubject.name}`);

  } catch (error) {
    console.error("Error seeding database:", error);
    throw error;
  }
}