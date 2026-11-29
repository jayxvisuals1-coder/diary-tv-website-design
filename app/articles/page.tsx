import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { createPageMetadata } from '@/lib/metadata'

export const metadata = createPageMetadata({ title: 'Articles', description: 'Stories, ideas and campus culture from Diary TV in Lafia.', path: '/articles' })

export default function ArticlesPage() {
  return (
    <main id="main-content">
      <section className="listing-hero articles-hero">
        <span className="eyebrow">DIARY TV / THE JOURNAL</span>
        <h1>Stories worth<br/><em>keeping.</em></h1>
        <p>Notes on campus life, people and the moments that bring us together in Lafia.</p>
      </section>
      <section className="articles-empty">
        <span className="eyebrow">MORE STORIES SOON</span>
        <h2>We&apos;re working on the next chapter.</h2>
        <p>In the meantime, explore upcoming events and make a few moments of your own.</p>
        <Link className="text-link" href="/events">Explore events <ArrowRight size={15}/></Link>
      </section>
    </main>
  )
}
