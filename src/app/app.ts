import { Component, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { InterviewState } from './services/interview-state';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  private readonly state = inject(InterviewState);
  protected readonly title = signal('interview-prep');

  constructor() {
    this.state.initializeSessionKey();
  }
}
