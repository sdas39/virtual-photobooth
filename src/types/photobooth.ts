export type FilterId = 'fresh' | 'flash' | 'film' | 'rosy' | 'mono';

export type TemplateId =
  | 'four-cut'
  | 'digicam'
  | 'film'
  | 'boarding-pass'
  | 'soft-mono'
  | 'cover-couple'
  | 'on-call';

export interface PairedPhoto {
  shotIndex: number;
  hostDataUrl: string;
  guestDataUrl: string;
}

export interface StripCustomization {
  template: TemplateId;
  filter: FilterId;
  caption: string;
  city1: string;
  city2: string;
  dateTime: string;
}

export type BoothScreen =
  | 'waiting'
  | 'join'
  | 'curtain-opening'
  | 'camera'
  | 'studio'
  | 'reveal';

export type PeerMessage =
  | { type: 'HOST_INFO'; name: string }
  | { type: 'GUEST_JOIN'; name: string }
  | { type: 'FILTER_CHANGE'; filter: FilterId }
  | { type: 'START_SEQUENCE'; startAt: number }
  | { type: 'SHOT_CAPTURED'; shotIndex: number; dataUrl: string; from: 'host' | 'guest' }
  | { type: 'RETAKE_STRIP' }
  | { type: 'PING' }
  | { type: 'PONG' };
