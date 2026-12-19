import { AsyncPipe, DatePipe } from '@angular/common';
import { Component, Input, OnInit } from '@angular/core';
import { FormControl, FormGroup, FormGroupDirective, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { BehaviorSubject } from 'rxjs';
import { AuthService } from '../../../core/service/auth.service';
import { MessageService } from '../../../core/service/message.service';
import { Discussion } from '../../../models/message.model';

@Component({
  selector: 'app-event-discussion',
  imports: [AsyncPipe, DatePipe, ReactiveFormsModule, RouterLink, MatButtonModule, MatCheckboxModule, MatFormFieldModule, MatInputModule],
  templateUrl: './event-discussion.html',
  styleUrl: './event-discussion.css'
})
export class EventDiscussion implements OnInit {
  @Input({ required: true }) eventId = '';
  readonly discussion = new BehaviorSubject<Discussion>({ isOwner: false, messages: [] });
  readonly error = new BehaviorSubject('');

  readonly form = new FormGroup({
    text: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.pattern(/\S/), Validators.maxLength(1000)] }),
    isUpdate: new FormControl(false, { nonNullable: true })
  });

  constructor(readonly auth: AuthService, private service: MessageService) {}

  ngOnInit(): void {
    this.auth.loadCurrentUser().subscribe(user => {
      if (user) this.load();
    });
  }

  load(): void {
    this.service.getDiscussion(this.eventId).subscribe({
      next: discussion => this.discussion.next(discussion),
      error: () => this.error.next('The discussion could not be loaded.')
    });
  }

  send(formView: FormGroupDirective): void {
    if (this.form.invalid) return;

    const { text, isUpdate } = this.form.getRawValue();
    this.error.next('');
    this.service.post(this.eventId, text, isUpdate).subscribe({
      next: () => {
        formView.resetForm();
        this.load();
      },
      error: () => this.error.next('Your message could not be sent.')
    });
  }
}
