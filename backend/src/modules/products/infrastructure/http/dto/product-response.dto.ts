import { ApiProperty } from '@nestjs/swagger';
import type { Product } from '../../../domain/entities/product.entity';

export class ProductResponseDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  id!: string;

  @ApiProperty({ example: 'Producto 1' })
  name!: string;

  @ApiProperty({ example: 'Descripción del producto 1' })
  description!: string;

  @ApiProperty({ example: 'https://example.com/producto1.jpg' })
  imageUrl!: string;

  @ApiProperty({ example: 1000, minimum: 1 })
  priceInCents!: number;

  @ApiProperty({ example: 0, minimum: 0 })
  stock!: number;

  static fromDomain(product: Product): ProductResponseDto {
    return {
      id: product.id,
      name: product.name,
      description: product.description,
      imageUrl: product.imageUrl,
      priceInCents: product.priceInCents,
      stock: product.stock,
    };
  }
}
