DROP TABLE IF EXISTS ai_metadata;
DROP TABLE IF EXISTS posts;

CREATE TABLE posts (
  uid TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  ai_summary TEXT,
  ai_tags TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE ai_metadata (
  uid TEXT PRIMARY KEY,
  post_uid TEXT NOT NULL,
  model TEXT NOT NULL,
  summary TEXT,
  tags TEXT,
  sentiment TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (post_uid) REFERENCES posts(uid) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_ai_metadata_post_uid ON ai_metadata(post_uid);
