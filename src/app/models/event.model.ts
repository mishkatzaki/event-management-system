export interface EventInput {
  title: string;
  description: string;
  category: string;
  location: string;
  startsAt: string;
  price: number;
}

export interface ManagedEvent extends EventInput {
  id: string;
  currency?: string;
  organizer?: string;
}

export interface EventItem {
  id: string;
  title: string;
  description: string;
  category: string;
  location: string;
  date: string;
  startTime: string;
  price: number;
  currency: string;
  organizer: string;
  imageUrl?: string;
  startsAt?: string;
}

export function eventStart(event: EventItem): Date {
  return new Date(event.startsAt ?? `${event.date} ${event.startTime}`);
}
