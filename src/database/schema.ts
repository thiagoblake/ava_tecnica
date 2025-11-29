import { pgTable, serial, varchar, text, uniqueIndex, index, timestamp, integer, boolean, pgEnum } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

export const userRoleEnum = pgEnum('user_role', ['admin', 'user', 'viewer']);

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  password: text('password').notNull(),
  role: userRoleEnum('role').default('user').notNull(),
  active: boolean('active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const groups = pgTable('groups', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const userGroups = pgTable('user_groups', {
  id: serial('id').primaryKey(),
  //Adicionei notnull nesses dois e onDelete 
  userId: integer('user_id').notNull().references(() => users.id, {onDelete: 'cascade'}),
  groupId: integer('group_id').notNull().references(() => groups.id, {onDelete: 'cascade'}),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  // userID não poderá repetir o groupID (Usuário 1 no grupo X duas vezes)
}, (table) => ({
  uniqueUserGroup: uniqueIndex('user_group_unique').on(table.userId, table.groupId),
  userIdIdx: index('user_id_idx').on(table.userId),
  groupIdIdx: index('group_id_idx').on(table.groupId),
}));

export const products = pgTable('products', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  price: integer('price').notNull(),
  stock: integer('stock').default(0).notNull(),
  groupId: integer('group_id').references(() => groups.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  userGroups: many(userGroups),
}));

export const groupsRelations = relations(groups, ({ many }) => ({
  userGroups: many(userGroups),
  products: many(products),
}));

export const userGroupsRelations = relations(userGroups, ({ one }) => ({
  user: one(users, {
    fields: [userGroups.userId],
    references: [users.id],
  }),
  group: one(groups, {
    fields: [userGroups.groupId],
    references: [groups.id],
  }),
}));

export const productsRelations = relations(products, ({ one }) => ({
  group: one(groups, {
    fields: [products.groupId],
    references: [groups.id],
  }),
}));

