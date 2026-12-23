USE feedback_system;

ALTER TABLE surveys
  ADD COLUMN rating_template VARCHAR(50) NOT NULL DEFAULT 'emoji-classic' AFTER status;
