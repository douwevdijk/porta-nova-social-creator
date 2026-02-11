
export enum FloralEvent {
  VALENTINES = 'Valentine\'s Day',
  MOTHERS_DAY = 'Mother\'s Day',
  WEDDING = 'Wedding',
  HALLOWEEN = 'Halloween',
  EVERYDAY = 'Everyday Inspiration',
  CHRISTMAS = 'Christmas',
  SYMPATHY = 'Sympathy/Funeral',
  BOUQUET = 'Bouquet',
  WOMENS_DAY = 'International Women\'s Day',
  GRADUATION = 'Graduation Flowers',
  TABLE_ARRANGEMENT = 'Table Arrangement',
  EASTER = 'Easter',
  PORTA_NOVA_BRAND = 'Porta Nova',
  SINGLE_STEM = 'Single Stem arrangement',
  FASHION = 'Fashion',
  MEGA_ARRANGEMENTS = 'Mega Arrangements'
}

export enum ContentLanguage {
  ENGLISH = 'English',
  DUTCH = 'Dutch',
  GERMAN = 'German',
  FRENCH = 'French',
  ITALIAN = 'Italian',
  SPANISH = 'Spanish'
}

export enum OverlayPosition {
  TOP = 'Top',
  CENTER = 'Center',
  BOTTOM = 'Bottom'
}

export interface RoseImage {
  id: string;
  url: string;
  description: string;
  events?: FloralEvent[]; // Tags for filtering
}

export interface GeneratedCaption {
  title: string;
  body: string;
  hashtags: string;
}

export interface AppState {
  selectedImage: RoseImage | null;
  floristName: string;
  instagramHandle: string;
  facebookHandle: string;
  selectedEvent: FloralEvent;
  contentLanguage: ContentLanguage;
  overlayPosition: OverlayPosition;
  fontSize: number;
  isGenerating: boolean;
  captions: GeneratedCaption[];
  selectedCaptionIndex: number | null;
}
