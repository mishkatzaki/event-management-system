import { AsyncPipe, DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component } from '@angular/core';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BehaviorSubject, finalize } from 'rxjs';
import { EventService } from '../../core/service/event.service';
import { CATEGORIES, EventItem, TicketType } from '../../models/event.model';

@Component({
  selector: 'app-my-events',
  imports: [AsyncPipe, DatePipe, ReactiveFormsModule, RouterLink],
  templateUrl: './my-events.html',
  styleUrl: './my-events.css'
})
export class MyEvents {
  readonly events = new BehaviorSubject<EventItem[]>([]);
  readonly loading = new BehaviorSubject(false);
  readonly listError = new BehaviorSubject('');
  readonly busy = new BehaviorSubject(false);
  readonly error = new BehaviorSubject('');
  readonly status = new BehaviorSubject('');
  readonly editorOpen = new BehaviorSubject(false);
  readonly editingId = new BehaviorSubject<string | null>(null);
  readonly pendingDelete = new BehaviorSubject<string | null>(null);

  readonly categories = CATEGORIES;

  readonly form = new FormGroup({
    title: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.pattern(/\S/), Validators.maxLength(120)] }),
    description: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.pattern(/\S/), Validators.maxLength(2000)] }),
    category: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.pattern(/\S/), Validators.maxLength(80)] }),
    location: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.pattern(/\S/), Validators.maxLength(160)] }),
    startsAt: new FormControl('', { nonNullable: true, validators: Validators.required }),
    schedule: new FormControl('', { nonNullable: true, validators: Validators.maxLength(2000) }),
    imageUrl: new FormControl('', { nonNullable: true }),
    videoUrl: new FormControl('', { nonNullable: true }),
    ticketTypes: new FormArray([this.ticketGroup()])
  });

  constructor(private api: EventService) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.listError.next('');
    this.loading.next(true);
    this.api.listMine().pipe(
      finalize(() => this.loading.next(false))
    ).subscribe({
      next: events => this.events.next(events),
      error: error => this.listError.next(this.errorMessage(error, 'Could not load your events.'))
    });
  }

  openEditor(event?: EventItem): void {
    this.error.next('');
    this.status.next('');
    this.pendingDelete.next(null);
    this.editingId.next(event?.id ?? null);
    this.form.reset();
    const types = event?.ticketTypes ?? [undefined];
    this.form.setControl('ticketTypes', new FormArray(types.map(type => this.ticketGroup(type))));
    if (event) {
      const localDate = new Date(event.startsAt);
      const localTime = new Date(localDate.getTime() - localDate.getTimezoneOffset() * 60_000);
      this.form.patchValue({ ...event, startsAt: localTime.toISOString().slice(0, 16) });
    }
    this.editorOpen.next(true);
  }

  save(): void {
    if (this.busy.value) return;
    this.error.next('');
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    const value = this.form.getRawValue();
    const date = new Date(value.startsAt);
    if (Number.isNaN(date.getTime())) {
      this.error.next('Enter a valid start date and time.');
      return;
    }

    const names = value.ticketTypes.map(type => type.name.trim());
    if (new Set(names).size !== names.length) {
      this.error.next('Each ticket type needs a different name.');
      return;
    }

    const id = this.editingId.value;
    const event = {
      title: value.title.trim(),
      description: value.description.trim(),
      category: value.category.trim(),
      location: value.location.trim(),
      startsAt: date.toISOString(),
      schedule: value.schedule.trim(),
      imageUrl: value.imageUrl,
      videoUrl: value.videoUrl,
      ticketTypes: value.ticketTypes
    };
    const request = id ? this.api.update(id, event) : this.api.create(event);
    this.busy.next(true);
    request.pipe(
      finalize(() => this.busy.next(false))
    ).subscribe({
      next: saved => {
        this.events.next(id
          ? this.events.value.map(existing => existing.id === id ? saved : existing)
          : [saved, ...this.events.value]);
        this.editorOpen.next(false);
        this.status.next(id ? 'Event updated.' : 'Event created.');
      },
      error: error => this.error.next(this.errorMessage(error, 'Could not save the event.'))
    });
  }

  addTicketType(): void {
    this.form.controls.ticketTypes.push(this.ticketGroup({ name: '', price: 150, capacity: 100 }));
  }

  upload(input: HTMLInputElement, field: 'imageUrl' | 'videoUrl'): void {
    const file = input.files?.[0];
    if (!file) return;

    this.error.next('');
    this.busy.next(true);
    this.api.upload(file).pipe(
      finalize(() => this.busy.next(false))
    ).subscribe({
      next: url => this.form.controls[field].setValue(url),
      error: error => this.error.next(error.error?.message || 'Could not upload the file.')
    });
  }

  private ticketGroup(type: TicketType = { name: 'General admission', price: 150, capacity: 100 }) {
    return new FormGroup({
      name: new FormControl(type.name, { nonNullable: true, validators: [Validators.required, Validators.pattern(/\S/), Validators.maxLength(60)] }),
      price: new FormControl(type.price, { nonNullable: true, validators: [Validators.required, Validators.min(50), Validators.max(5000)] }),
      capacity: new FormControl(type.capacity, { nonNullable: true, validators: [Validators.required, Validators.min(1), Validators.max(100000), Validators.pattern(/^\d+$/)] })
    });
  }

  confirmDelete(event: EventItem): void {
    this.error.next('');
    this.status.next('');
    this.pendingDelete.next(event.id);
  }

  remove(event: EventItem): void {
    if (this.busy.value || this.pendingDelete.value !== event.id) return;
    this.error.next('');
    this.busy.next(true);
    this.api.delete(event.id).pipe(
      finalize(() => this.busy.next(false))
    ).subscribe({
      next: () => {
        this.events.next(this.events.value.filter(existing => existing.id !== event.id));
        this.pendingDelete.next(null);
        this.status.next('Event deleted.');
      },
      error: error => this.error.next(this.errorMessage(error, 'Could not delete the event.'))
    });
  }

  private errorMessage(error: unknown, fallback: string): string {
    if (!(error instanceof HttpErrorResponse)) return fallback;
    if (error.status === 0) return 'Could not reach the event server.';
    if (error.status === 400) return error.error?.message || fallback;
    if (error.status === 401) return 'Your session has expired. Log in again.';
    if (error.status === 403) return 'You do not have permission to manage this event.';
    if (error.status === 404) return 'This event is unavailable.';
    return fallback;
  }
}
