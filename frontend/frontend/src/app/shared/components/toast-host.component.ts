import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-toast-host',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="toast-stack" role="status" aria-live="polite">
      @for (toast of toastService.toasts(); track toast.id) {
        <div class="toast" [class]="'toast toast--' + toast.kind">
          <span class="toast__mark" aria-hidden="true">
            {{ toast.kind === 'success' ? '✓' : toast.kind === 'error' ? '!' : 'i' }}
          </span>
          <div class="toast__body">
            <strong>{{ toast.title }}</strong>
            @if (toast.message) {
              <span>{{ toast.message }}</span>
            }
          </div>
          <button type="button" class="toast__close" (click)="toastService.dismiss(toast.id)" aria-label="Dismiss">
            ×
          </button>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .toast-stack {
        position: fixed;
        right: 1rem;
        bottom: 1rem;
        z-index: 100;
        display: grid;
        gap: 0.5rem;
        width: min(24rem, calc(100vw - 2rem));
      }
      .toast {
        display: flex;
        gap: 0.75rem;
        align-items: flex-start;
        padding: 0.85rem 0.9rem;
        border: 1px solid var(--line);
        border-left-width: 4px;
        border-radius: 4px;
        background: var(--panel);
        box-shadow: 0 12px 32px rgb(22 58 58 / 14%);
        animation: toast-in 180ms ease-out;
      }
      .toast--success { border-left-color: var(--teal); }
      .toast--error { border-left-color: var(--signal); }
      .toast--info { border-left-color: var(--amber); }
      .toast__mark {
        display: grid;
        place-items: center;
        width: 1.35rem;
        height: 1.35rem;
        border-radius: 50%;
        background: var(--paper);
        font: 700 0.8rem/1 var(--font-mono);
        flex: none;
      }
      .toast__body { display: grid; gap: 0.15rem; font-size: 0.875rem; }
      .toast__body span { color: var(--muted); }
      .toast__close {
        margin-left: auto;
        border: 0;
        background: none;
        color: var(--muted);
        cursor: pointer;
        font-size: 1.1rem;
        line-height: 1;
      }
      @keyframes toast-in { from { opacity: 0; transform: translateY(8px); } }
      @media (prefers-reduced-motion: reduce) { .toast { animation: none; } }
    `,
  ],
})
export class ToastHostComponent {
  readonly toastService = inject(ToastService);
}
