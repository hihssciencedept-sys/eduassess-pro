import { db } from "./db";
import { subjects, chapters, learningObjectives, users } from "@shared/schema";
import { eq } from "drizzle-orm";

export async function seedRealCurriculum() {
  try {
    console.log("Starting real curriculum seeding...");

    // Check if teacher already exists, otherwise create one
    let teacher = (await db.select().from(users).where(eq(users.email, "desmondchan78@gmail.com")).limit(1))[0];
    
    if (!teacher) {
      [teacher] = await db.insert(users).values({
        email: "desmondchan78@gmail.com", 
        password: "$2b$10$8gKp8kHpZ7Z9QJ2fWrGkQ.oGy2qY9pU8FxEzKgKKl.4K1Z8v5x6uG", // hashed "12345"
        role: "teacher",
        name: "Mr. Desmond Chan"
      }).returning();
    }

    // Create the main Science Physics subject
    let physicsSubject = (await db.select().from(subjects).where(eq(subjects.name, "Science Physics")).limit(1))[0];
    if (!physicsSubject) {
      [physicsSubject] = await db.insert(subjects).values({
        name: "Science Physics",
        createdBy: teacher.id
      }).returning();
    }

    // Physics chapters in the correct order
    const physicsChapters = [
      { name: "Chp 1 Units and Measurement", order: 1 },
      { name: "Chp 2 Kinematics", order: 2 },
      { name: "Chp 3 Force and Pressure", order: 3 },
      { name: "Chp 4 Dynamics", order: 4 },
      { name: "Chp 5 Turning Effect of Forces", order: 5 },
      { name: "Chp 6 Energy", order: 6 },
      { name: "Chp 7 Kinetic Particles Model of Matter", order: 7 },
      { name: "Chp 8 Thermal Processes", order: 8 }
    ];

    // Create chapters
    const createdChapters = [];
    for (const chapterInfo of physicsChapters) {
      let chapter = (await db.select().from(chapters)
        .where(eq(chapters.name, chapterInfo.name)).limit(1))[0];
      
      if (!chapter) {
        [chapter] = await db.insert(chapters).values({
          name: chapterInfo.name,
          subjectId: physicsSubject.id,
          orderIndex: chapterInfo.order
        }).returning();
      }
      createdChapters.push(chapter);
    }

    // Learning objectives for each chapter (based on your real curriculum structure)
    const learningObjectivesData = [
      // Chapter 1: Units and Measurement
      {
        chapterName: "Chp 1 Units and Measurement",
        objectives: [
          {
            name: "Understand fundamental and derived quantities",
            description: "Students can distinguish between fundamental and derived physical quantities",
            bloomLevel: "understanding",
            gapDescription: "Confusion between fundamental quantities (length, mass, time) and derived quantities",
            gapRecommendations: ["Review definitions of fundamental quantities", "Practice identifying derived quantities", "Use measurement examples in daily life"],
            masteryThreshold: 70
          },
          {
            name: "Use SI units correctly",
            description: "Students can apply correct SI units in measurements and calculations",
            bloomLevel: "apply",
            gapDescription: "Difficulty with unit conversions and proper SI unit usage",
            gapRecommendations: ["Practice unit conversion exercises", "Memorize common SI units", "Learn prefix meanings (kilo, milli, etc.)"],
            masteryThreshold: 65
          },
          {
            name: "Measure physical quantities accurately",
            description: "Students can use measuring instruments and read measurements correctly",
            bloomLevel: "apply",
            gapDescription: "Errors in reading measuring instruments and understanding precision",
            gapRecommendations: ["Practice with different measuring tools", "Understand significant figures", "Learn about measurement uncertainty"],
            masteryThreshold: 60
          }
        ]
      },
      // Chapter 2: Kinematics  
      {
        chapterName: "Chp 2 Kinematics",
        objectives: [
          {
            name: "Define displacement and velocity",
            description: "Students can distinguish between distance/displacement and speed/velocity",
            bloomLevel: "understanding",
            gapDescription: "Confusion between scalar and vector quantities in motion",
            gapRecommendations: ["Use vector diagrams for motion", "Practice displacement vs distance problems", "Understand vector nature of velocity"],
            masteryThreshold: 65
          },
          {
            name: "Apply kinematic equations",
            description: "Students can solve motion problems using kinematic equations",
            bloomLevel: "apply",
            gapDescription: "Difficulty selecting appropriate kinematic equations for different scenarios",
            gapRecommendations: ["Practice equation selection strategies", "Work through step-by-step motion problems", "Understand when to use each equation"],
            masteryThreshold: 60
          },
          {
            name: "Interpret motion graphs",
            description: "Students can analyze and interpret displacement-time and velocity-time graphs",
            bloomLevel: "apply",
            gapDescription: "Struggles with reading and interpreting slopes and areas on motion graphs",
            gapRecommendations: ["Practice graph interpretation skills", "Understand slope meaning in motion graphs", "Learn area under curve significance"],
            masteryThreshold: 65
          }
        ]
      },
      // Chapter 3: Force and Pressure
      {
        chapterName: "Chp 3 Force and Pressure",
        objectives: [
          {
            name: "Understand force as a vector",
            description: "Students can represent forces as vectors and find resultant forces",
            bloomLevel: "understanding",
            gapDescription: "Difficulty with vector addition and force diagrams",
            gapRecommendations: ["Practice drawing force diagrams", "Learn vector addition methods", "Use scale diagrams for force problems"],
            masteryThreshold: 65
          },
          {
            name: "Apply pressure concepts",
            description: "Students can calculate pressure and understand its applications",
            bloomLevel: "apply",
            gapDescription: "Confusion between pressure, force, and area relationships",
            gapRecommendations: ["Practice pressure calculations", "Understand pressure in fluids", "Learn about atmospheric pressure effects"],
            masteryThreshold: 60
          }
        ]
      }
      // Continue with remaining chapters as needed...
    ];

    // Create learning objectives
    for (const chapterData of learningObjectivesData) {
      const chapter = createdChapters.find(ch => ch.name === chapterData.chapterName);
      if (!chapter) continue;

      // Check if objectives already exist for this chapter
      const existingObjectives = await db.select().from(learningObjectives)
        .where(eq(learningObjectives.chapterId, chapter.id));
      
      if (existingObjectives.length === 0) {
        const objectivesToInsert = chapterData.objectives.map(obj => ({
          ...obj,
          chapterId: chapter.id
        }));
        
        await db.insert(learningObjectives).values(objectivesToInsert);
      }
    }

    console.log("✅ Real curriculum seeding completed successfully!");
    console.log(`📚 Subject: ${physicsSubject.name}`);
    console.log(`📖 Chapters: ${createdChapters.length}`);
    console.log(`🎯 Learning objectives created for first 3 chapters`);

  } catch (error) {
    console.error("Error seeding real curriculum:", error);
    throw error;
  }
}

export async function cleanMockData() {
  try {
    console.log("Cleaning mock data...");
    
    // Remove mock subjects (keep only Science Physics)
    const mockSubjects = ['Mathematics', 'Science', 'English'];
    
    for (const subjectName of mockSubjects) {
      const subject = (await db.select().from(subjects).where(eq(subjects.name, subjectName)).limit(1))[0];
      if (subject) {
        // Delete learning objectives first
        const subjectChapters = await db.select().from(chapters).where(eq(chapters.subjectId, subject.id));
        for (const chapter of subjectChapters) {
          await db.delete(learningObjectives).where(eq(learningObjectives.chapterId, chapter.id));
        }
        
        // Delete chapters
        await db.delete(chapters).where(eq(chapters.subjectId, subject.id));
        
        // Delete subject
        await db.delete(subjects).where(eq(subjects.id, subject.id));
        console.log(`🗑️ Removed mock subject: ${subjectName}`);
      }
    }
    
    console.log("✅ Mock data cleanup completed!");
  } catch (error) {
    console.error("Error cleaning mock data:", error);
    throw error;
  }
}