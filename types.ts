
export interface Rider {
  id: string;
  name: string;
  bikeModel?: string;
  lat: number;
  lng: number;
  speed: number; // in km/h
  speedHistory: number[]; 
  totalDistance: number; // in km
  notes: string;
  lastUpdated: number;
  avatar: string;
  status: 'active' | 'stopped' | 'disconnected';
}

export interface Group {
  id: string;
  name: string;
  code: string;
  createdBy: string;
  members: Rider[];
}

export interface RideSession {
  id: string;
  name: string;
  destination: {
    lat: number;
    lng: number;
    label: string;
  };
  riders: Rider[];
}

export interface MeetingAnalysis {
  distanceToMeet: number;
  timeToMeetMinutes: number;
  suggestion: string;
}
