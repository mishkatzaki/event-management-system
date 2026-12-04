
export type UserRole = 'Organizer' | 'Attendee';

export interface User {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
}
