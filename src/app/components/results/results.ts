import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { Api } from '../../services/api';
import { InterviewState } from '../../services/interview-state';
import { SessionWithQuestions, InterviewQuestion } from '../../models/interview.models';

@Component({
  selector: 'app-results',
  imports: [CommonModule],
  templateUrl: './results.html',
  styleUrl: './results.css',
})
export class Results implements OnInit {

  private readonly api = inject(Api);
  private readonly state = inject(InterviewState);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly sessionData = signal<SessionWithQuestions | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly expandedSet = new Set<string>();
  readonly expanded = signal<Set<string>>(new Set());

  async ngOnInit(): Promise<void> {
    const sessionId = this.route.snapshot.paramMap.get('id');
    if (!sessionId) {
      this.router.navigate(['/']);
      return;
    }
    try {
      const data = await this.api.getSession(sessionId, this.state.sessionKey());
      this.sessionData.set(data);
    } catch (err) {
      this.error.set((err as Error).message);
    } finally {
      this.loading.set(false);
    }
  }

  toggleExpand(id: string): void {
    const s = new Set(this.expanded());
    if (s.has(id)) s.delete(id);
    else s.add(id);
    this.expanded.set(s);
  }

  getScore(): string {
    const score = this.sessionData()?.session.overall_score;
    return score != null ? score.toFixed(1) : '—';
  }

  getScoreLabel(): string {
    const score = this.sessionData()?.session.overall_score ?? 0;
    if (score >= 8.5) return 'Outstanding!';
    if (score >= 7.0) return 'Good Performance';
    if (score >= 5.5) return 'Needs Work';
    if (score >= 3.5) return 'Significant Gaps';
    return 'Needs Major Study';
  }

  getScoreMessage(): string {
    const score = this.sessionData()?.session.overall_score ?? 0;
    if (score >= 8.5) return 'You demonstrated strong technical depth. A few refinements and you\'re interview-ready.';
    if (score >= 7.0) return 'Solid fundamentals but needs sharper examples and more depth on key topics.';
    if (score >= 5.5) return 'You understand the basics but lack depth. Study the feedback carefully.';
    if (score >= 3.5) return 'Clear gaps in knowledge. Focus on the improvement areas before your next interview.';
    return 'Significant preparation needed. Review each topic from the ground up with the ideal answer guides.';
  }

  getScoreRingStyle(): string {
    const score = this.sessionData()?.session.overall_score ?? 0;
    const pct = (score / 10) * 100;
    let color = '#f87171';
    if (score >= 8.5) color = '#22c55e';
    else if (score >= 7.0) color = '#4ade80';
    else if (score >= 5.5) color = '#fbbf24';
    else if (score >= 3.5) color = '#fb923c';
    return `background: conic-gradient(${color} ${pct}%, #1e293b ${pct}%); padding: 6px;`;
  }

  getScoreClass(score: number): string {
    if (score >= 7) return 'score-high';
    if (score >= 5) return 'score-mid';
    return 'score-low';
  }

  formatDate(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  }

  goHome(): void {
    this.state.resetInterview();
    this.router.navigate(['/']);
  }

  goHistory(): void {
    this.router.navigate(['/history']);
  }

  startNew(): void {
    this.state.resetInterview();
    this.router.navigate(['/']);
  }
}
