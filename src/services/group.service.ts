import { GroupRepository } from '../repositories/group.repository';
import { ProductRepository } from '../repositories/product.repository';

export class GroupService {
  private groupRepository: GroupRepository;
  private productRepository: ProductRepository;

  constructor() {
    this.groupRepository = new GroupRepository();
    this.productRepository = new ProductRepository();
  }

  async getAllGroups() {
    return await this.groupRepository.findAll();
  }

  async getGroupById(id: number) {
    const group = await this.groupRepository.findById(id);
    if (!group) {
      throw new Error('Group not found');
    }
    return group;
  }

  async createGroup(data: { name: string; description?: string }) {
    const existingGroup = await this.groupRepository.findByName(data.name);
    
    if (existingGroup) {
      throw new Error('Group name already exists');
    }
  } 

  async updateGroup(id: number, data: Partial<{ name: string; description: string }>) {
    const group = await this.groupRepository.findById(id);
    if (!group) {
      throw new Error('Group not found');
    }
if (data.name && data.name !== group.name) {
       const nameExists = await this.groupRepository.findByName(data.name);
       if (nameExists) {
         throw new Error('Group name already exists');
       }
    }

    return await this.groupRepository.update(id, data);
  }

  async deleteGroup(id: number) {
    const group = await this.groupRepository.findById(id);
    if (!group) {
        throw new Error('Group not found');
    }

    const products = await this.productRepository.findByGroup(id);
    if (products.length > 0) {
        throw new Error('Cannot delete group with associated products');
    }

    const users = await this.groupRepository.getGroupUsers(id);
    if (users.length > 0) {
        throw new Error('Cannot delete group with associated users');
    }
    await this.groupRepository.delete(id);
  }

  async getGroupUsers(groupId: number) {
    return await this.groupRepository.getGroupUsers(groupId);
  }
}

