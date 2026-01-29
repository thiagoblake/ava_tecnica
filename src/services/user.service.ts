import { GroupRepository } from "@/repositories/group.repository";
import { UserRepository } from "@/repositories/user.repository";
import bcrypt from "bcryptjs";

export class UserService {
  private userRepository: UserRepository;
  private groupRepository: GroupRepository;

  constructor() {
    this.userRepository = new UserRepository();
    this.groupRepository = new GroupRepository();
  }

  async getAllUsers() {
    return await this.userRepository.findAll();
  }

  async getUserById(id: number) {
    const user = await this.userRepository.findById(id);
    if (!user) {
      throw new Error("Usuário não encontrado");
    }
    return user;
  }

  async createUser(data: {
    name: string;
    email: string;
    password: string;
    role?: string;
  }) {
    const userExists = await this.userRepository.findByEmail(data.email);

    if (userExists) {
      const error = new Error(
        "Este endereço de e-mail já está sendo utilizado",
      ) as any;
      error.statusCode = 409;
      throw error;
    }

    const hashedPassword = await bcrypt.hash(data.password, 10);

    return await this.userRepository.create({
      ...data,
      password: hashedPassword,
    });
  }

  async updateUser(
    id: number,
    data: Partial<{
      name: string;
      email: string;
      password: string;
      role: "admin" | "user" | "viewer";
      active: boolean;
    }>,
  ) {
    const user = await this.userRepository.findById(id);

    if (!user) {
      const error = new Error("Usuário não encontrado") as any;
      error.statusCode = 404;
      throw error;
    }

    if (data.email && data.email !== user.email) {
      const emailExists = await this.userRepository.findByEmail(data.email);
      if (emailExists) {
        const error = new Error(
          "Este e-mail já está em uso por outro usuário",
        ) as any;
        error.statusCode = 409;
        throw error;
      }
    }

    if (data.password) {
      if (data.password.length < 8) {
        const error = new Error(
          "A nova senha deve ter pelo menos 8 caracteres",
        ) as any;
        error.statusCode = 400;
        throw error;
      }
      data.password = await bcrypt.hash(data.password, 10);
    }

    return await this.userRepository.update(id, data);
  }

  async deleteUser(id: number): Promise<void> {
    const user = await this.userRepository.findById(id);

    if (!user) {
      const error = new Error("Usuário não encontrado") as any;
      error.statusCode = 404;
      throw error;
    }

    await this.userRepository.delete(id);
  }

  async getUserGroups(userId: number) {
    return await this.userRepository.getUserGroups(userId);
  }

  async addUserToGroup(userId: number, groupId: number) {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      const error = new Error("Usuário não encontrado") as any;
      error.statusCode = 404;
      throw error;
    }

    const group = await this.groupRepository.findById(groupId);
    if (!group) {
      const error = new Error("Grupo não encontrado") as any;
      error.statusCode = 404;
      throw error;
    }
    const alreadyInGroup = await this.userRepository.isUserInGroup(
      userId,
      groupId,
    );
    if (alreadyInGroup) {
      const error = new Error("O usuário já pertence a este grupo") as any;
      error.statusCode = 409;
      throw error;
    }

    return await this.userRepository.addUserToGroup(userId, groupId);
  }

  async removeUserFromGroup(userId: number, groupId: number) {
    await this.userRepository.removeUserFromGroup(userId, groupId);
  }
}
