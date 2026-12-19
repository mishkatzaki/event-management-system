export interface EventInput {
  title: string;
  description: string;
  category: string;
  location: string;
  startsAt: string;
  price: number;
}

export interface EventItem extends EventInput {
  id: string;
  currency: string;
  organizer: string;
}

export function hasEnded(event: EventItem): boolean {
  return new Date(event.startsAt).getTime() <= Date.now();
}
