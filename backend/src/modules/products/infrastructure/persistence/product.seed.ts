import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ProductOrmEntity } from './product.orm-entity';

const INITIAL_PRODUCTS: Array<
  Pick<
    ProductOrmEntity,
    'name' | 'description' | 'imageUrl' | 'priceInCents' | 'stock'
  >
> = [
  {
    name: 'Auriculares Inalámbricos Studio',
    description:
      'Auriculares circumaurales con cancelación de ruido y autonomía de 30 horas.',
    imageUrl:
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
    priceInCents: 25000000, // $250.000 COP
    stock: 8,
  },
  {
    name: 'Teclado Mecánico Compacto 65%',
    description:
      'Teclado mecánico inalámbrico con switches táctiles y retroiluminación ajustable.',
    imageUrl:
      'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=800&q=80',
    priceInCents: 18000000, // $180.000 COP
    stock: 5,
  },
  {
    name: 'Mochila Urbana Resistente al Agua',
    description:
      'Mochila ligera con compartimento acolchado para portátil de hasta 16 pulgadas.',
    imageUrl:
      'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=800&q=80',
    priceInCents: 12000000, // $120.000 COP
    stock: 10,
  },
  {
    name: 'Lámpara de Escritorio LED Inteligente',
    description:
      'Lámpara articulada con temperatura de color regulable, carga inalámbrica en la base y control táctil.',
    imageUrl:
      'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=800&q=80',
    priceInCents: 14500000, // $145.000 COP
    stock: 6,
  },
  {
    name: 'Termo Térmico de Acero Inoxidable 1L',
    description:
      'Botella de doble pared al vacío que mantiene bebidas frías por 24 horas o calientes por 12 horas.',
    imageUrl:
      'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=800&q=80',
    priceInCents: 7500000, // $75.000 COP
    stock: 12,
  },
  {
    name: 'Soporte Ergonómico de Aluminio para Laptop',
    description:
      'Base elevada plegable con disipación térmica pasiva y ángulo ajustable para mejorar la postura.',
    imageUrl:
      'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=800&q=80',
    priceInCents: 9500000, // $95.000 COP
    stock: 4,
  },
  {
    name: 'Mouse Ergonómico Inalámbrico Vertical',
    description:
      'Ratón vertical de agarre natural con sensor de alta precisión y conexión dual Bluetooth y receptor USB.',
    imageUrl:
      'https://images.unsplash.com/photo-1527814050087-3793815479db?auto=format&fit=crop&w=800&q=80',
    priceInCents: 8900000, // $89.000 COP
    stock: 9,
  },
  {
    name: 'Cargador Rápido GaN de 65W USB-C',
    description:
      'Adaptador compacto de carga rápida con tres puertos para cargar laptop, tablet y teléfono simultáneamente.',
    imageUrl:
      'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=800&q=80',
    priceInCents: 11000000, // $110.000 COP
    stock: 15,
  },
  {
    name: 'Cámara Web Full HD 1080p con Micrófono',
    description:
      'Cámara para videollamadas con enfoque automático, corrección de luz y micrófono estéreo con reducción de ruido.',
    imageUrl:
      'https://images.unsplash.com/photo-1587826080692-f439cd0b70da?auto=format&fit=crop&w=800&q=80',
    priceInCents: 13500000, // $135.000 COP
    stock: 7,
  },
  {
    name: 'Hub USB-C 7 en 1 con HDMI 4K',
    description:
      'Adaptador multipuerto de aluminio con salida HDMI 4K, puertos USB 3.0, lector de tarjetas SD y carga PD.',
    imageUrl:
      'https://images.unsplash.com/photo-1625842268584-8f3296236761?auto=format&fit=crop&w=800&q=80',
    priceInCents: 10500000, // $105.000 COP
    stock: 11,
  },
];

@Injectable()
export class ProductSeedService implements OnModuleInit {
  private readonly logger = new Logger(ProductSeedService.name);

  constructor(
    @InjectRepository(ProductOrmEntity)
    private readonly productRepository: Repository<ProductOrmEntity>,
  ) {}

  async onModuleInit(): Promise<void> {
    const count = await this.productRepository.count();
    if (count > 0) {
      return;
    }

    const entities = this.productRepository.create(INITIAL_PRODUCTS);
    await this.productRepository.save(entities);
    this.logger.log(`Seeded ${entities.length} initial products`);
  }
}