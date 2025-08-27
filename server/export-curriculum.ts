import { db } from "./db";
import { subjects, chapters, learningObjectives } from "@shared/schema";
import { eq } from "drizzle-orm";
import fs from "fs";

export async function exportCurrentCurriculum() {
  try {
    console.log("Exporting current curriculum data...");

    // Get all subjects
    const allSubjects = await db.select().from(subjects);
    console.log(`Found ${allSubjects.length} subjects`);

    // Get all chapters
    const allChapters = await db.select().from(chapters);
    console.log(`Found ${allChapters.length} chapters`);

    // Get all learning objectives
    const allObjectives = await db.select().from(learningObjectives);
    console.log(`Found ${allObjectives.length} learning objectives`);

    // Organize data by subject
    const curriculum = {
      subjects: allSubjects,
      chapters: allChapters,
      learningObjectives: allObjectives,
      exportDate: new Date().toISOString()
    };

    // Group chapters by subject for better readability
    const organizedData = allSubjects.map(subject => ({
      subject,
      chapters: allChapters.filter(chapter => chapter.subjectId === subject.id),
      objectives: allObjectives.filter(obj => {
        const chapterIds = allChapters
          .filter(chapter => chapter.subjectId === subject.id)
          .map(chapter => chapter.id);
        return chapterIds.includes(obj.chapterId);
      })
    }));

    // Save to file
    const exportData = {
      rawData: curriculum,
      organized: organizedData,
      exportDate: new Date().toISOString()
    };

    fs.writeFileSync('curriculum-export.json', JSON.stringify(exportData, null, 2));
    
    console.log("\n=== CURRENT CURRICULUM ===");
    organizedData.forEach(item => {
      console.log(`\n📚 Subject: ${item.subject.name}`);
      console.log(`   Chapters (${item.chapters.length}):`);
      item.chapters.forEach(chapter => {
        console.log(`   - ${chapter.name}`);
      });
      console.log(`   Learning Objectives: ${item.objectives.length}`);
    });

    console.log(`\n✅ Curriculum exported to curriculum-export.json`);
    return exportData;

  } catch (error) {
    console.error("Error exporting curriculum:", error);
    throw error;
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  exportCurrentCurriculum().catch(console.error);
}