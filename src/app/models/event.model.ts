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
