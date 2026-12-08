export type Category = 'library' | 'academic' | 'union' | 'cafe' | 'outdoor' | 'recreation';
export type BusyLevel = 'closed' | 'low' | 'moderate' | 'high';
export type SortKey = 'recommended' | 'rating' | 'distance' | 'quiet' | 'least-busy' | 'name';

export type TimeInterval = [number, number];
export interface SpotSchedule {
  date: string;
  time: string;
  timeZone: string;
  hours: {
    status: 'open' | 'closed' | 'unknown' | 'outdoor';
    intervals: TimeInterval[] | null;
    until: number | null;
    sourceUrl?: string;
    note?: string;
    updatedAt?: string;
    week: { date: string; intervals: TimeInterval[] | null }[];
  };
  classrooms: {
    status: 'ready' | 'unavailable' | 'stale' | 'outside-term';
    updatedAt?: string;
    sourceUrl?: string;
    term: string | null;
    note: string;
    rooms: {
      number: string;
      status: 'unknown' | 'closed' | 'class' | 'gap';
      until: number | null;
      freeMinutes: number | null;
      unresolved: boolean;
      meetings: { title: string; start: number; end: number }[];
      gaps: TimeInterval[];
    }[];
  };
}

export interface StudySpot {
  id: string;
  name: string;
  category: Category;
  description: string;
  address: string;
  lat: number;
  lng: number;
  hours: string;
  archived: boolean;
  sourceUrl?: string;
  accessNotes?: string;
  checkedAt?: string;
  imageUrl: string | null;
  seatingTypes: string[];
  sceneryTags: string[];
  busyTimes: number[];
  reviewCount: number;
  rating: number | null;
  noise: number;
  outlets: number;
  wifi: number;
  seating: number;
  busyNow: number;
  busyLevel: BusyLevel;
  distanceMeters?: number;
  walkMinutes?: number;
}

export interface ReviewInput {
  rating: number;
  noise: number;
  outlets: number;
  wifi: number;
  seating: number;
  body: string;
}

export interface Review extends ReviewInput {
  id: string;
  locationId: string;
  userId: string;
  username: string;
  createdAt: string;
  updatedAt: string;
  locationName?: string;
}

export interface Filters {
  q: string;
  category: Category[];
  seating: string[];
  scenery: string[];
  noiseMax?: number;
  outletsMin?: number;
  wifiMin?: number;
  ratingMin?: number;
  busyMax?: 'low' | 'moderate';
  maxWalkMin?: number;
  sort: SortKey;
}
