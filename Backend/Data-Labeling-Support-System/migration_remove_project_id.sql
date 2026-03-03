-- ===================================================================
-- Migration: Remove project_id from datasets table
-- ===================================================================
-- Reason: Dataset-Project relationship is now Many-to-Many (N-N)
--         through project_datasets join table, so direct foreign key
--         is no longer needed and causes conflicts
-- ===================================================================

-- Step 1: Remove NOT NULL constraint (if exists)
ALTER TABLE datasets 
ALTER COLUMN project_id DROP NOT NULL;

-- Step 2: Drop foreign key constraint (if exists)
DO $$ 
BEGIN
    -- Check and drop constraint by finding its actual name
    IF EXISTS (
        SELECT 1 
        FROM information_schema.table_constraints 
        WHERE table_name = 'datasets' 
        AND constraint_type = 'FOREIGN KEY'
        AND constraint_name LIKE '%project%'
    ) THEN
        EXECUTE (
            SELECT 'ALTER TABLE datasets DROP CONSTRAINT ' || constraint_name || ';'
            FROM information_schema.table_constraints 
            WHERE table_name = 'datasets' 
            AND constraint_type = 'FOREIGN KEY'
            AND constraint_name LIKE '%project%'
            LIMIT 1
        );
    END IF;
END $$;

-- Step 3: Drop the project_id column
ALTER TABLE datasets 
DROP COLUMN IF EXISTS project_id;

-- Step 4: Verify the changes
SELECT 
    column_name, 
    data_type, 
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'datasets'
ORDER BY ordinal_position;

-- Expected result after migration:
-- id          | bigint  | NO  | nextval(...)
-- name        | varchar | NO  | NULL
-- is_deleted  | boolean | NO  | false

SELECT '✓ Migration completed: project_id column removed from datasets table' AS status;
