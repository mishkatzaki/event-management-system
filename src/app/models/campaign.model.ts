export interface CampaignInput {
  eventId: string;
  subject: string;
  message: string;
}

export interface CampaignResult {
  recipients: number;
  emailed: number;
}

export interface CampaignStats {
  id: string;
  subject: string;
  createdAt: string;
  recipients: number;
  clicks: number;
  bookings: number;
}

export interface Promotion extends CampaignInput {
  id: string;
}
