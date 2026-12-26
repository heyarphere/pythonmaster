-- Run once in a dedicated Cloudflare D1 database, not Supabase.
-- Illustrative UTC limits. Choose limits for your plan before enabling.
CREATE TABLE IF NOT EXISTS tutor_budget (
  id INTEGER PRIMARY KEY CHECK(id=1),
  day TEXT NOT NULL,
  daily INTEGER NOT NULL DEFAULT 0,
  monthly INTEGER NOT NULL DEFAULT 0,
  day_limit INTEGER NOT NULL CHECK(day_limit>=0),
  month_limit INTEGER NOT NULL CHECK(month_limit>=0)
) STRICT;
INSERT OR IGNORE INTO tutor_budget(id,day,day_limit,month_limit)
VALUES(1,date('now'),100,2000);
