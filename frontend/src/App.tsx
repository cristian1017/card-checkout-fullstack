import { useState } from 'react';
import { ProductPage, type ProductItem } from './features/products/ProductPage';

const SAMPLE_PRODUCT: ProductItem = {
  id: 'demo-product-1',
  name: 'Audífonos Inalámbricos Studio Pro',
  description:
    'Cancelación activa de ruido, batería de 30 horas y estuche de carga rápida para uso diario.',
  priceInCents: 13500000,
  stock: 7,
  imageUrl:
    'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
};

export function App() {
  const [quantity, setQuantity] = useState(1);

  return (
    <ProductPage
      product={SAMPLE_PRODUCT}
      quantity={quantity}
      onQuantityChange={setQuantity}
      onPayWithCreditCard={() => {
        // Se conectará al modal de checkout en la siguiente rama
      }}
    />
  );
}

export default App;