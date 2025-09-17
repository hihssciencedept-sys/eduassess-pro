-- Production Migration: Update question_source for existing questions
-- This script safely updates questions with null question_source to 'other_schools_papers'
-- Run this in the Replit Database tool's SQL runner on your PRODUCTION database

-- Step 1: Check how many questions need updating (should be 404)
SELECT COUNT(*) as questions_with_null_source 
FROM questions 
WHERE question_source IS NULL;

-- Step 2: Create backup table with current timestamp
-- Replace 'YYYYMMDD' with today's date, e.g., '20250917'
CREATE TABLE questions_backup_20250917 AS 
SELECT id, question_source, updated_at 
FROM questions 
WHERE question_source IS NULL;

-- Step 3: Verify backup was created
SELECT COUNT(*) as backed_up_records 
FROM questions_backup_20250917;

-- Step 4: Update the questions (THE MAIN MIGRATION)
UPDATE questions 
SET question_source = 'other_schools_papers', updated_at = NOW() 
WHERE question_source IS NULL;

-- Step 5: Verify the update was successful
SELECT COUNT(*) as updated_questions 
FROM questions 
WHERE question_source = 'other_schools_papers';

-- Step 6: Verify no questions have null source remaining
SELECT COUNT(*) as remaining_null_source 
FROM questions 
WHERE question_source IS NULL;

-- Step 7: Show sample of updated records
SELECT id, question_stem, question_source, updated_at 
FROM questions 
WHERE question_source = 'other_schools_papers' 
ORDER BY updated_at DESC 
LIMIT 5;