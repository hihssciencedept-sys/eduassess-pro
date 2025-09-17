#!/usr/bin/env tsx

/**
 * One-off migration script to update question_source field for existing questions
 * This script safely updates questions with null question_source to 'other_schools_papers'
 * 
 * Usage:
 * npm run tsx scripts/migrate-question-sources.ts [--dry-run]
 * 
 * Features:
 * - Transactional operation (all or nothing)
 * - Creates backup table before making changes
 * - Idempotent (safe to run multiple times)
 * - Validates expected record count
 * - Supports dry-run mode for testing
 */

import { db } from '../server/db';
import { questions } from '../shared/schema';
import { sql, isNull, eq } from 'drizzle-orm';

async function main() {
  const isDryRun = process.argv.includes('--dry-run');
  const expectedCount = process.env.EXPECTED_COUNT ? parseInt(process.env.EXPECTED_COUNT) : null;
  
  console.log(`🚀 Starting question source migration${isDryRun ? ' (DRY RUN)' : ''}`);
  console.log(`Expected count: ${expectedCount || 'auto-detect'}`);
  
  try {
    await db.transaction(async (tx) => {
      // Step 1: Count questions that need updating
      const countResult = await tx
        .select({ count: sql<number>`count(*)` })
        .from(questions)
        .where(isNull(questions.questionSource));
      
      const toUpdateCount = Number(countResult[0]?.count || 0);
      console.log(`📊 Found ${toUpdateCount} questions with null question_source`);
      
      // Step 2: Validate expected count if provided
      if (expectedCount != null && Number(toUpdateCount) !== Number(expectedCount)) {
        throw new Error(`Expected ${expectedCount} questions, but found ${toUpdateCount}. Aborting for safety.`);
      }
      
      if (toUpdateCount === 0) {
        console.log('✅ No questions need updating. All questions already have a question_source.');
        return;
      }
      
      // Step 3: Create backup table with timestamp
      const backupTableName = `questions_backup_${new Date().toISOString().slice(0, 10).replace(/-/g, '')}`;
      console.log(`💾 Creating backup table: ${backupTableName}`);
      
      if (!isDryRun) {
        await tx.execute(sql`
          CREATE TABLE IF NOT EXISTS ${sql.identifier(backupTableName)} AS 
          SELECT id, question_source, updated_at 
          FROM questions 
          WHERE question_source IS NULL
        `);
      }
      
      // Step 4: Get list of IDs that will be updated (for logging)
      const questionsToUpdate = await tx
        .select({ id: questions.id })
        .from(questions)
        .where(isNull(questions.questionSource));
      
      const updateIds = questionsToUpdate.map(q => q.id);
      console.log(`📝 Questions to update: ${updateIds.slice(0, 5).join(', ')}${updateIds.length > 5 ? ` ... and ${updateIds.length - 5} more` : ''}`);
      
      // Step 5: Perform the update
      if (isDryRun) {
        console.log(`🔍 DRY RUN: Would update ${toUpdateCount} questions to question_source = 'other_schools_papers'`);
      } else {
        console.log(`🔄 Updating ${toUpdateCount} questions...`);
        
        const updateResult = await tx
          .update(questions)
          .set({ 
            questionSource: 'other_schools_papers',
            updatedAt: new Date()
          })
          .where(isNull(questions.questionSource))
          .returning({ id: questions.id });
        
        const updatedCount = updateResult.length;
        console.log(`✅ Successfully updated ${updatedCount} questions`);
        
        // Step 6: Verify the update count matches expectation
        if (Number(updatedCount) !== Number(toUpdateCount)) {
          throw new Error(`Expected to update ${toUpdateCount} questions, but updated ${updatedCount}. Rolling back.`);
        }
        
        // Step 7: Final verification - count remaining null records
        const remainingNullCount = await tx
          .select({ count: sql<number>`count(*)` })
          .from(questions)
          .where(isNull(questions.questionSource));
        
        const remainingNull = remainingNullCount[0]?.count || 0;
        if (remainingNull > 0) {
          throw new Error(`Still have ${remainingNull} questions with null question_source after update. Rolling back.`);
        }
        
        console.log(`✅ Verification passed: No questions have null question_source`);
        console.log(`💾 Backup table created: ${backupTableName}`);
        console.log(`📋 Updated question IDs logged above`);
      }
    });
    
    if (!isDryRun) {
      console.log(`🎉 Migration completed successfully!`);
      console.log(`📊 Final status: All questions now have question_source = 'other_schools_papers'`);
    } else {
      console.log(`🔍 Dry run completed. Run without --dry-run to execute the migration.`);
    }
    
  } catch (error) {
    console.error(`❌ Migration failed:`, error);
    console.log(`🔄 Transaction rolled back - no changes were made`);
    process.exit(1);
  }
}

// Graceful error handling
process.on('unhandledRejection', (error) => {
  console.error('❌ Unhandled rejection:', error);
  process.exit(1);
});

process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught exception:', error);
  process.exit(1);
});

main().catch((error) => {
  console.error('❌ Script failed:', error);
  process.exit(1);
});