import { db } from '../database/connection';
import { groups, userGroups, userRoleEnum, users } from '../database/schema';
import { eq, inArray } from 'drizzle-orm';

export class GroupRepository {
  async findAll() {
    return await db.select().from(groups);
  }

  async findById(id: number) {
    const result = await db.select().from(groups).where(eq(groups.id, id));
    return result[0];
  }
  async findByName(name: string) {
    const result = await db
      .select()
      .from(groups)
      .where(eq(groups.name, name)); 
    return result[0];
  }

  async create(data: { name: string; description?: string }) {
    const result = await db.insert(groups).values(data).returning();
    return result[0];
  }

  async update(id: number, data: Partial<{ name: string; description: string }>) {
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
    const userGroupRecords = await db
      .select()
      .from(userGroups)
      .where(eq(userGroups.groupId, groupId));

    const userIds = userGroupRecords.map(ug => ug.userId);
    //se os IDs for 0, então retorna uma lsita vazia
    if (userIds.length === 0){
      return [];
    }   
    //Boa pratica de colocar os campos que deseja retorno para não obter dado indevido
    //Buscamos em apenas uma consulta
    return await db.select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      active: users. active
    }).from(users).where(inArray(users.id, userIds));
    
  }
}

