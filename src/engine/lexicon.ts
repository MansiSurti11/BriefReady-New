import type { DecisionKey } from '../types/point';

export type DeliverableKind = 'web' | 'app' | 'design' | 'media' | 'doc' | 'other';

/** term (lowercase) -> kind */
export const DELIVERABLES: Record<string, DeliverableKind> = {
  'e-commerce website': 'web',
  'ecommerce website': 'web',
  'e-commerce site': 'web',
  'online store': 'web',
  'online shop': 'web',
  'landing page': 'web',
  'web app': 'web',
  'web application': 'web',
  'website': 'web',
  'web site': 'web',
  'portfolio website': 'web',
  'blog': 'web',
  'mobile app': 'app',
  'android app': 'app',
  'ios app': 'app',
  'app': 'app',
  'dashboard': 'app',
  'chatbot': 'app',
  'api': 'app',
  'logo': 'design',
  'brand identity': 'design',
  'ui design': 'design',
  'figma design': 'design',
  'brochure': 'design',
  'poster': 'design',
  'flyer': 'design',
  'banner': 'design',
  'business card': 'design',
  'thumbnail': 'design',
  'social media post': 'design',
  'promo video': 'media',
  'explainer video': 'media',
  'reel': 'media',
  'reels': 'media',
  'video': 'media',
  'animation': 'media',
  'report': 'doc',
  'presentation': 'doc',
  'pitch deck': 'doc',
  'newsletter': 'doc',
};

export const FEATURES: string[] = [
  'login', 'log in', 'sign in', 'sign up', 'signup', 'registration',
  'payment', 'payments', 'online payment', 'checkout', 'shopping cart',
  'booking', 'appointment booking', 'contact form', 'search bar',
  'search function', 'admin panel', 'admin dashboard', 'user accounts',
  'live chat', 'chat feature', 'push notifications', 'email notifications',
  'product reviews', 'customer reviews', 'multi-language', 'multilingual',
  'analytics', 'file upload', 'order tracking', 'wishlist', 'newsletter signup',
  'blog section', 'photo gallery', 'image gallery',
];

export const CONSTRAINTS: string[] = [
  'must work on mobile',
  'works on mobile',
  'mobile friendly',
  'mobile-friendly',
  'mobile responsive',
  'responsive design',
  'responsive',
  'seo friendly',
  'seo-friendly',
  'dark mode',
  'offline support',
  'works offline',
  'wcag compliant',
  'wcag',
  'accessible',
  'accessibility',
  'fast loading',
  'gdpr compliant',
];

export const PLATFORMS: string[] = [
  'both ios and android',
  'ios and android',
  'android and ios',
  'cross-platform',
  'cross platform',
  'react native',
  'flutter',
  'ios only',
  'android only',
  'ios',
  'android',
];

export const APP_STORE_TERMS: string[] = [
  'google play store',
  'apple app store',
  'app store',
  'play store',
  'firebase backend',
  'rest api',
  'graphql api',
  'firebase',
  'supabase',
  'own backend',
  'your backend',
  'existing api',
];

export const DESIGN_FORMATS: string[] = [
  'vector files',
  'vector file',
  'source files',
  'source file',
  'print-ready pdf',
  'print ready pdf',
  'print-ready',
  'cmyk and rgb',
  'cmyk',
  'rgb',
  'svg',
  'png',
  'pdf',
  'eps',
  'figma',
  'illustrator',
  'photoshop',
  'psd',
  'ai file',
];

export type VagueKind = 'style' | 'time' | 'price' | 'quality';

export interface VagueTerm {
  term: string;
  kind: VagueKind;
  why: string;
}

const STYLE_WHY = 'Subjective: two people picture different designs. No reference given.';
const TIME_WHY = 'No date or duration, so it cannot be scheduled.';
const PRICE_WHY = 'No amount given; "cheap" means different things to different people.';
const QUALITY_WHY = 'Not measurable, so it cannot be used to accept or reject the work.';

function many(terms: string[], kind: VagueKind, why: string): VagueTerm[] {
  return terms.map((term) => ({ term, kind, why }));
}

export const VAGUE: VagueTerm[] = [
  ...many(
    ['modern', 'simple', 'clean', 'minimal', 'minimalist', 'sleek', 'professional',
     'attractive', 'beautiful', 'nice', 'stylish', 'elegant', 'catchy', 'creative',
     'fresh', 'user-friendly', 'easy to use', 'intuitive', 'premium', 'cool'],
    'style', STYLE_WHY),
  ...many(
    ['quickly', 'quick', 'fast', 'asap', 'as soon as possible', 'urgent', 'urgently',
     'soon', 'shortly', 'at the earliest', 'immediately'],
    'time', TIME_WHY),
  ...many(
    ['cheap', 'affordable', 'low budget', 'low cost', 'budget-friendly', 'reasonable price'],
    'price', PRICE_WHY),
  ...many(
    ['high quality', 'high-quality', 'perfect', 'best', 'top-notch', 'world-class',
     'awesome', 'amazing'],
    'quality', QUALITY_WHY),
];

export const VAGUE_KIND_INFO: Record<VagueKind, { key: DecisionKey; title: string }> = {
  style: { key: 'style', title: 'Visual style' },
  time: { key: 'deadline', title: 'Timing' },
  price: { key: 'budget', title: 'Budget' },
  quality: { key: 'doneCriteria', title: 'Quality expectation' },
};
