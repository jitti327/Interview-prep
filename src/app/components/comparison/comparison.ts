import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { Api } from '../../services/api';
import { InterviewState } from '../../services/interview-state';
import { SessionWithQuestions } from '../../models/interview.models';

@Component({
  selector: 'app-comparison',
  imports: [CommonModule],
  templateUrl: './comparison.html',
  styleUrl: './comparison.css',
})
export class Comparison implements OnInit {
  readonly Math = Math;
  private readonly api = inject(Api);
  private readonly stateService = inject(InterviewState);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly sessionA = signal<SessionWithQuestions | null>(null);
  readonly sessionB = signal<SessionWithQuestions | null>(null);
  readonly loading = signal(true);

  async ngOnInit(): Promise<void> {
    const idA = this.route.snapshot.paramMap.get('idA');
    const idB = this.route.snapshot.paramMap.get('idB');

    if (!idA || !idB) {
      this.router.navigate(['/history']);
      return;
    }

    try {
      const sessionKey = this.stateService.sessionKey();
      const [a, b] = await Promise.all([
        this.api.getSession(idA, sessionKey),
        this.api.getSession(idB, sessionKey),
      ]);
      this.sessionA.set(a);
      this.sessionB.set(b);
    } catch {
      this.router.navigate(['/history']);
    } finally {
      this.loading.set(false);
    }
  }

  improvement(): number {
    const a = this.sessionA()?.session.overall_score ?? 0;
    const b = this.sessionB()?.session.overall_score ?? 0;
    return b - a;
  }

  getWinnerClass(session: 'a' | 'b'): string {
    const a = this.sessionA()?.session.overall_score ?? 0;
    const b = this.sessionB()?.session.overall_score ?? 0;
    if (session === 'a' && a >= b) return 'winner';
    if (session === 'b' && b >= a) return 'winner';
    return '';
  }

  getScoreClass(score: number): string {
    if (score >= 7) return 'score-high';
    if (score >= 5) return 'score-mid';
    return 'score-low';
  }

  categories(): { name: string; scoreA: number; scoreB: number }[] {
    const qsA = this.sessionA()?.questions ?? [];
    const qsB = this.sessionB()?.questions ?? [];

    const catMap: Record<string, { sumA: number; countA: number; sumB: number; countB: number }> = {};

    for (const q of qsA) {
      if (!catMap[q.category]) catMap[q.category] = { sumA: 0, countA: 0, sumB: 0, countB: 0 };
      catMap[q.category].sumA += q.score ?? 0;
      catMap[q.category].countA++;
    }
    for (const q of qsB) {
      if (!catMap[q.category]) catMap[q.category] = { sumA: 0, countA: 0, sumB: 0, countB: 0 };
      catMap[q.category].sumB += q.score ?? 0;
      catMap[q.category].countB++;
    }

    return Object.entries(catMap).map(([name, v]) => ({
      name,
      scoreA: v.countA > 0 ? v.sumA / v.countA : 0,
      scoreB: v.countB > 0 ? v.sumB / v.countB : 0,
    }));
  }

  getBestCategory(): string {
    const cats = this.categories();
    if (!cats.length) return '—';
    return cats.reduce((best, c) => c.scoreB > best.scoreB ? c : best).name;
  }

  getWeakestCategory(): string {
    const cats = this.categories();
    if (!cats.length) return '—';
    return cats.reduce((worst, c) => c.scoreB < worst.scoreB ? c : worst).name;
  }

  formatDate(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  }

  goBack(): void {
    this.router.navigate(['/history']);
  }

  goHome(): void {
    this.router.navigate(['/']);
  }
}
