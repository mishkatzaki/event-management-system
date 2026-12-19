export interface Person {
  id: string;
  fullName: string;
  role: string;
  bio: string;
  status: 'none' | 'sent' | 'received' | 'connected';
  email: string;
}
