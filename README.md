# 🥔 Papas de Oro Andino — Sistema de Pedidos

Sistema web PWA para gestión de pedidos de snacks (papas fritas, chifles, etc.)
con panel admin, catálogo por QR, geolocalización y tiempo real.

---

## 🏗 Stack

| Capa | Tecnología |
|---|---|
| Backend | NestJS + Prisma + PostgreSQL |
| Frontend | React + Vite + TailwindCSS (PWA) |
| Tiempo real | Server-Sent Events (SSE) |
| Infraestructura | Docker + Docker Compose + Nginx |
| Túnel externo | Cloudflare Tunnel |

---

## 📁 Estructura

```
papas-oro/
├── backend/
│   ├── src/
│   │   ├── modules/
│   │   │   ├── auth/          # JWT login admin
│   │   │   ├── clientes/      # CRUD + QR generation
│   │   │   ├── pedidos/       # Pedidos + SSE stream
│   │   │   └── productos/     # Catálogo con márgenes
│   │   ├── prisma/            # PrismaService
│   │   └── main.ts
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── seed.ts
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   │   ├── client/        # OrderPage, MisPedidos
│   │   │   └── admin/         # Login, Layout, Pedidos, Clientes, Productos
│   │   ├── hooks/             # useAuthStore, useCartStore
│   │   └── lib/               # api.ts, helpers.ts
│   └── Dockerfile
├── nginx/
│   ├── nginx.conf
│   └── conf.d/papas.conf
├── scripts/
│   ├── start-local.sh         # Arranque completo con Docker
│   ├── dev.sh                 # Desarrollo con hot-reload
│   └── deploy.sh              # Deploy a Pi/VPS
├── docker-compose.yml
├── .env.example
└── CLOUDFLARE_TUNNEL.md
```

---

## 🚀 Inicio rápido (WSL local)

### Opción A — Docker completo (recomendado para pruebas)
```bash
git clone ... && cd papas-oro
chmod +x scripts/*.sh
./scripts/start-local.sh
```

### Opción B — Modo dev con hot-reload
```bash
./scripts/dev.sh
```

### URLs locales
| URL | Descripción |
|---|---|
| http://localhost | Frontend React |
| http://localhost/admin | Panel admin |
| http://localhost/api/docs | Swagger API |
| http://localhost/order?client_id=UUID | Vista cliente (QR) |

**Contraseña admin por defecto:** `admin123`

---

## 🗄 Base de datos

### Modelos principales
- **Cliente**: tiendas/kioscos con margen propio y QR único
- **Producto**: catálogo con precio base y stock
- **Pedido**: registros inmutables con estados progresivos
- **PedidoItem**: detalle con precio calculado al momento del pedido

### Estados del pedido
```
pendiente → aceptado → en_proceso → en_camino → entregado
                  ↓                      ↓
               cancelado             cancelado
```

---

## 💰 Lógica de precios

```
precio_final = precio_base × (1 + margen_cliente)

Ejemplo:
  precio_base = S/ 10.00
  margen      = 0.25 (25%)
  precio_final = S/ 12.50
```

---

## 📲 Sistema QR

Cada cliente tiene una URL única:
```
https://papasdeoroandino.rodosys.com/order?client_id=<UUID>
```

El QR puede:
- Imprimirse para el kiosco (desde el panel admin)
- Ser escaneado por el admin para acceso rápido
- Abrirse en celular como PWA instalable

---

## 🔌 API Endpoints

### Públicos (sin auth)
| Método | Ruta | Descripción |
|---|---|---|
| POST | `/api/auth/login` | Login admin |
| GET | `/api/clientes/public/:id` | Info cliente (QR) |
| GET | `/api/productos/catalogo?margen=0.25` | Catálogo con precio |
| POST | `/api/pedidos` | Crear pedido |
| GET | `/api/pedidos/cliente/:id` | Pedidos del cliente |
| GET | `/api/health` | Health check |

### Admin (requiere Bearer JWT)
| Método | Ruta | Descripción |
|---|---|---|
| GET/POST/PATCH/DELETE | `/api/clientes` | CRUD clientes |
| GET | `/api/clientes/:id/qr` | Generar QR |
| GET/POST/PATCH/DELETE | `/api/productos` | CRUD productos |
| GET | `/api/pedidos` | Todos los pedidos |
| PATCH | `/api/pedidos/:id/estado` | Cambiar estado |
| GET (SSE) | `/api/pedidos/stream` | Tiempo real |

---

## 🌐 Deploy a producción

Ver [CLOUDFLARE_TUNNEL.md](./CLOUDFLARE_TUNNEL.md) para configurar el túnel.

```bash
# Deploy a Raspberry Pi
./scripts/deploy.sh 192.168.1.100 pi
```

---

## 📈 Roadmap (preparado en el código)

- [ ] Multi-tenant (modelo `Tenant` ya en schema)
- [ ] Notificaciones WhatsApp (webhook desde `/api/pedidos`)
- [ ] Control de deuda por cliente
- [ ] Reportes de ventas
- [ ] Panel de analytics

---

## 🛠 Comandos útiles

```bash
# Ver logs en vivo
docker compose logs -f backend

# Abrir Prisma Studio (DB visual)
docker compose exec backend npx prisma studio

# Correr seed manualmente
docker compose exec backend node dist/prisma/seed.js

# Hacer backup de la DB
docker compose exec postgres pg_dump -U papas_user papas_db > backup.sql

# Detener todo
docker compose down

# Limpiar volúmenes (borra datos)
docker compose down -v
```
