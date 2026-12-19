import { Injectable, signal } from '@angular/core';

export interface Toast {
  id: number;
  message: string;
  kind: 'success' | 'error' | 'info';
}

/**
 * Small toast notifications for action feedback ("Added to bag",
 * "Could not reach the store service", ...). Toasts stack in the
 * corner and dismiss themselves; the component only renders them.
 */
@Injectable({ providedIn: 'root' })
export class ToastService {
  toasts = signal<Toast[]>([]);
  private nextId = 1;

  success(message: string): void {
    this.show(message, 'success');
  }

  error(message: string): void {
    this.show(message, 'error');
  }

  info(message: string): void {
    this.show(message, 'info');
  }

  dismiss(id: number): void {
    this.toasts.update(list => list.filter(t => t.id !== id));
  }

  private show(message: string, kind: Toast['kind']): void {
    const id = this.nextId++;
    // keep at most three on screen so they never cover the page
    this.toasts.update(list => [...list.slice(-2), { id, message, kind }]);
    // errors stay a little longer — they usually need reading
    setTimeout(() => this.dismiss(id), kind === 'error' ? 6000 : 3600);
  }
}
