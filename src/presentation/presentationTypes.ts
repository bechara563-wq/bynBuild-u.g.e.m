export type SlideTransitionKind = 'fade' | 'slide' | 'zoom';

export type SlideAccentTone = 'emerald' | 'gold' | 'teal' | 'sky';

export type SlideVisualKey =
  | 'opening'
  | 'overview'
  | 'vision'
  | 'problems'
  | 'registration'
  | 'add-duty'
  | 'schedule'
  | 'president-dashboard'
  | 'permissions'
  | 'attendance'
  | 'notifications'
  | 'reports-pdf'
  | 'security'
  | 'impact'
  | 'finale';

export interface PresentationPoint {
  id: string;
  title: string;
  description: string;
}

export interface PresentationComparisonItem {
  before: string;
  after: string;
}

export interface PresentationSlide {
  id: number;
  slug: string;
  order: number;
  chapterLabel: string;
  title: string;
  subtitle: string;
  summary: string;
  transition: SlideTransitionKind;
  accent: SlideAccentTone;
  visualKey: SlideVisualKey;
  durationMs: number;
  voiceover: string;
  points?: PresentationPoint[];
  comparisons?: PresentationComparisonItem[];
  quote?: string;
  tagline?: string;
}
