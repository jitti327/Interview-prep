import { Component, inject, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { InterviewState } from '../../services/interview-state';
import { Api } from '../../services/api';

@Component({
  selector: 'app-interview',
  imports: [CommonModule, FormsModule],
  templateUrl: './interview.html',
  styleUrl: './interview.css',
})
export class Interview  implements OnInit, OnDestroy {
  readonly state = inject(InterviewState);
  private readonly api = inject(Api);
  private readonly router = inject(Router);

  elapsedSeconds = 0;
  progressPct = 0;
  private timerInterval?: ReturnType<typeof setInterval>;

  ngOnInit(): void {
    if (this.state.phase() !== 'interviewing' || this.state.questions().length === 0) {
      this.router.navigate(['/']);
      return;
    }
    this.timerInterval = setInterval(() => this.elapsedSeconds++, 1000);
    this.updateProgress();
  }

  ngOnDestroy(): void {
    if (this.timerInterval) clearInterval(this.timerInterval);
  }

  updateProgress(): void {
    const total = this.state.questions().length;
    const current = this.state.currentQuestionIndex();
    this.progressPct = total > 0 ? Math.round(((current + 1) / total) * 100) : 0;
  }

  hasAnswer(id: string): boolean {
    return (this.state.answers()[id] || '').trim().length > 0;
  }

  onAnswerChange(id: string, event: Event): void {
    const value = (event.target as HTMLTextAreaElement).value;
    this.state.setAnswer(id, value);
  }

  getWordCount(text?: string): number {
    if (!text?.trim()) return 0;
    return text.trim().split(/\s+/).length;
  }

  getPlaceholder(difficulty: string): string {
    if (difficulty === 'Hard') {
      return 'This is a challenging question. Explain the concept in depth, discuss trade-offs, mention edge cases, and include a practical example...';
    }
    if (difficulty === 'Medium') {
      return 'Explain the concept clearly. Include how it works, when to use it, and a concrete example from your experience...';
    }
    return 'Explain the concept, describe how it works, and give a simple example...';
  }

  formatTime(seconds: number): string {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  }

  goHome(): void {
    if (confirm('Exit the interview? Your progress will be lost.')) {
      this.state.resetInterview();
      this.router.navigate(['/']);
    }
  }

  async submitInterview(): Promise<void> {
    const sessionId = this.state.currentSessionId();
    if (!sessionId) return;

    this.state.phase.set('evaluating');
    this.state.isLoading.set(true);
    this.state.error.set(null);

    if (this.timerInterval) clearInterval(this.timerInterval);

    try {
      await this.api.evaluateAnswers(
        sessionId,
        this.state.answers(),
        this.state.sessionKey()
      );

      this.state.completedSessionId.set(sessionId);
      this.state.phase.set('results');
      this.router.navigate(['/results', sessionId]);
    } catch (err) {
      this.state.error.set((err as Error).message);
      this.state.phase.set('interviewing');
      this.timerInterval = setInterval(() => this.elapsedSeconds++, 1000);
    } finally {
      this.state.isLoading.set(false);
    }
  }
}
