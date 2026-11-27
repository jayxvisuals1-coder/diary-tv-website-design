import type { TicketCategory } from '@/lib/ticketing'

const formatNaira = (amount: number) => new Intl.NumberFormat('en-NG', {
  style: 'currency',
  currency: 'NGN',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
}).format(amount)

export function EventPosterArtwork({ categories, image, imageAlt }: { categories: TicketCategory[]; image: string | null; imageAlt: string }) {
  return (
    <div className="event-poster-artwork">
      {image
        ? <img className="event-poster" src={image} alt={imageAlt} />
        : <div className="event-poster-placeholder" role="img" aria-label="No event cover image available"><span>DIARY TV</span><span>EVENT COVER</span></div>}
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
