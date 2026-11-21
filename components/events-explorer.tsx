'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { ArrowRight, Search } from 'lucide-react'
import type { EventItem } from '@/lib/content'
import { EventCard } from '@/components/site'

export function EventsExplorer({ events }: { events: EventItem[] }) {
 const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming')
 const [category, setCategory] = useState('All categories')
 const [query, setQuery] = useState('')
 const categories = ['All categories', ...Array.from(new Set(events.map((event) => event.category)))]
 const filtered = useMemo(() => events.filter((event) => event.status === tab && (category === 'All categories' || event.category === category) && `${event.title} ${event.description} ${event.venue}`.toLowerCase().includes(query.toLowerCase())), [events, tab, category, query])
 return <section className="event-explorer section"><div className="event-controls"><div className="event-tabs" role="tablist" aria-label="Event time period"><button role="tab" aria-selected={tab === 'upcoming'} className={tab === 'upcoming' ? 'active' : ''} onClick={() => setTab('upcoming')}>Upcoming</button><button role="tab" aria-selected={tab === 'past'} className={tab === 'past' ? 'active' : ''} onClick={() => setTab('past')}>Past events</button></div><div className="filter-controls"><label className="search-input"><Search size={17}/><span className="sr-only">Search events</span><input placeholder="Search events" value={query} onChange={(event) => setQuery(event.target.value)}/></label><label className="select-label"><span className="sr-only">Filter by category</span><select value={category} onChange={(event) => setCategory(event.target.value)}>{categories.map((value) => <option key={value}>{value}</option>)}</select></label></div></div>{filtered.length ? <div className="event-grid">{filtered.map((event) => <EventCard event={event} key={event.slug}/>)}</div> : <div className="events-empty"><span className="eyebrow">NOTHING HERE JUST YET</span><h2>No events match that search.</h2><p>Try another search or choose a different category.</p><button className="text-link" onClick={() => { setQuery(''); setCategory('All categories') }}>Clear filters <ArrowRight size={15}/></button></div>}<div className="events-footnote">Event listings are sample content pending confirmation by the DIARY TV team.</div></section>
}
