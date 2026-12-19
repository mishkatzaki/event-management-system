export interface Message {
  id: string;
  author: string;
  role: string;
  text: string;
  isUpdate: boolean;
  createdAt: string;
}

export interface Discussion {
  isOwner: boolean;
  messages: Message[];
}

export interface EventUpdate {
  eventId: string;
  eventTitle: string;
  text: string;
}
