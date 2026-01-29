import { db } from "../database/connection";
import { groups, userGroups, users } from "../database/schema";
import { eq } from "drizzle-orm";

export class GroupRepository {
  async findAll() {
    return await db.select().from(groups);
  }

  async findById(id: number) {
    const result = await db.select().from(groups).where(eq(groups.id, id));
    return result[0];
  }

    async findByName(name: string) {
    const result = await db.select().from(groups).where(eq(groups.name, name));
    return result[0];
  }

  async create(data: { name: string; description?: string }) {
    const result = await db.insert(groups).values(data).returning();
    return result[0];
  }

  async update(
    id: number,
    data: Partial<{ name: string; description: string }>,
  ) {
    const result = await db
      .update(groups)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(groups.id, id))
      .returning();
    return result[0];
  }

  async delete(id: number) {
    await db.delete(groups).where(eq(groups.id, id));
  }

  async getGroupUsers(groupId: number) {
    const groupUsers = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
      })
      .from(users)
      .innerJoin(userGroups, eq(users.id, userGroups.userId))
      .where(eq(userGroups.groupId, groupId));

    return groupUsers;
  }
}
