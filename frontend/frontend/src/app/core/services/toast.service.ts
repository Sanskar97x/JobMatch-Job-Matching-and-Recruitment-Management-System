import { Injectable, signal } from '@angular/core';

export type ToastKind = 'success' | 'error' | 'info';

export interface Toast {
  id: number;
  kind: ToastKind;
  title: string;
  message?: string;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  private nextId = 0;
  private readonly items = signal<Toast[]>([]);
  readonly toasts = this.items.asReadonly();

  success(title: string, message?: string): void {
    this.push('success', title, message);
  }

  info(title: string, message?: string): void {
    this.push('info', title, message);
  }

  error(title: string, message?: string): void {
    this.push('error', title, message, 7000);
  }

  dismiss(id: number): void {
    this.items.update((toasts) => toasts.filter((toast) => toast.id !== id));
  }

  private push(kind: ToastKind, title: string, message?: string, delay = 4500): void {
    const id = ++this.nextId;
    this.items.update((toasts) => [...toasts.slice(-3), { id, kind, title, message }]);
    setTimeout(() => this.dismiss(id), delay);
  }
}
