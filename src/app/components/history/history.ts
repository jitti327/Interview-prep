import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Api } from '../../services/api';
import { InterviewState } from '../../services/interview-state';
import { InterviewSession } from '../../models/interview.models';

@Component({
  selector: 'app-history',
  imports: [CommonModule],
  templateUrl: './history.html',
  styleUrl: './history.css',
})
export class History  implements OnInit {
  readonly Math = Math;
  private readonly api = inject(Api);
  private readonly stateService = inject(InterviewState);
  private readonly router = inject(Router);

  readonly sessions = signal<InterviewSession[]>([]);
  readonly loading = signal(true);
  readonly selectedIds = signal<string[]>([]);

  async ngOnInit(): Promise<void> {
    try {
      const data = await this.api.getSessions(this.stateService.sessionKey());
      this.sessions.set(data);
    } finally {
      this.loading.set(false);
    }
  }

  toggleSelect(id: string): void {
    const current = this.selectedIds();
    if (current.includes(id)) {
      this.selectedIds.set(current.filter(i => i !== id));
    } else if (current.length < 2) {
      this.selectedIds.set([...current, id]);
    } else {
      this.selectedIds.set([current[1], id]);
    }
  }

  compareSelected(): void {
    const ids = this.selectedIds();
    if (ids.length === 2) {
      this.router.navigate(['/comparison', ids[0], ids[1]]);
    }
  }

  viewSession(id: string): void {
    this.router.navigate(['/results', id]);
  }

  goHome(): void {
    this.router.navigate(['/']);
  }

  getScoreClass(score: number): string {
    if (score >= 7) return 'score-high';
    if (score >= 5) return 'score-mid';
    return 'score-low';
  }

  formatDate(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  }

  getAvgScore(): string {
    const s = this.sessions();
    if (!s.length) return '—';
    const avg = s.reduce((acc, sess) => acc + (sess.overall_score || 0), 0) / s.length;
    return avg.toFixed(1);
  }

  getBestScore(): string {
    const s = this.sessions();
    if (!s.length) return '—';
    return Math.max(...s.map(sess => sess.overall_score || 0)).toFixed(1);
  }

  getTrend(): number {
    const s = this.sessions();
    if (s.length < 2) return 0;
    const latest = s[0].overall_score || 0;
    const prev = s[1].overall_score || 0;
    return latest - prev;
  }
}
