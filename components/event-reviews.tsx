import { desc, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { jeanCarnivalReviews } from '@/lib/db/schema'
import { ReviewForm } from './review-form'

export async function EventReviews() {
  let reviews: Array<{ id: string; displayName: string; rating: number; reviewText: string; createdAt: Date }> = []

  try {
    reviews = await db
      .select({
        id: jeanCarnivalReviews.id,
        displayName: jeanCarnivalReviews.displayName,
        rating: jeanCarnivalReviews.rating,
        reviewText: jeanCarnivalReviews.reviewText,
        createdAt: jeanCarnivalReviews.createdAt,
      })
      .from(jeanCarnivalReviews)
      .where(eq(jeanCarnivalReviews.status, 'approved'))
      .orderBy(desc(jeanCarnivalReviews.createdAt))
      .limit(20)
  } catch {
    reviews = []
  }

  return (
    <section className="review-section" aria-labelledby="reviews-heading">
      <div className="review-intro">
        <span className="eyebrow">AFTER THE NIGHT</span>
        <h2 id="reviews-heading">Share your<br />Jean Carnival story.</h2>
        <p>Been part of the experience? Leave a note for the community. Reviews appear after moderation.</p>
      </div>
      <div className="review-content">
        <div className="review-list" aria-live="polite">
          <span className="eyebrow">COMMUNITY NOTES</span>
          {reviews.length === 0 ? (
            <p className="review-empty">No published reviews yet. Be the first to share your experience.</p>
          ) : reviews.map((review) => (
            <article className="review-card" key={review.id}>
              <div className="review-card-top">
                <strong>{review.displayName}</strong>
                <span aria-label={`${review.rating} out of 5 stars`}>{'★'.repeat(review.rating)}<span className="review-stars-muted">{'★'.repeat(5 - review.rating)}</span></span>
              </div>
              <p>{review.reviewText}</p>
              <time dateTime={review.createdAt.toISOString()}>{review.createdAt.toLocaleDateString('en-NG', { year: 'numeric', month: 'long', day: 'numeric' })}</time>
            </article>
          ))}
        </div>
        <div className="review-form-card">
          <span className="eyebrow">YOUR TAKE</span>
          <h3>How was it?</h3>
          <ReviewForm />
        </div>
      </div>
    </section>
  )
}
