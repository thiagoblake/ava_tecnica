import { UserRepository } from '../repositories/user.repository';
import bcrypt from 'bcryptjs';
import { GroupRepository } from '../repositories/group.repository';

export class UserService {
  private userRepository: UserRepository;
  private groupRepository: GroupRepository; 

  constructor() { //injetar dependencia group
    this.userRepository = new UserRepository();
    this.groupRepository = new GroupRepository();
  }

  async getAllUsers() {
    return await this.userRepository.findAll();
  }

  async getUserById(id: number) {
    const user = await this.userRepository.findById(id);
    if (!user) {
      throw new Error('User not found');
    }
    return user;
  }

  async createUser(data: {
    name: string;
    email: string;
    password: string;
    role?: string;
  }) {
    // Validação se possui duplo email
    const userExists = await this.userRepository.findByEmail(data.email);
    if (userExists) {
      throw new Error('Email already exists');
    }

    const hashedPassword = await bcrypt.hash(data.password, 10);
    
    return await this.userRepository.create({
      ...data,
      password: hashedPassword,
    });
  }

  async updateUser(id: number, data: Partial<{
    name: string;
    email: string;
    password: string;
    role: string;
    active: boolean;
  }>) {
    const user = await this.userRepository.findById(id);
    if (!user) {
      throw new Error('User not found');
    }
    //Adição de validade se há email duplicado também no updadte
    if (data.email && data.email !== user.email) {
      const emailExists = await this.userRepository.findByEmail(data.email);
      if (emailExists) {
        throw new Error('Email already exists'); //mensagem de erro pode ser padronizada
      }
    }

    if (data.password) {
      data.password = await bcrypt.hash(data.password, 10);
    }

    return await this.userRepository.update(id, data);
  }

  async deleteUser(id: number) {
    //Verifica se usuário existe antes de deletar
    const user = await this.userRepository.findById(id);
    if (!user) {
      throw new Error('User not found');
    }
    await this.userRepository.delete(id);
  }

  async getUserGroups(userId: number) {
   return await this.userRepository.getUserGroups(userId);
  }

  async addUserToGroup(userId: number, groupId: number) {
  const user = await this.userRepository.findById(userId); 
  if (!user) { throw new Error('User not found'); 

   } 
   const group = await this.groupRepository.findById(groupId); 
   if (!group) { 
    throw new Error('Group not found');  
  }
}

  async removeUserFromGroup(userId: number, groupId: number) {
    await this.userRepository.removeUserFromGroup(userId, groupId);
}
}