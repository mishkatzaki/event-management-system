export interface EventInput {
  title: string;
  description: string;
  category: string;
  location: string;
  startsAt: string;
}

export interface ManagedEvent extends EventInput {
  id: string;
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
}
