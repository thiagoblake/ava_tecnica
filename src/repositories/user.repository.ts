import { db } from "../database/connection";
import { users, userGroups, groups } from "../database/schema";
import { eq, and } from "drizzle-orm";

export class UserRepository {
  async findAll() {
    return await db.select().from(users);
  }

  async findById(id: number) {
    const result = await db.select().from(users).where(eq(users.id, id));
    return result[0];
  }

  async findByEmail(email: string) {
    const result = await db.select().from(users).where(eq(users.email, email));
    return result[0];
  }

  async create(data: {
    name: string;
    email: string;
    password: string;
    role?: string;
  }) {
    const result = await db
      .insert(users)
      .values({
        name: data.name,
        email: data.email,
        password: data.password,
        role: data.role as any,
      })
      .returning();
    return result[0];
  }

  async update(id: number, data: Partial<typeof users.$inferInsert>) {
    const result = await db
      .update(users)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(users.id, id))
      .returning({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        active: users.active,
        updatedAt: users.updatedAt,
      });

    return result[0];
  }

  async delete(id: number) {
    await db.delete(users).where(eq(users.id, id));
  }

  async getUserGroups(userId: number) {
    return await db
      .select()
      .from(userGroups)
      .where(eq(userGroups.userId, userId));
  }

  async addUserToGroup(userId: number, groupId: number) {
    const result = await db
      .insert(userGroups)
      .values({ userId, groupId })
      .returning();
    return result[0];
  }

  async isUserInGroup(userId: number, groupId: number): Promise<boolean> {
    const relation = await db
      .select()
      .from(userGroups)
      .where(
        and(eq(userGroups.userId, userId), eq(userGroups.groupId, groupId)),
      )
      .limit(1);

    return relation.length > 0;
  }

  async removeUserFromGroup(userId: number, groupId: number) {
    const existing = await db
      .select()
      .from(userGroups)
      .where(
        and(eq(userGroups.userId, userId), eq(userGroups.groupId, groupId)),
      )
      .limit(1);

    if (existing.length === 0) {
      throw new Error("Usuário não é membro deste grupo");
    }

    await db
      .delete(userGroups)
      .where(
        and(eq(userGroups.userId, userId), eq(userGroups.groupId, groupId)),
      );
  }
}
