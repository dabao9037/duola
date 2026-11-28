-- Multiple entries: additive migration; old rows keep their primary entry.
SET @sql = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='tunnel' AND column_name='entry_ids'), 'SELECT 1', 'ALTER TABLE tunnel ADD COLUMN entry_ids TEXT, MODIFY in_ip TEXT NOT NULL');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

