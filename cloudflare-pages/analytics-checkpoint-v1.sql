-- Auxiliary reporting checkpoint only. Source events are never rewritten.
-- statement
CREATE TABLE IF NOT EXISTS analytics_checkpoint_v1 (
 id INTEGER PRIMARY KEY CHECK(id=1), high INTEGER NOT NULL, epoch INTEGER NOT NULL
);
-- statement
INSERT OR IGNORE INTO analytics_checkpoint_v1(id,high,epoch) VALUES(1,0,0);
-- statement
CREATE TABLE IF NOT EXISTS analytics_blocks_v1 (
 category TEXT NOT NULL CHECK(category IN ('arcade','elsewhere')),
 last_id INTEGER NOT NULL,
 payload TEXT NOT NULL,
 PRIMARY KEY(category,last_id)
) WITHOUT ROWID;
-- statement
CREATE TRIGGER IF NOT EXISTS analytics_checkpoint_delete_v1 AFTER DELETE ON events
WHEN OLD.category IN ('arcade','elsewhere') AND OLD.id <= (SELECT high FROM analytics_checkpoint_v1 WHERE id=1)
BEGIN
 DELETE FROM analytics_blocks_v1;
 UPDATE analytics_checkpoint_v1 SET high=0,epoch=epoch+1 WHERE id=1;
END;
-- statement
CREATE TRIGGER IF NOT EXISTS analytics_checkpoint_update_v1 AFTER UPDATE ON events
WHEN (OLD.category IN ('arcade','elsewhere') OR NEW.category IN ('arcade','elsewhere'))
 AND MIN(OLD.id,NEW.id) <= (SELECT high FROM analytics_checkpoint_v1 WHERE id=1)
BEGIN
 DELETE FROM analytics_blocks_v1;
 UPDATE analytics_checkpoint_v1 SET high=0,epoch=epoch+1 WHERE id=1;
END;
-- statement
CREATE TRIGGER IF NOT EXISTS analytics_checkpoint_insert_v1 AFTER INSERT ON events
WHEN NEW.category IN ('arcade','elsewhere') AND NEW.id <= (SELECT high FROM analytics_checkpoint_v1 WHERE id=1)
BEGIN
 DELETE FROM analytics_blocks_v1;
 UPDATE analytics_checkpoint_v1 SET high=0,epoch=epoch+1 WHERE id=1;
END;
