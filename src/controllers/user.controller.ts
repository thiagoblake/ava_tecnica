import { Request, Response } from "express";
import { UserService } from "../services/user.service";

export class UserController {
  private userService: UserService;

  constructor() {
    this.userService = new UserService();
  }

  async getAllUsers(req: Request, res: Response) {
    try {
      const users = await this.userService.getAllUsers();
      res.json(users);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

async getUserById(req: Request, res: Response) {
    try {
      const id = parseInt(req.params.id);
      
      if (isNaN(id)) {
        return res.status(400).json({ error: "O ID fornecido deve ser um número válido." });
      }

      const user = await this.userService.getUserById(id);

      if (!user) {
        return res.status(404).json({ error: "Usuário não encontrado." });
      }

      const { password, ...safeUser } = user; 
      return res.json(safeUser);

    } catch (error: any) {
      console.error(error);
      return res.status(500).json({ error: "Erro interno no servidor ao buscar usuário." });
    }
  }

async createUser(req: Request, res: Response) {
    try {
      const { name, email, password } = req.body;

      if (!name || !email || !password) {
        return res.status(400).json({ error: "Campos obrigatórios: name, email, password." });
      }

      const newUser = await this.userService.createUser({ name, email, password });
      
      return res.status(201).json({
        id: newUser.id,
        name: newUser.name,
        email: newUser.email
      });

    } catch (error: any) {
      if (error.code === 'P2002') {
        return res.status(409).json({ error: "Este email já está cadastrado." });
      }
      return res.status(500).json({ error: "Erro ao criar usuário." });
    }
  }

  async updateUser(req: Request, res: Response) {
    try {
      const id = parseInt(req.params.id);
      const user = await this.userService.updateUser(id, req.body);
      res.json(user);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async deleteUser(req: Request, res: Response) {
    try {
      const id = parseInt(req.params.id);

      if (isNaN(id)) {
        return res.status(400).json({ error: "ID inválido" });
      }

      const user = await this.userService.getUserById(id);

      if (!user) {
        return res.status(404).json({ error: "Usuário não encontrado" });
      }

      await this.userService.deleteUser(id);

      return res.status(200).json({
        message: `Usuário '${user.name}' foi deletado com sucesso.`,
      });
    } catch (error: any) {
      const status = error.statusCode || 500;
      return res.status(status).json({ error: error.message });
    }
  }

  async getUserGroups(req: Request, res: Response) {
    try {
      const id = parseInt(req.params.id);
      const groups = await this.userService.getUserGroups(id);
      res.json(groups);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async addUserToGroup(req: Request, res: Response) {
    try {
      const userId = parseInt(req.params.id);
      const { groupId } = req.body;
      const result = await this.userService.addUserToGroup(userId, groupId);
      res.status(201).json(result);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async removeUserFromGroup(req: Request, res: Response) {
    try {
      const userId = parseInt(req.params.userId);
      const groupId = parseInt(req.params.groupId);

      if (isNaN(userId) || isNaN(groupId)) {
        return res
          .status(400)
          .json({ error: "ID de usuário ou grupo inválido" });
      }

      const user = await this.userService.getUserById(userId);

      await this.userService.removeUserFromGroup(userId, groupId);

      return res.status(200).json({
        message: `Usuário '${user?.name || userId}' foi removido do grupo ${groupId} com sucesso.`,
      });
    } catch (error: any) {
      const status = error.statusCode || 500;
      return res.status(status).json({ error: error.message });
    }
  }
}
