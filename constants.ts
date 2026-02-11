
import { RoseImage, FloralEvent, ContentLanguage } from './types';

export const PORTA_NOVA_IMAGES: RoseImage[] = [
  { 
    id: 'pn-app-1', 
    url: '/images/Porta-Nova-App-1-scaled.jpg', 
    description: 'Porta Nova Red Naomi - Premium Selection', 
    events: [FloralEvent.EVERYDAY, FloralEvent.WEDDING, FloralEvent.VALENTINES, FloralEvent.MEGA_ARRANGEMENTS] 
  },
  { 
    id: 'pn-app-22', 
    url: '/images/Porta-Nova-App-22-scaled.jpg', 
    description: 'Porta Nova Red Naomi - Luxury Close-up', 
    events: [FloralEvent.HALLOWEEN] 
  },
  { 
    id: 'pn-app-2', 
    url: '/images/Porta-Nova-App-2-scaled.jpg', 
    description: 'Porta Nova Red Naomi - Floral Arrangement', 
    events: [FloralEvent.EVERYDAY, FloralEvent.MOTHERS_DAY, FloralEvent.VALENTINES, FloralEvent.MEGA_ARRANGEMENTS] 
  },
  { 
    id: 'pn-app-3', 
    url: '/images/Porta-Nova-App-3-scaled.jpg', 
    description: 'Porta Nova Red Naomi - Artistic Design', 
    events: [FloralEvent.EVERYDAY, FloralEvent.VALENTINES] 
  },
  { 
    id: 'pn-app-4', 
    url: '/images/Porta-Nova-App-4-scaled.jpg', 
    description: 'Porta Nova Red Naomi - Valentine Inspiration', 
    events: [FloralEvent.VALENTINES, FloralEvent.EVERYDAY] 
  },
  { 
    id: 'pn-app-5', 
    url: '/images/Porta-Nova-App-5-scaled.jpg', 
    description: 'Porta Nova Red Naomi - Classic Bouquet', 
    events: [FloralEvent.EVERYDAY, FloralEvent.MOTHERS_DAY, FloralEvent.WOMENS_DAY, FloralEvent.VALENTINES, FloralEvent.SINGLE_STEM] 
  },
  { 
    id: 'pn-app-6', 
    url: '/images/Porta-Nova-App-6-scaled.jpg', 
    description: 'Porta Nova Red Naomi - Everlasting Quality', 
    events: [FloralEvent.EVERYDAY, FloralEvent.VALENTINES, FloralEvent.SINGLE_STEM] 
  },
  { 
    id: 'pn-app-7', 
    url: '/images/Porta-Nova-App-7-scaled.jpg', 
    description: 'Porta Nova Red Naomi - Seasonal Arrangement', 
    events: [FloralEvent.EVERYDAY, FloralEvent.VALENTINES, FloralEvent.MOTHERS_DAY, FloralEvent.WEDDING, FloralEvent.SYMPATHY] 
  },
  { 
    id: 'pn-app-09', 
    url: '/images/Porta-Nova-App-09.jpg', 
    description: 'Porta Nova Red Naomi - Close Detail', 
    events: [FloralEvent.EVERYDAY, FloralEvent.VALENTINES, FloralEvent.FASHION] 
  },
  { 
    id: 'pn-app-10', 
    url: '/images/Porta-Nova-App-10-scaled.jpg', 
    description: 'Porta Nova Red Naomi - Luxury Box', 
    events: [FloralEvent.VALENTINES, FloralEvent.MOTHERS_DAY, FloralEvent.WEDDING] 
  },
  { 
    id: 'pn-app-21', 
    url: '/images/Porta-Nova-App-21-scaled.jpg', 
    description: 'Porta Nova Red Naomi - Supreme Quality', 
    events: [FloralEvent.HALLOWEEN] 
  },
  { 
    id: 'pn-app-20', 
    url: '/images/Porta-Nova-App-20-scaled.jpg', 
    description: 'Porta Nova Red Naomi - Red Velvet petals', 
    events: [FloralEvent.HALLOWEEN] 
  },
  { 
    id: 'pn-app-19', 
    url: '/images/Porta-Nova-App-19-scaled.jpg', 
    description: 'Porta Nova Red Naomi - Floral Sculpture', 
    events: [FloralEvent.EVERYDAY, FloralEvent.SYMPATHY, FloralEvent.CHRISTMAS] 
  },
  { 
    id: 'pn-app-18', 
    url: '/images/Porta-Nova-App-18-scaled.jpg', 
    description: 'Porta Nova Red Naomi - Gift Bouquet', 
    events: [FloralEvent.EVERYDAY, FloralEvent.WOMENS_DAY, FloralEvent.VALENTINES, FloralEvent.BOUQUET] 
  },
  { 
    id: 'pn-app-17', 
    url: '/images/Porta-Nova-App-17-scaled.jpg', 
    description: 'Porta Nova Red Naomi - Event Decor', 
    events: [FloralEvent.EVERYDAY, FloralEvent.VALENTINES, FloralEvent.MOTHERS_DAY, FloralEvent.BOUQUET] 
  },
  { 
    id: 'pn-app-16', 
    url: '/images/Porta-Nova-App-16-scaled.jpg', 
    description: 'Porta Nova Red Naomi - Large Arrangement', 
    events: [FloralEvent.EVERYDAY, FloralEvent.VALENTINES, FloralEvent.MOTHERS_DAY] 
  },
  { 
    id: 'pn-app-15', 
    url: '/images/Porta-Nova-App-15-scaled.jpg', 
    description: 'Porta Nova Red Naomi - Design Detail', 
    events: [FloralEvent.EVERYDAY, FloralEvent.VALENTINES, FloralEvent.MOTHERS_DAY, FloralEvent.BOUQUET] 
  },
  { 
    id: 'pn-app-14', 
    url: '/images/Porta-Nova-App-14-scaled.jpg', 
    description: 'Porta Nova Red Naomi - Valentine Setup', 
    events: [FloralEvent.VALENTINES, FloralEvent.SINGLE_STEM, FloralEvent.EVERYDAY] 
  },
  { 
    id: 'pn-app-13', 
    url: '/images/Porta-Nova-App-13-scaled.jpg', 
    description: 'Porta Nova Red Naomi - Romantic Setting', 
    events: [FloralEvent.VALENTINES, FloralEvent.EVERYDAY, FloralEvent.SINGLE_STEM] 
  },
  { 
    id: 'pn-app-12', 
    url: '/images/Porta-Nova-App-12-scaled.jpg', 
    description: 'Porta Nova Red Naomi - High End Floristry', 
    events: [FloralEvent.EVERYDAY, FloralEvent.WEDDING, FloralEvent.MEGA_ARRANGEMENTS, FloralEvent.VALENTINES, FloralEvent.FASHION] 
  },
  { 
    id: 'pn-app-11', 
    url: '/images/Porta-Nova-App-11.jpg', 
    description: 'Porta Nova Red Naomi - Texture Detail', 
    events: [FloralEvent.EVERYDAY, FloralEvent.MOTHERS_DAY, FloralEvent.BOUQUET] 
  }
];

export const FLORAL_EVENTS = Object.values(FloralEvent);
export const CONTENT_LANGUAGES = Object.values(ContentLanguage);

export const OFFICIAL_LOGO_URL = '/images/Logo_Porta-Nova_pay-off_goud_pms.png';
