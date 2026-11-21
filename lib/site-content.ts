import { unstable_cache } from 'next/cache'
import { inArray } from 'drizzle-orm'
import { db } from '@/lib/db'
import { siteContent } from '@/lib/db/schema'

const aboutContentKeys = [
  'about.heading',
  'about.intro',
  'about.story_note',
  'about.mission',
  'about.vision',
  'about.what_we_do.1.title',
  'about.what_we_do.1.body',
  'about.what_we_do.2.title',
  'about.what_we_do.2.body',
  'about.what_we_do.3.title',
  'about.what_we_do.3.body',
]

const fallbackAboutContent = {
  heading: 'Culture is not a spectator sport.',
  intro: "We believe the best stories happen when people meet — at a show, in a conversation, in the everyday details of a city that never stops creating. As a campus WhatsApp TV, we make it easy to discover what's happening on campus and who's making it happen.",
  storyNote: "Our story, founding details and milestones will be shared here when confirmed by the team. We're building this diary one real moment at a time.",
  mission: 'To spotlight campus culture, share student voices, connect communities and create experiences worth remembering.',
  vision: 'To be a trusted home for the stories and experiences shaping contemporary Nigerian culture.',
  whatWeDo: [
    {
      title: 'Digital media',
      body: 'Editorial stories, interviews and media coverage celebrating people, places and ideas. Specific editorial formats are coming soon.',
    },
    {
      title: 'Events & experiences',
      body: 'Discover events, live experiences and opportunities to gather with the people shaping the culture around us.',
    },
    {
      title: 'Brand partnerships',
      body: 'Thoughtful advertising and promotional opportunities for brands looking to join the conversation.',
    },
  ],
} as const

const readAboutContent = unstable_cache(
  async (): Promise<Record<string, string>> => {
    try {
      const rows = await db
        .select({ key: siteContent.key, value: siteContent.value })
        .from(siteContent)
        .where(inArray(siteContent.key, aboutContentKeys))

      return Object.fromEntries(rows.map(({ key, value }) => [key, value]))
    } catch {
      return {}
    }
  },
  ['about-page-content'],
  { revalidate: 60 },
)

function contentValue(values: Record<string, string>, key: string, fallback: string) {
  const value = values[key]
  return value?.trim() ? value : fallback
}

export async function getAboutContent() {
  const values = await readAboutContent()

  return {
    heading: contentValue(values, 'about.heading', fallbackAboutContent.heading),
    intro: contentValue(values, 'about.intro', fallbackAboutContent.intro),
    storyNote: contentValue(values, 'about.story_note', fallbackAboutContent.storyNote),
    mission: contentValue(values, 'about.mission', fallbackAboutContent.mission),
    vision: contentValue(values, 'about.vision', fallbackAboutContent.vision),
    whatWeDo: fallbackAboutContent.whatWeDo.map((item, index) => {
      const itemNumber = index + 1
      return {
        title: contentValue(values, `about.what_we_do.${itemNumber}.title`, item.title),
        body: contentValue(values, `about.what_we_do.${itemNumber}.body`, item.body),
      }
    }),
  }
}
