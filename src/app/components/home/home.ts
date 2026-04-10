import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { TECH_STACKS } from '../../core/config';
import { InterviewState } from '../../services/interview-state';
import { Api } from '../../services/api';

@Component({
  selector: 'app-home',
  imports: [CommonModule, FormsModule],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home {
  readonly state = inject(InterviewState);
  private readonly api = inject(Api);
  private readonly router = inject(Router);

  readonly techStacks = TECH_STACKS;
  readonly questionCounts = [3, 5, 10];
  customTopicValue = this.state.customTopic();

  isSelected(id: string): boolean {
    return this.state.selectedStacks().includes(id);
  }

  toggleStack(id: string): void {
    const current = this.state.selectedStacks();
    if (current.includes(id)) {
      this.state.selectedStacks.set(current.filter(s => s !== id));
    } else {
      this.state.selectedStacks.set([...current, id]);
    }
  }

  getCountLabel(n: number): string {
    if (n === 3) return 'Quick';
    if (n === 5) return 'Standard';
    return 'Deep Dive';
  }

  async startInterview(): Promise<void> {
    if (this.state.selectedStacks().length === 0) return;

    this.state.isLoading.set(true);
    this.state.error.set(null);

    try {
      const result = await this.api.generateQuestions(
        this.state.selectedStacks(),
        this.state.questionCount(),
        this.state.sessionKey(),
        this.state.customTopic() || undefined
      );

      this.state.currentSessionId.set(result.sessionId);
      this.state.questions.set(result.questions);
      this.state.currentQuestionIndex.set(0);
      this.state.answers.set({});
      this.state.phase.set('interviewing');
      this.router.navigate(['/interview']);
    } catch (err) {
      this.state.error.set((err as Error).message);
    } finally {
      this.state.isLoading.set(false);
    }
  }

  goToHistory(): void {
    this.router.navigate(['/history']);
  }
}
