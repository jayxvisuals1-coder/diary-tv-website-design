import type { TicketCategory } from '@/lib/ticketing'

const formatNaira = (amount: number) => new Intl.NumberFormat('en-NG', {
  style: 'currency',
  currency: 'NGN',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
}).format(amount)

export function EventPosterArtwork({ categories }: { categories: TicketCategory[] }) {
  return (
    <div className="event-poster-artwork">
      <img
        className="event-poster"
        src="/jean-carnival-hero.jpg"
        alt="Jean Carnival event artwork featuring a model in denim with the event title."
      />
      <div className="event-poster-ticket-overlay" role="group" aria-label="Available ticket options">
        <span className="event-poster-ticket-heading">Ticket options</span>
        <div className="event-poster-ticket-list">
          {categories.map((category) => (
            <div key={category.id}>
              <span>{category.name}</span>
              <strong>{formatNaira(category.priceKobo / 100)}</strong>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
