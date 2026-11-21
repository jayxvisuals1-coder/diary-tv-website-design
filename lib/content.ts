export const whatsappCommunityUrl = process.env.NEXT_PUBLIC_DIARY_TV_WHATSAPP_CHANNEL_URL ?? ''

export type EventItem = {
  slug: string
  title: string
  category: string
  dateLabel: string
  dateISO: string
  venue: string
  description: string
  image: string
  imageAlt: string
  status: 'upcoming' | 'past'
  details: string
}

// Temporary editorial sample content; replace with Diary TV-approved publications and event data.
export const featuredStories = [
  { category: 'CULTURE / PLACEHOLDER', title: 'A night out, a new point of view', image: 'https://images.unsplash.com/photo-1506157786151-b8491531f063?auto=format&fit=crop&w=1400&q=85', alt: 'Crowd enjoying a live music performance' },
  { category: 'PEOPLE / PLACEHOLDER', title: 'The makers shaping what comes next', image: 'https://images.unsplash.com/photo-1524369146074-7fcf2c7f9c9f?auto=format&fit=crop&w=900&q=85', alt: 'Creative event audience in a warmly lit venue' },
]

export const events: EventItem[] = [
  { slug: 'jean-carnival', title: 'JEAN CARNIVAL', category: 'Nightlife & open decks', dateLabel: 'Thursday, 4 February 2027', dateISO: '2027-02-04', venue: 'Golf Club, opposite Mararaba Roundabout, Lafia', description: 'Jean Carnival brings campus life, nightlife and open decks together for a full day of music, games, dance and gifts.', image: 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=1200&q=85', imageAlt: 'Festival crowd facing a live stage', status: 'upcoming', details: 'Join us at Golf Club, opposite Mararaba Roundabout in Lafia. Jean Runway, an exclusive experience area, 360 photo booth, virtual reality games, music, dance and gifts. Red carpet starts at 6 PM; the main event begins at 8 PM. Early Bird tickets are ₦3,000, gate tickets are ₦5,000, and table reservations are ₦50,000 for four people.' },
]

export type AdPackage = { name: string; price: string; detail: string; availability: 'available' | 'suspended'; featured?: boolean }
export type AdGroup = { title: string; description: string; packages: AdPackage[] }

// Temporary sample pricing. Replace with data from the separate admin API before launch.
export const advertisingPackages: AdGroup[] = [
  { title: 'Business advertising', description: 'Put your business in front of an engaged audience across our social platforms.', packages: [
    { name: '24 hours', price: '₦3,000', detail: 'A single-day feature across Diary TV social channels.', availability: 'available' },
    { name: '1 week', price: '₦9,000', detail: 'Three posts published at intervals throughout the week.', availability: 'available' },
    { name: '2 weeks', price: '₦18,000', detail: 'A two-week campaign across Diary TV social channels.', availability: 'available' },
    { name: '1 month', price: '₦35,000', detail: 'Consistent visibility for a full month.', availability: 'available' },
    { name: 'Premium', price: '₦100,000', detail: 'Premium coverage across all social media platforms for one month.', availability: 'available', featured: true },
    { name: 'WhatsApp TV owner advert', price: 'Currently suspended', detail: 'This advertising option is temporarily unavailable.', availability: 'suspended' },
  ] },
  { title: 'Monetary platform advertising', description: 'For betting sites, working tools, cryptocurrency, affiliate marketing, AZA and similar platforms.', packages: [
    { name: 'One-time post', price: '₦10,000', detail: 'One sponsored post across Diary TV social channels.', availability: 'available' },
    { name: '1 week', price: '₦25,000', detail: 'Three posts published at intervals throughout the week.', availability: 'available' },
    { name: '1 month', price: '₦80,000', detail: 'A month-long platform campaign.', availability: 'available' },
    { name: 'Premium', price: '₦150,000', detail: 'Premium visibility across our platforms for one month.', availability: 'available', featured: true },
  ] },
]
