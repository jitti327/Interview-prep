export interface TechStack {
  id: string;
  name: string;
  icon: string;
  category: string;
}

export interface InterviewQuestion {
  id: string;
  session_id: string;
  question_index: number;
  question_text: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  category: string;
  user_answer?: string;
  score?: number;
  feedback_strengths?: string[];
  feedback_improvements?: string[];
  ideal_answer?: string;
  overall_comment?: string;
  created_at: string;
}

export interface InterviewSession {
  id: string;
  session_key: string;
  tech_stacks: string[];
  custom_topic?: string;
  overall_score?: number;
  total_questions: number;
  completed: boolean;
  created_at: string;
  completed_at?: string;
}

export interface SessionWithQuestions {
  session: InterviewSession;
  questions: InterviewQuestion[];
}

export interface FeedbackResult {
  questionId: string;
  feedback: {
    score: number;
    strengths: string[];
    improvements: string[];
    idealAnswer: string;
    overallComment: string;
  };
}

export interface EvaluationResponse {
  overallScore: number;
  feedbackResults: FeedbackResult[];
}

export interface GenerateQuestionsResponse {
  sessionId: string;
  questions: InterviewQuestion[];
}

export type InterviewPhase = 'setup' | 'interviewing' | 'evaluating' | 'results';

export interface ComparisonData {
  current: SessionWithQuestions;
  previous: SessionWithQuestions;
}
