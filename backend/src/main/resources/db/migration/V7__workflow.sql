ALTER TABLE notifications ADD COLUMN destination VARCHAR(255);
ALTER TABLE placement_applications
    ADD COLUMN offer_response VARCHAR(16),
    ADD COLUMN responded_at DATETIME(6),
    ADD COLUMN offer_file VARCHAR(512);
CREATE INDEX ix_interview_student_date ON mock_interviews (student_id, scheduled_at);
CREATE INDEX ix_trainer_roll_month ON attendance_records (batch_id, date);
CREATE INDEX ix_quiz_schedule ON quiz (status, scheduled_at);
