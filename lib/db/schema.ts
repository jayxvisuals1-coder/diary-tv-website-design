import {
  bigint,
  boolean,
  char,
  integer,
  pgTable,
  smallint,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core'

export const jeanCarnivalReviews = pgTable('jean_carnival_reviews', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: text('userId').notNull().default('guest'),
  displayName: varchar('display_name', { length: 100 }).notNull(),
  rating: smallint('rating').notNull(),
  reviewText: text('review_text').notNull(),
  status: varchar('status', { length: 20 }).notNull().default('pending'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  moderatedAt: timestamp('moderated_at', { withTimezone: true }),
})

export const jeanCarnivalTicketOrders = pgTable('jean_carnival_ticket_orders', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: text('userId').notNull().default('guest'),
  reference: varchar('reference', { length: 120 }).notNull().unique(),
  fullName: varchar('full_name', { length: 120 }).notNull(),
  email: varchar('email', { length: 254 }).notNull(),
  phone: varchar('phone', { length: 32 }),
  ticketType: varchar('ticket_type', { length: 32 }).notNull(),
  quantity: smallint('quantity').notNull(),
  amountKobo: integer('amount_kobo').notNull(),
  currency: char('currency', { length: 3 }).notNull().default('NGN'),
  status: varchar('status', { length: 24 }).notNull().default('pending'),
  ticketCategoryId: uuid('ticket_category_id'),
  reservationExpiresAt: timestamp('reservation_expires_at', { withTimezone: true }),
  paystackTransactionId: bigint('paystack_transaction_id', { mode: 'number' }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  paidAt: timestamp('paid_at', { withTimezone: true }),
  authorizationUrl: text('authorization_url'),
})

export const events = pgTable('events', {
  id: uuid('id').defaultRandom().primaryKey(),
  title: text('title').notNull(),
  subtitle: text('subtitle').notNull().default(''),
  slug: text('slug').notNull(),
  description: text('description').notNull().default(''),
  category: text('category').notNull().default(''),
  venue: text('venue'),
  doorsAt: timestamp('doors_at', { withTimezone: true }),
  startsAt: timestamp('starts_at', { withTimezone: true }),
  endsAt: timestamp('ends_at', { withTimezone: true }),
  featured: boolean('featured').notNull().default(false),
  coverMediaId: uuid('cover_media_id'),
  status: text('status').notNull().default('draft'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
})

export const media = pgTable('media', {
  id: uuid('id').defaultRandom().primaryKey(),
  url: text('url').notNull(),
  alt: text('alt').notNull().default(''),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  uploadedBy: text('uploaded_by'),
})

export const ticketCategories = pgTable('ticket_categories', {
  id: uuid('id').primaryKey(),
  eventId: uuid('event_id').notNull(),
  name: text('name').notNull(),
  description: text('description').notNull().default(''),
  priceKobo: integer('price_kobo').notNull(),
  quantityAvailable: integer('quantity_available').notNull(),
  quantitySold: integer('quantity_sold').notNull().default(0),
  salesStart: timestamp('sales_start', { withTimezone: true }),
  salesEnd: timestamp('sales_end', { withTimezone: true }),
  available: boolean('available').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

export const tickets = pgTable('tickets', {
  id: uuid('id').defaultRandom().primaryKey(),
  ticketCategoryId: uuid('ticket_category_id').notNull(),
  orderId: uuid('order_id').notNull(),
  ticketCode: text('ticket_code').notNull().unique(),
  status: text('status').notNull().default('valid'),
  holderName: text('holder_name'),
  holderEmail: text('holder_email'),
  issuedAt: timestamp('issued_at', { withTimezone: true }).notNull().defaultNow(),
  checkedInAt: timestamp('checked_in_at', { withTimezone: true }),
  checkedInBy: text('checked_in_by'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const ticketPaymentLookupRateLimits = pgTable('ticket_payment_lookup_rate_limits', {
  keyHash: char('key_hash', { length: 64 }).primaryKey(),
  windowStartedAt: timestamp('window_started_at', { withTimezone: true }).notNull(),
  attemptCount: integer('attempt_count').notNull().default(0),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

export const siteContent = pgTable('site_content', {
  key: text('key').primaryKey(),
  value: text('value').notNull().default(''),
  label: text('label').notNull(),
  page: text('page').notNull(),
})

export const siteImages = pgTable('site_images', {
  key: text('key').primaryKey(),
  label: text('label').notNull(),
  page: text('page').notNull(),
  mediaId: uuid('media_id'),
  alt: text('alt').notNull().default(''),
  caption: text('caption').notNull().default(''),
  sortOrder: integer('sort_order').notNull().default(0),
})
