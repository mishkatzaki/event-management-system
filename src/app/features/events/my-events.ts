import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { EventService } from '../../core/service/event.service';
import { ManagedEvent } from '../../models/event.model';

@Component({
  selector: 'app-my-events',
  imports: [DatePipe, ReactiveFormsModule],
  templateUrl: './my-events.html',
  styleUrl: './my-events.css'
})
export class MyEvents {
  private readonly api = inject(EventService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly builder = inject(FormBuilder).nonNullable;

  readonly events = signal<ManagedEvent[]>([]);
  readonly loading = signal(false);
  readonly listError = signal('');
  readonly busy = signal(false);
  readonly error = signal('');
  readonly status = signal('');
  readonly editorOpen = signal(false);
  readonly editingId = signal<string | null>(null);
  readonly pendingDelete = signal<string | null>(null);

  readonly form = this.builder.group({
    title: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(120)]],
    description: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(2000)]],
    category: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(80)]],
    location: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(160)]],
    startsAt: ['', Validators.required],
    price: [150, [Validators.required, Validators.min(50), Validators.max(5000)]]
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.listError.set('');
    this.loading.set(true);
    this.api.listMine().pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.loading.set(false))
    ).subscribe({
      next: events => this.events.set(events),
      error: error => this.listError.set(this.errorMessage(error, 'Could not load your events.'))
    });
  }

  openEditor(event?: ManagedEvent): void {
    this.error.set('');
    this.status.set('');
    this.pendingDelete.set(null);
    this.editingId.set(event?.id ?? null);
    this.form.reset();
    if (event) {
      const localDate = new Date(event.startsAt);
      const localTime = new Date(localDate.getTime() - localDate.getTimezoneOffset() * 60_000);
      this.form.patchValue({ ...event, startsAt: localTime.toISOString().slice(0, 16) });
    }
    this.editorOpen.set(true);
  }

  save(): void {
    if (this.busy()) return;
    this.error.set('');
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    const value = this.form.getRawValue();
    const date = new Date(value.startsAt);
    if (Number.isNaN(date.getTime())) {
      this.error.set('Enter a valid start date and time.');
      return;
    }

    const id = this.editingId();
    const event = {
      title: value.title.trim(),
      description: value.description.trim(),
      category: value.category.trim(),
      location: value.location.trim(),
      startsAt: date.toISOString(),
      price: value.price
    };
    const request = id ? this.api.update(id, event) : this.api.create(event);
    this.busy.set(true);
    request.pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.busy.set(false))
    ).subscribe({
      next: saved => {
        this.events.update(events => id
          ? events.map(existing => existing.id === id ? saved : existing)
          : [saved, ...events]);
        this.editorOpen.set(false);
        this.status.set(id ? 'Event updated.' : 'Event created.');
      },
      error: error => this.error.set(this.errorMessage(error, 'Could not save the event.'))
    });
  }

  confirmDelete(event: ManagedEvent): void {
    this.error.set('');
    this.status.set('');
    this.pendingDelete.set(event.id);
  }

  remove(event: ManagedEvent): void {
    if (this.busy() || this.pendingDelete() !== event.id) return;
    this.error.set('');
    this.busy.set(true);
    this.api.delete(event.id).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.busy.set(false))
    ).subscribe({
      next: () => {
        this.events.update(events => events.filter(existing => existing.id !== event.id));
        this.pendingDelete.set(null);
        this.status.set('Event deleted.');
      },
      error: error => this.error.set(this.errorMessage(error, 'Could not delete the event.'))
    });
  }

  private errorMessage(error: unknown, fallback: string): string {
    if (!(error instanceof HttpErrorResponse)) return fallback;
    if (error.status === 0) return 'Could not reach the event server.';
    if (error.status === 401) return 'Your session has expired. Log in again.';
    if (error.status === 403) return 'You do not have permission to manage this event.';
    if (error.status === 404) return 'This event is unavailable.';
    return fallback;
  }
}
