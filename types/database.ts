export type OccasionRecurrence = 'yearly' | 'once';
export type GiftPriority = 'low' | 'normal' | 'high';
export type GiftStatus = 'idea' | 'purchased' | 'given' | 'discarded';

export type PersonRow = {
  id: string;
  owner_id: string;
  name: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type OccasionRow = {
  id: string;
  owner_id: string;
  person_id: string;
  title: string;
  recurrence: OccasionRecurrence;
  event_date: string | null;
  month: number | null;
  day: number | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type GiftIdeaRow = {
  id: string;
  owner_id: string;
  person_id: string;
  occasion_id: string | null;
  title: string;
  notes: string | null;
  product_url: string | null;
  estimated_price: number | null;
  currency: string | null;
  priority: GiftPriority;
  status: GiftStatus;
  created_at: string;
  updated_at: string;
};
