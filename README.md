# Card Checkout — Full-Stack Application

Aplicación web full-stack para la visualización de catálogo de productos, gestión de inventario y procesamiento de pagos con tarjeta de crédito en ambiente **Sandbox**, con persistencia de progreso ante recargas de página (`refresh`) y actualización automática de stock y entregas.

---

## Enlaces en Producción (AWS)

- **Aplicación Frontend (CloudFront + S3):** [https://d1ykp5ywac3i1q.cloudfront.net](https://d1ykp5ywac3i1q.cloudfront.net)
- **API Backend Base URL (EC2 + Nginx + Let's Encrypt):** https://product-checkout-api.duckdns.org/api/v1
- **Documentación Interactiva API (Swagger):** [https://product-checkout-api.duckdns.org/api/docs](https://product-checkout-api.duckdns.org/api/docs)

---

## Arquitectura y Decisiones Técnicas

### 1. Frontend (`SPA` Mobile-First)
- **Framework y Estado:** Desarrollado en **ReactJS** con **Redux** (arquitectura Flux) para gestionar el flujo de compra en 5 pasos (`1. Catálogo/Producto` → `2. Modal de Tarjeta y Entrega` → `3. Resumen en Backdrop` → `4. Resultado de Transacción` → `5. Retorno con Stock Actualizado`).
- **Resiliencia y datos persistidos:** Redux y `localStorage` conservan el paso, cantidad, datos de contacto y entrega, transacción pendiente o resultado, y metadatos de tarjeta (franquicia, últimos cuatro dígitos y cuotas) para recuperar el checkout después de una recarga. Estos datos se eliminan al reiniciar el flujo.
- **Tratamiento de datos de tarjeta:** El número, CVC, vencimiento y nombre del titular se mantienen en el estado en memoria del formulario y se envían desde el navegador directamente al ambiente Sandbox para tokenización con la llave pública. El backend recibe únicamente el token y las cuotas para procesar el pago. No se persisten el número completo, CVC, vencimiento ni token; la base de datos solo guarda el identificador de transacción de la pasarela (`gateway_transaction_id`).
- **UI / UX:** Diseño *Mobile-First* responsive (referencia mínima iPhone SE 375x667 / 1334x750 px), detección automática de franquicia (**VISA / MasterCard**), validaciones en tiempo real de tarjeta y componente *Backdrop* para el resumen de cobro (producto + tarifa base + tarifa de envío).

### 2. Backend (`NestJS` + Arquitectura Hexagonal + `ROP`)
- **Arquitectura Hexagonal (Puertos y Adaptadores):** Separación estricta entre dominio, casos de uso (aplicación), puertos e infraestructura (controladores HTTP, repositorios PostgreSQL y adaptador de pasarela de pagos en Sandbox).
- **Railway Oriented Programming (`ROP`):** Manejo explícito de flujos de éxito y error (`Result` / `Either`) en los casos de uso sin acoplar la lógica de negocio a excepciones HTTP.
- **Seguridad y OWASP:** Comunicación 100% sobre **HTTPS**, uso de `helmet` y cabeceras de seguridad en Nginx (`Strict-Transport-Security`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`), validación estricta de DTOs (`ValidationPipe` con `whitelist` y `forbidNonWhitelisted`), CORS restringido al dominio de CloudFront y manejo seguro sin almacenar datos sensibles de tarjetas (CVV / PAN completo) en base de datos.

### 3. Infraestructura en AWS
- **Frontend:** Bucket privado/estático en **Amazon S3** distribuido globalmente mediante **Amazon CloudFront** con HTTPS.
- **Backend:** Instancia **Amazon EC2** ejecutando **NestJS** gestionado por **PM2**, detrás de **Nginx** como *reverse proxy* en el puerto `443` con certificado SSL válido emitido por **Let's Encrypt** (`Certbot`) sobre subdominio DuckDNS.
- **Base de Datos:** **Amazon RDS (PostgreSQL)** con precarga inicial (*seed*) de productos e inventario.

### Evidencia visual del despliegue

Las siguientes capturas muestran los recursos utilizados para el despliegue en AWS:

**Amazon CloudFront — distribución del frontend**

![Distribución de CloudFront habilitada](docs/aws/cloudfront.png)

**Amazon S3 — archivos del frontend**

![Archivos del frontend almacenados en S3](docs/aws/s3.png)

**Amazon EC2 — instancia del backend en ejecución**

![Instancia EC2 del backend en ejecución](docs/aws/ec2.png)

**Amazon RDS — base de datos PostgreSQL disponible**

![Instancia PostgreSQL disponible en RDS](docs/aws/rds.png)

---

## Diseño del Modelo de Datos (PostgreSQL)

El modelo persistido por TypeORM gestiona cuatro tablas: **`products`**, **`customers`**, **`transactions`** y **`deliveries`**. El diagrama muestra los nombres reales de las columnas PostgreSQL; las relaciones entre tablas representan referencias UUID usadas por la aplicación.

```mermaid
erDiagram
    PRODUCTS ||--o{ TRANSACTIONS : "product_id"
    PRODUCTS ||--o{ DELIVERIES : "product_id"
    CUSTOMERS ||--o{ TRANSACTIONS : "customer_id"
    CUSTOMERS ||--o{ DELIVERIES : "customer_id"
    TRANSACTIONS ||--o| DELIVERIES : "delivery_id / transaction_id"

    PRODUCTS {
        uuid id PK
        varchar name "max 120"
        text description
        varchar image_url "max 500"
        integer price_in_cents
        integer stock "default 0"
        timestamp created_at
        timestamp updated_at
    }

    CUSTOMERS {
        uuid id PK
        varchar full_name "max 160"
        varchar email UK "max 180"
        varchar phone "max 40"
        timestamp created_at
        timestamp updated_at
    }

    TRANSACTIONS {
        uuid id PK
        varchar reference UK "max 80"
        uuid product_id
        uuid customer_id
        uuid delivery_id "nullable, indexed"
        integer quantity
        integer product_amount_in_cents
        integer base_fee_in_cents
        integer delivery_fee_in_cents
        integer total_amount_in_cents
        varchar status "default PENDING; APPROVED | DECLINED | ERROR"
        varchar gateway_transaction_id "nullable, max 120"
        timestamp created_at
        timestamp updated_at
    }

    DELIVERIES {
        uuid id PK
        uuid transaction_id UK
        uuid product_id
        uuid customer_id
        varchar address "max 220"
        varchar city "max 120"
        varchar department "max 120"
        varchar postal_code "nullable, max 30"
        varchar status "default PENDING_PAYMENT; PENDING_PAYMENT | ASSIGNED | CANCELLED"
        timestamp created_at
        timestamp updated_at
    }
```

Las columnas `*_id` se usan como referencias, pero las entidades TypeORM no declaran constraints `FOREIGN KEY`. Los índices únicos explícitos son `customers.email`, `transactions.reference` y `deliveries.transaction_id`; además, hay índices sobre `transactions.product_id`, `transactions.customer_id`, `transactions.delivery_id`, `deliveries.customer_id` y `deliveries.product_id`.

La base de datos también valida que el precio y los importes de producto sean positivos, que el stock y las tarifas sean no negativos, y que la cantidad de la transacción sea mayor que cero.

### Reglas de Negocio sobre el Modelo
1. La creación del checkout persiste la transacción en estado `PENDING` y la entrega en `PENDING_PAYMENT` dentro de una misma transacción de base de datos, antes de invocar la pasarela.
2. Si la pasarela responde `APPROVED`, el settlement actualiza la transacción, descuenta el `stock` y cambia la entrega a `ASSIGNED` de forma atómica.
3. Si la pasarela responde `DECLINED` o `ERROR`, la transacción registra el estado final, la entrega pasa a `CANCELLED` y no se descuenta inventario.

---

## Endpoints Principales de la API

La especificación completa y pruebas interactivas están disponibles en **[Swagger UI](https://product-checkout-api.duckdns.org/api/docs)**.

| Método | Endpoint | Descripción |
| :--- | :--- | :--- |
| `GET` | `/api/v1/products` | Lista los productos disponibles con su precio e inventario (`stock`). |
| `GET` | `/api/v1/products/:id` | Obtiene el detalle de un producto específico. |
| `POST` | `/api/v1/transactions` | Crea una transacción en estado `PENDING` y valida disponibilidad de stock. |
| `POST` | `/api/v1/transactions/:id/pay` | Procesa el pago en ambiente Sandbox, actualiza estado, entrega y stock. |
| `GET` | `/api/v1/transactions/:id` | Consulta el estado actualizado de una transacción y su entrega asociada. |
| `GET` | `/api/v1/deliveries/:transactionId` | Consulta la información de entrega vinculada a una transacción. |

---

## Ejecución en Local

### Requisitos previos
- Node.js `>= 18`
- PostgreSQL `>= 14`

### 1. Clonar el repositorio

```bash
git clone https://github.com/cristian1017/card-checkout-fullstack.git
cd card-checkout-fullstack
```

### Base de datos local

Con PostgreSQL iniciado, crea la base de datos que utilizará el backend:

```sql
CREATE DATABASE checkout_db;
```

Configura `DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD` y `DB_NAME` en el entorno del backend. En desarrollo local, TypeORM crea y sincroniza el esquema automáticamente; no se requiere ejecutar migraciones. No habilites la sincronización automática del esquema en producción.

### 2. Configurar y ejecutar el Backend

```bash
cd backend
npm install
cp .env.example .env
# Configurar variables de base de datos, FRONTEND_URL y llaves del ambiente Sandbox
npm run build
npm run start:dev
```

### 3. Configurar y ejecutar el Frontend

```bash
cd frontend
npm install
cp .env.example .env
# Configurar VITE_API_URL=http://localhost:3000/api/v1
npm run dev
```

---

## Variables de Entorno

### Backend (`backend/.env`)

Configura estas variables en tu entorno local. Los valores entre `<...>` son marcadores de posición; no publiques credenciales ni el archivo `.env`.

```env
PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=<DB_USERNAME>
DB_PASSWORD=<DB_PASSWORD>
DB_NAME=<DB_NAME>
FRONTEND_URL=http://localhost:5173
PAYMENT_SANDBOX_URL=<PAYMENT_SANDBOX_URL>
PAYMENT_PUBLIC_KEY=<SANDBOX_PUBLIC_KEY>
PAYMENT_PRIVATE_KEY=<SANDBOX_PRIVATE_KEY>
PAYMENT_INTEGRITY_SECRET=<SANDBOX_INTEGRITY_SECRET>
```

### Frontend (`frontend/.env`)

```env
VITE_API_BASE_URL=http://localhost:3000/api/v1
VITE_SANDBOX_GATEWAY_URL=<VITE_SANDBOX_GATEWAY_URL>
VITE_PAYMENT_PUBLIC_KEY=<SANDBOX_PUBLIC_KEY>
```
---

## Pruebas Unitarias y Cobertura (`Jest > 80%`)

El proyecto cuenta con pruebas unitarias implementadas con **Jest** en ambas capas superando el umbral del **80% de cobertura**.

### Comandos de ejecución

```bash
# Cobertura Backend
cd backend
npm run test:cov

# Cobertura Frontend
cd frontend
npm run test:coverage
```

### Resumen de Cobertura

Resultados de la última ejecución local de Jest con cobertura:

| Capa | Statements | Branches | Functions | Lines | Suites / tests |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Backend (`NestJS`)** | 94.97% | 84.44% | 93.57% | 94.66% | 30 / 125 |
| **Frontend (`React`)** | 99.32% | 99.05% | 97.89% | 99.31% | 17 / 139 |

---
