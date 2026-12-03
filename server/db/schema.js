import {
  pgTable, pgEnum, serial, integer, smallint, text, varchar, boolean, real,
  timestamp, primaryKey, uniqueIndex, index, check
} from 'drizzle-orm/pg-core'
import { sql } from 'drizzle-orm'

const timestamps = {
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull()
    .$onUpdate(() => new Date())
}

// Where a field's value came from, so we know how much to trust it
export const dataSource = pgEnum('data_source', ['usda', 'off', 'web', 'user'])
export const productStatus = pgEnum('product_status', ['spotted', 'still_around', 'gone'])
export const vsOriginal = pgEnum('vs_original', ['worse', 'same', 'better', 'no_original'])

export const users = pgTable('users', {
  id:           serial('id').primaryKey(),
  username:     varchar('username', { length: 40 }).notNull().unique(),
  email:        varchar('email', { length: 255 }).notNull().unique(),
  passwordHash: text('password_hash'),
  avatarUrl:    text('avatar_url'),
  isAdmin:      boolean('is_admin').default(false).notNull(),
  ...timestamps
})

export const products = pgTable('products', {
  id:    serial('id').primaryKey(),
  // Normalized GTIN-13 (or GTIN-14) from lib/barcode.js; the one identity key
  gtin:  varchar('gtin', { length: 14 }).notNull().unique(),

  name:        text('name').notNull(),
  brand:       text('brand'),
  infoSource:  dataSource('info_source').notNull(),

  imageUrl:    text('image_url'),
  imageSource: dataSource('image_source'),

  // Availability
  limitedTime: boolean('limited_time').default(false).notNull(),
  exclusiveTo: text('exclusive_to'),            // e.g. 'Walmart'; null = sold everywhere
  status:      productStatus('status').default('spotted').notNull(),

  // Health info, collapsed in the UI. Per serving, as printed on the label.
  servingSize:      text('serving_size'),          // e.g. '1 oz (28g)'
  calories:         real('calories'),
  fatG:             real('fat_g'),
  sugarG:           real('sugar_g'),
  proteinG:         real('protein_g'),
  sodiumMg:         real('sodium_mg'),
  nutritionSource:  dataSource('nutrition_source'),
  ingredients:      text('ingredients'),
  allergens:        text('allergens').array(),
  ingredientsSource: dataSource('ingredients_source'),

  createdBy: integer('created_by').references(() => users.id, { onDelete: 'set null' }),
  ...timestamps
})

// Each time a product is seen in a store. First seen and last seen come from these rows.
export const sightings = pgTable('sightings', {
  id:        serial('id').primaryKey(),
  productId: integer('product_id').notNull().references(() => products.id, { onDelete: 'cascade' }),
  userId:    integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  store:     text('store'),
  seenAt:    timestamp('seen_at', { withTimezone: true }).defaultNow().notNull()
}, t => [index('sightings_product_seen_idx').on(t.productId, t.seenAt)])

// One row per user per product. Want-to-try = expectation set, stars still null.
// Tried = stars set.
export const ratings = pgTable('ratings', {
  id:          serial('id').primaryKey(),
  userId:      integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  productId:   integer('product_id').notNull().references(() => products.id, { onDelete: 'cascade' }),
  expectation: smallint('expectation'),         // 1-5, set before tasting (hype)
  stars:       smallint('stars'),               // 1-10 taste, each with a fixed label (client/src/lib/ratings.js)
  vsOriginal:  vsOriginal('vs_original'),
  buyAgain:    boolean('buy_again'),
  notes:       text('notes'),
  triedAt:     timestamp('tried_at', { withTimezone: true }),
  ...timestamps
}, t => [
  uniqueIndex('ratings_user_product_idx').on(t.userId, t.productId),
  check('ratings_expectation_range', sql`${t.expectation} between 1 and 5`),
  check('ratings_stars_range', sql`${t.stars} between 1 and 10`)
])

// --- Social features: tables kept so they can be switched back on later; hidden in v1 ---

export const follows = pgTable('follows', {
  followerId: integer('follower_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  followeeId: integer('followee_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  createdAt:  timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
}, t => [primaryKey({ columns: [t.followerId, t.followeeId] })])

export const ratingLikes = pgTable('rating_likes', {
  ratingId: integer('rating_id').notNull().references(() => ratings.id, { onDelete: 'cascade' }),
  userId:   integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' })
}, t => [primaryKey({ columns: [t.ratingId, t.userId] })])
