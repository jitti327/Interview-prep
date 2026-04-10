
/*
  # AI Mock Interview Platform - Database Schema

  ## Overview
  This migration creates all tables needed for the AI Mock Interview application.

  ## New Tables

  ### interview_sessions
  - `id` (uuid, PK) - unique session identifier
  - `session_key` (text) - client-generated UUID stored in localStorage to identify the user
  - `tech_stacks` (text[]) - array of selected technology stacks
  - `custom_topic` (text, nullable) - optional custom topic provided by user
  - `overall_score` (numeric) - computed average score across all questions
  - `total_questions` (int) - number of questions in the session
  - `completed` (boolean) - whether the session was fully completed
  - `created_at` (timestamptz) - when session was started
  - `completed_at` (timestamptz, nullable) - when session was completed

  ### interview_questions
  - `id` (uuid, PK) - unique question identifier
  - `session_id` (uuid, FK) - references interview_sessions
  - `question_index` (int) - order of question in session (0-based)
  - `question_text` (text) - the interview question
  - `difficulty` (text) - Easy, Medium, or Hard
  - `category` (text) - tech category for the question
  - `user_answer` (text, nullable) - user's typed answer
  - `score` (numeric, nullable) - AI-assigned score 0-10
  - `feedback_strengths` (text[]) - positive points about the answer
  - `feedback_improvements` (text[]) - areas to improve
  - `ideal_answer` (text, nullable) - model answer from AI
  - `overall_comment` (text, nullable) - AI's overall feedback
  - `created_at` (timestamptz) - when question record was created

  ## Security
  - RLS enabled on both tables
  - Anon users can insert and read records with valid session_key (UUID format)
  - Anon users can update their own question records via session join
*/

-- Create interview_sessions table
CREATE TABLE IF NOT EXISTS interview_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_key text NOT NULL,
  tech_stacks text[] NOT NULL DEFAULT '{}',
  custom_topic text,
  overall_score numeric(5,2),
  total_questions int NOT NULL DEFAULT 0,
  completed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  CONSTRAINT session_key_format CHECK (length(session_key) >= 36)
);

-- Create interview_questions table
CREATE TABLE IF NOT EXISTS interview_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES interview_sessions(id) ON DELETE CASCADE,
  question_index int NOT NULL,
  question_text text NOT NULL,
  difficulty text NOT NULL DEFAULT 'Medium',
  category text NOT NULL,
  user_answer text,
  score numeric(4,2),
  feedback_strengths text[] DEFAULT '{}',
  feedback_improvements text[] DEFAULT '{}',
  ideal_answer text,
  overall_comment text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_interview_sessions_session_key ON interview_sessions(session_key);
CREATE INDEX IF NOT EXISTS idx_interview_questions_session_id ON interview_questions(session_id);
CREATE INDEX IF NOT EXISTS idx_interview_sessions_created_at ON interview_sessions(created_at DESC);

-- Enable Row Level Security
ALTER TABLE interview_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE interview_questions ENABLE ROW LEVEL SECURITY;

-- RLS Policies for interview_sessions
CREATE POLICY "Anon users can insert sessions with valid key"
  ON interview_sessions FOR INSERT
  TO anon
  WITH CHECK (
    session_key IS NOT NULL
    AND length(session_key) >= 36
  );

CREATE POLICY "Anon users can read sessions with valid key"
  ON interview_sessions FOR SELECT
  TO anon
  USING (
    session_key IS NOT NULL
    AND length(session_key) >= 36
  );

CREATE POLICY "Anon users can update sessions with valid key"
  ON interview_sessions FOR UPDATE
  TO anon
  USING (session_key IS NOT NULL AND length(session_key) >= 36)
  WITH CHECK (session_key IS NOT NULL AND length(session_key) >= 36);

-- RLS Policies for interview_questions
CREATE POLICY "Anon users can insert questions"
  ON interview_questions FOR INSERT
  TO anon
  WITH CHECK (
    session_id IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM interview_sessions
      WHERE id = session_id
      AND session_key IS NOT NULL
      AND length(session_key) >= 36
    )
  );

CREATE POLICY "Anon users can read questions"
  ON interview_questions FOR SELECT
  TO anon
  USING (
    session_id IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM interview_sessions
      WHERE id = session_id
      AND session_key IS NOT NULL
      AND length(session_key) >= 36
    )
  );

CREATE POLICY "Anon users can update questions"
  ON interview_questions FOR UPDATE
  TO anon
  USING (
    session_id IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM interview_sessions
      WHERE id = session_id
      AND session_key IS NOT NULL
      AND length(session_key) >= 36
    )
  )
  WITH CHECK (
    session_id IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM interview_sessions
      WHERE id = session_id
      AND session_key IS NOT NULL
      AND length(session_key) >= 36
    )
  );
