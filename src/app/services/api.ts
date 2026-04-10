import { Injectable } from '@angular/core';
import { CONFIG } from '../core/config';
import {
  GenerateQuestionsResponse,
  EvaluationResponse,
  InterviewSession,
  SessionWithQuestions,
} from '../models/interview.models';

@Injectable({
  providedIn: 'root',
})
export class Api {
  private readonly baseUrl = 'http://localhost:3001/interviews';
  private readonly anonKey = CONFIG.supabaseAnonKey;

  private get headers(): HeadersInit {
    return {
      'Content-Type': 'application/json',
    };
  }

  async generateQuestions(
    techStacks: string[],
    count: number,
    sessionKey: string,
    customTopic?: string
  ): Promise<GenerateQuestionsResponse> {
    const response = await fetch(`${this.baseUrl}/generate-questions`, {
      method: 'POST',
      headers: this.headers,
      body: JSON.stringify({ techStacks, count, sessionKey, customTopic }),
    });
    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.error || 'Failed to generate questions');
    }
    return response.json();
  }

  async evaluateAnswers(
    sessionId: string,
    answers: Record<string, string>,
    sessionKey: string
  ): Promise<EvaluationResponse> {
    const response = await fetch(`${this.baseUrl}/evaluate-answers`, {
      method: 'POST',
      headers: this.headers,
      body: JSON.stringify({ sessionId, answers, sessionKey }),
    });
    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.error || 'Failed to evaluate answers');
    }
    return response.json();
  }

  async getSessions(sessionKey: string): Promise<InterviewSession[]> {
    const response = await fetch(
      `${this.baseUrl}/sessions?sessionKey=${encodeURIComponent(sessionKey)}`,
      { method: 'GET', headers: this.headers }
    );
    if (!response.ok) throw new Error('Failed to fetch sessions');
    const data = await response.json();
    return data.sessions;
  }

  async getSession(sessionId: string, sessionKey: string): Promise<SessionWithQuestions> {
    const response = await fetch(
      `${this.baseUrl}/session/${sessionId}?sessionKey=${encodeURIComponent(sessionKey)}`,
      { method: 'GET', headers: this.headers }
    );
    if (!response.ok) throw new Error('Failed to fetch session');
    return response.json();
  }
}
