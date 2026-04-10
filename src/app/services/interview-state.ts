import { Injectable, signal, computed } from '@angular/core';
import { InterviewQuestion, InterviewSession, InterviewPhase } from '../models/interview.models';

@Injectable({
  providedIn: 'root',
})
export class InterviewState {
  readonly sessionKey = signal<string>('');
  readonly phase = signal<InterviewPhase>('setup');
  readonly selectedStacks = signal<string[]>([]);
  readonly customTopic = signal<string>('');
  readonly questionCount = signal<number>(5);
  readonly currentSessionId = signal<string | null>(null);
  readonly questions = signal<InterviewQuestion[]>([]);
  readonly currentQuestionIndex = signal<number>(0);
  readonly answers = signal<Record<string, string>>({});
  readonly isLoading = signal<boolean>(false);
  readonly error = signal<string | null>(null);
  readonly completedSessionId = signal<string | null>(null);

  readonly currentQuestion = computed(() => {
    const qs = this.questions();
    const idx = this.currentQuestionIndex();
    return qs[idx] ?? null;
  });

  readonly progress = computed(() => {
    const total = this.questions().length;
    if (total === 0) return 0;
    return Math.round(((this.currentQuestionIndex() + 1) / total) * 100);
  });

  readonly answeredCount = computed(() => {
    return Object.values(this.answers()).filter(a => a.trim().length > 0).length;
  });

  private isBrowser(): boolean {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  }

  initializeSessionKey(): void {
    if (!this.isBrowser()) {
      return;
    }

    let key = window.localStorage.getItem('interview_session_key');
    if (!key) {
      key = crypto.randomUUID();
      window.localStorage.setItem('interview_session_key', key);
    }
    this.sessionKey.set(key);
  }

  resetInterview(): void {
    this.phase.set('setup');
    this.questions.set([]);
    this.currentQuestionIndex.set(0);
    this.answers.set({});
    this.currentSessionId.set(null);
    this.error.set(null);
    this.completedSessionId.set(null);
  }

  setAnswer(questionId: string, answer: string): void {
    this.answers.update(current => ({ ...current, [questionId]: answer }));
  }

  navigateQuestion(direction: 'next' | 'prev'): void {
    const total = this.questions().length;
    const current = this.currentQuestionIndex();
    if (direction === 'next' && current < total - 1) {
      this.currentQuestionIndex.set(current + 1);
    } else if (direction === 'prev' && current > 0) {
      this.currentQuestionIndex.set(current - 1);
    }
  }

  jumpToQuestion(index: number): void {
    const total = this.questions().length;
    if (index >= 0 && index < total) {
      this.currentQuestionIndex.set(index);
    }
  }
}
