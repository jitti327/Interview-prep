import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./components/home/home').then(m => m.Home),
  },
  {
    path: 'interview',
    loadComponent: () => import('./components/interview/interview').then(m => m.Interview),
  },
  {
    path: 'results/:id',
    loadComponent: () => import('./components/results/results').then(m => m.Results),
  },
  {
    path: 'history',
    loadComponent: () => import('./components/history/history').then(m => m.History),
  },
  {
    path: 'comparison/:idA/:idB',
    loadComponent: () => import('./components/comparison/comparison').then(m => m.Comparison),
  },
  { path: '**', redirectTo: '' },
];
