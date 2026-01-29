import { GroupRepository } from "../repositories/group.repository";
import { ProductRepository } from "../repositories/product.repository";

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
      throw new Error("Grupo não encontrado");
    }
    return group;
  }

  async createGroup(data: { name: string; description?: string }) {
    const existingGroup = await this.groupRepository.findByName(data.name);

    if (existingGroup) {
      const error = new Error(
        `Já existe um grupo cadastrado com o nome: ${data.name}`,
      ) as any;
      error.statusCode = 409;
      throw error;
    }

    return await this.groupRepository.create(data);
  }

  async updateGroup(
    id: number,
    data: Partial<{ name: string; description: string }>,
  ) {
    const group = await this.groupRepository.findById(id);
    if (!group) {
      throw new Error("Grupo não econtrado");
    }

    return await this.groupRepository.update(id, data);
  }

  async deleteGroup(id: number) {
    const group = await this.groupRepository.findById(id);
    if (!group) {
      const error = new Error("Grupo não encontrado") as any;
      error.statusCode = 404;
      throw error;
    }

    const associatedProducts = await this.productRepository.findByGroup(id);

    if (associatedProducts.length > 0) {
      const error = new Error(
        `Não é possível deletar o grupo. Existem ${associatedProducts.length} produtos vinculados a ele.`,
      ) as any;
      error.statusCode = 400;
      throw error;
    }

    return await this.groupRepository.delete(id);
  }

  async getGroupUsers(groupId: number) {
    return await this.groupRepository.getGroupUsers(groupId);
  }
}
