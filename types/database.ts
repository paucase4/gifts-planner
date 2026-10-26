export type OccasionRecurrence = 'yearly' | 'once';
export type GiftPriority = 'low' | 'normal' | 'high';
export type GiftCategory =
  | 'product'
  | 'travel'
  | 'experience'
  | 'meal'
  | 'service'
  | 'handmade'
  | 'time'
  | 'other';
export type GiftStatus =
  | 'idea'
  | 'planned'
  | 'purchased'
  | 'booked'
  | 'prepared'
  | 'given'
  | 'completed'
  | 'discarded';

export type PersonRow = {
  id: string;
  owner_id: string;
  name: string;
  notes: string | null;
  likes: string | null;
  dislikes: string | null;
  needs: string | null;
  mentioned: string | null;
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
  category: GiftCategory | null;
  notes: string | null;
  product_url: string | null;
  estimated_price: number | null;
  currency: string | null;
  priority: GiftPriority;
  status: GiftStatus;
  created_at: string;
  updated_at: string;
};
