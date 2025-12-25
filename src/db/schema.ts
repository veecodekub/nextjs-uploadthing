import { integer, pgTable, timestamp, varchar } from "drizzle-orm/pg-core";

export const fileTable = pgTable("files", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: varchar("name", { length: 255 }).notNull(),
  url: varchar("url", { length: 1024 }).notNull(),
  fileType: varchar("file_type", { length: 100 }).notNull(),
  fileSize: integer("file_size").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type FileUpload = typeof fileTable.$inferSelect;
