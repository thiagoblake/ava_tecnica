import { GroupRepository } from "../repositories/group.repository";
import { ProductRepository } from "../repositories/product.repository";

export class ProductService {
  private productRepository: ProductRepository;
  private groupRepository: GroupRepository;

  constructor() {
    this.productRepository = new ProductRepository();
    this.groupRepository = new GroupRepository();
  }

  async getAllProducts() {
    return await this.productRepository.findAll();
  }

  async getProductById(id: number) {
    const product = await this.productRepository.findById(id);
    if (!product) {
      throw new Error("Produto não encontrado");
    }
    return product;
  }

  async createProduct(data: {
    name: string;
    description?: string;
    price: number;
    stock: number;
    groupId?: number;
  }) {
    if (data.price < 0 || data.stock < 0) {
      const error = new Error(
        "O preço e o estoque não podem ser valores negativos",
      ) as any;
      error.statusCode = 400;
      throw error;
    }

    if (data.groupId) {
      const groupExists = await this.groupRepository.findById(data.groupId);

      if (!groupExists) {
        const error = new Error(
          `O grupo com ID ${data.groupId} não existe`,
        ) as any;
        error.statusCode = 404;
        throw error;
      }
    }

    return await this.productRepository.create(data);
  }

  async updateProduct(
    id: number,
    data: Partial<{
      name: string;
      description: string;
      price: number;
      stock: number;
      groupId: number;
    }>,
  ) {
    const product = await this.productRepository.findById(id);

    if (!product) {
      const error = new Error("Produto não encontrado") as any;
      error.statusCode = 404;
      throw error;
    }

    if (data.stock !== undefined && data.stock < 0) {
      const error = new Error(
        "O estoque não pode ser reduzido para um valor negativo",
      ) as any;
      error.statusCode = 400;
      throw error;
    }

    if (data.price !== undefined && data.price < 0) {
      const error = new Error("O preço não pode ser um valor negativo") as any;
      error.statusCode = 400;
      throw error;
    }

    if (data.groupId) {
      const groupExists = await this.groupRepository.findById(data.groupId);
      if (!groupExists) {
        const error = new Error("O novo grupo informado não existe") as any;
        error.statusCode = 404;
        throw error;
      }
    }

    return await this.productRepository.update(id, data);
  }

  async deleteProduct(id: number) {
    await this.productRepository.delete(id);
  }

async searchProducts(searchTerm: string) {
  const sanitizedTerm = searchTerm.trim();

  if (!sanitizedTerm) {
    return [];
  }

  return await this.productRepository.searchByName(sanitizedTerm);
}
  async getProductsByGroup(groupId: number) {
    return await this.productRepository.findByGroup(groupId);
  }
}
