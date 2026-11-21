export function EventPosterArtwork() {
  return (
    <div className="event-poster-artwork">
      <img
        className="event-poster"
        src="/jean-carnival-poster.jpg"
        alt="Jean Carnival poster showing event attractions, show times, date, and venue."
      />
      <div className="event-poster-ticket-overlay" role="group" aria-label="Available ticket options">
        <span className="event-poster-ticket-heading">Ticket options</span>
        <div className="event-poster-ticket-list">
          <div>
            <span>Early Bird</span>
            <strong>₦3K</strong>
          </div>
          <div>
            <span>Table Reservation</span>
            <strong>₦50K</strong>
          </div>
        </div>
      </div>
    </div>
  )
}
