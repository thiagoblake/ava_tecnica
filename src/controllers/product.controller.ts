import { Request, Response } from "express";
import { ProductService } from "../services/product.service";

export class ProductController {
  private productService: ProductService;

  constructor() {
    this.productService = new ProductService();
  }

  async getAllProducts(req: Request, res: Response) {
    try {
      const products = await this.productService.getAllProducts();
      res.json(products);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async getProductById(req: Request, res: Response) {
    try {
      const id = parseInt(req.params.id);
      const product = await this.productService.getProductById(id);
      res.json(product);
    } catch (error: any) {
      res.status(404).json({ error: error.message });
    }
  }

  async createProduct(req: Request, res: Response) {
    try {
      const product = await this.productService.createProduct(req.body);
      res.status(201).json(product);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async updateProduct(req: Request, res: Response) {
    try {
      const id = parseInt(req.params.id);
      const product = await this.productService.updateProduct(id, req.body);
      res.json(product);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async deleteProduct(req: Request, res: Response) {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: "ID do produto inválido" });
      }

      const product = await this.productService.getProductById(id);

      if (!product) {
        return res
          .status(404)
          .json({ error: "Produto não encontrado para exclusão" });
      }

      await this.productService.deleteProduct(id);

      return res.status(200).json({
        message: `Produto '${product.name}' (ID: ${id}) foi deletado com sucesso.`,
      });
    } catch (error: any) {
      const status = error.statusCode || 500;
      return res.status(status).json({ error: error.message });
    }
  }

  async searchProducts(req: Request, res: Response) {
    const { searchTerm } = req.query;

    if (!searchTerm) {
      const error = new Error(
        'O parâmetro de busca "searchTerm" é obrigatório.',
      ) as any;
      error.statusCode = 400;
      throw error;
    }

    const products = await this.productService.searchProducts(
      searchTerm as string,
    );
    return res.json(products);
  }

  async getProductsByGroup(req: Request, res: Response) {
    try {
      const groupId = parseInt(req.params.groupId);
      const products = await this.productService.getProductsByGroup(groupId);
      res.json(products);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
}
