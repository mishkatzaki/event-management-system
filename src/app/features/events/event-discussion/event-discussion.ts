import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormBuilder, FormGroupDirective, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { AuthService } from '../../../core/service/auth.service';
import { MessageService } from '../../../core/service/message.service';
import { Discussion } from '../../../models/message.model';

@Component({
  selector: 'app-event-discussion',
  imports: [DatePipe, ReactiveFormsModule, RouterLink, MatButtonModule, MatCheckboxModule, MatFormFieldModule, MatInputModule],
  templateUrl: './event-discussion.html',
  styleUrl: './event-discussion.css'
})
export class EventDiscussion implements OnInit {
  private readonly service = inject(MessageService);
  private readonly auth = inject(AuthService);
  readonly user = this.auth.currentUser;
  readonly eventId = input.required<string>();
  readonly discussion = signal<Discussion>({ isOwner: false, messages: [] });
  readonly error = signal('');

  readonly form = inject(FormBuilder).nonNullable.group({
    text: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(1000)]],
    isUpdate: [false]
  });

  ngOnInit(): void {
    this.auth.loadCurrentUser().subscribe(user => {
      if (user) this.load();
    });
  }

  load(): void {
    this.service.getDiscussion(this.eventId()).subscribe({
      next: discussion => this.discussion.set(discussion),
      error: () => this.error.set('The discussion could not be loaded.')
    });
  }

  send(formView: FormGroupDirective): void {
    if (this.form.invalid) return;

    const { text, isUpdate } = this.form.getRawValue();
    this.error.set('');
    this.service.post(this.eventId(), text, isUpdate).subscribe({
      next: () => {
        formView.resetForm();
        this.load();
      },
      error: () => this.error.set('Your message could not be sent.')
    });
  }
}
