export interface ProductProps {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
  priceInCents: number;
  stock: number;
}

export class Product {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly imageUrl: string;
  readonly priceInCents: number;
  readonly stock: number;

  constructor(props: ProductProps) {
    if (props.priceInCents <= 0) {
      throw new Error('El precio del producto debe ser superior a cero');
    }
    if (props.stock < 0) {
      throw new Error('El stock del producto no puede ser negativo');
    }

    this.id = props.id;
    this.name = props.name;
    this.description = props.description;
    this.imageUrl = props.imageUrl;
    this.priceInCents = props.priceInCents;
    this.stock = props.stock;
  }

  hasStock(quantity = 1): boolean {
    return quantity > 0 && this.stock >= quantity;
  }
}