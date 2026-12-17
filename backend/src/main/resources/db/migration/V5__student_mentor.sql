CREATE TABLE ai_conversations (
  id varchar(36) PRIMARY KEY,
  student_id varchar(64) NOT NULL,
  title varchar(160) NOT NULL,
  use_records boolean NOT NULL,
  updated_at datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  INDEX mentor_owner (student_id, updated_at)
) CHARACTER SET utf8mb4;

CREATE TABLE ai_messages (
  id bigint AUTO_INCREMENT PRIMARY KEY,
  conversation_id varchar(36) NOT NULL,
  question text NOT NULL,
  answer mediumtext NOT NULL,
  created_at datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  INDEX mentor_history (conversation_id, id),
  FOREIGN KEY (conversation_id) REFERENCES ai_conversations(id) ON DELETE CASCADE
) CHARACTER SET utf8mb4;
