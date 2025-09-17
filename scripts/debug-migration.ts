#!/usr/bin/env tsx

import { db } from '../server/db';
import { questions } from '../shared/schema';
import { sql, isNull } from 'drizzle-orm';

async function debugMigration() {
  console.log('🔍 Debug: Starting migration analysis...');
  
  try {
    await db.transaction(async (tx) => {
      console.log('📊 Step 1: Count null question_source records');
      const countResult = await tx
        .select({ count: sql<number>`count(*)` })
        .from(questions)
        .where(isNull(questions.questionSource));
      
      const toUpdateCount = countResult[0]?.count || 0;
      console.log(`Found ${toUpdateCount} questions with null question_source`);
      
      console.log('📝 Step 2: Update questions');
      const updateResult = await tx
        .update(questions)
        .set({ 
          questionSource: 'other_schools_papers',
          updatedAt: new Date()
        })
        .where(isNull(questions.questionSource))
        .returning({ id: questions.id });
      
      const updatedCount = updateResult.length;
      console.log(`✅ Updated ${updatedCount} questions`);
      console.log(`📊 Verification: ${toUpdateCount} expected, ${updatedCount} actual`);
      console.log(`🔍 Types: toUpdateCount=${typeof toUpdateCount}, updatedCount=${typeof updatedCount}`);
      console.log(`🔍 Values: toUpdateCount=${toUpdateCount}, updatedCount=${updatedCount}`);
      console.log(`🔍 Comparison: ${updatedCount} !== ${toUpdateCount} = ${updatedCount !== toUpdateCount}`);
      
      if (Number(updatedCount) !== Number(toUpdateCount)) {
        console.log(`❌ Count mismatch: Expected ${toUpdateCount}, got ${updatedCount}`);
        throw new Error(`Update count mismatch: expected ${toUpdateCount}, got ${updatedCount}`);
      }
      
      console.log('📊 Step 3: Verify no null records remain');
      const remainingNullResult = await tx
        .select({ count: sql<number>`count(*)` })
        .from(questions)
        .where(isNull(questions.questionSource));
      
      const remainingNull = remainingNullResult[0]?.count || 0;
      console.log(`Remaining null records: ${remainingNull}`);
      
      if (remainingNull > 0) {
        console.log(`❌ Still have ${remainingNull} null records`);
        throw new Error(`Still have ${remainingNull} questions with null question_source`);
      }
      
      console.log('✅ All verification checks passed');
    });
    
    console.log('🎉 Migration completed successfully!');
  } catch (error) {
    console.error('❌ Migration failed:', error);
    throw error;
  }
}

debugMigration().catch(console.error);