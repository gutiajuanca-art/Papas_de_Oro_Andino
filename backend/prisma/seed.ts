import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const TENANT_ID = '00000000-0000-0000-0000-000000000001';

async function main() {
  console.log('🌱 Seeding database...');

  // ── Tenant por defecto ───────────────────────────────────────
  const tenant = await prisma.tenant.upsert({
    where: { id: TENANT_ID },
    update: {},
    create: {
      id:     TENANT_ID,
      nombre: 'Papas de Oro Andino',
      dominio: 'papasdeoro',
      tema:   'oro',
      plan:   'pro',
    },
  });

  // ── Usuario admin por defecto ────────────────────────────────
  const adminPassword = process.env.ADMIN_PASSWORD || 'admin_seguro_123';
  const hash = await bcrypt.hash(adminPassword, 10);

  await prisma.usuario.upsert({
    where: { email: 'admin@papasdeoro.com' },
    update: {},
    create: {
      tenant_id: tenant.id,
      email:     'admin@papasdeoro.com',
      password:  hash,
      nombre:    'Administrador',
      rol:       'admin',
    },
  });

  // ── Productos iniciales ──────────────────────────────────────
  const productos = [
    { nombre: 'Papas Fritas Clásicas 50g', precio_base: 2.5, stock: 100, categoria: 'Papas', descripcion: 'Crujientes y saladas' },
    { nombre: 'Papas Fritas Picantes 50g', precio_base: 2.5, stock: 100, categoria: 'Papas', descripcion: 'Con toque picante' },
    { nombre: 'Chifles de Plátano 40g',   precio_base: 2.0, stock: 150, categoria: 'Chifles', descripcion: 'Plátano verde frito' },
    { nombre: 'Chifles Dulces 40g',       precio_base: 2.0, stock: 150, categoria: 'Chifles', descripcion: 'Plátano maduro frito' },
    { nombre: 'Mix Snack 80g',            precio_base: 4.5, stock: 80,  categoria: 'Mix',     descripcion: 'Combinación de papas y chifles' },
    { nombre: 'Papas Familiar 150g',      precio_base: 6.0, stock: 60,  categoria: 'Papas',   descripcion: 'Presentación familiar' },
  ];

  for (const p of productos) {
    const existing = await prisma.producto.findFirst({ where: { nombre: p.nombre, tenant_id: TENANT_ID } });
    if (!existing) {
      await prisma.producto.create({ data: { ...p, tenant_id: TENANT_ID } });
    }
  }

  // Asignar tenant_id a productos existentes sin él
  await prisma.producto.updateMany({
    where: { tenant_id: null },
    data:  { tenant_id: TENANT_ID },
  });

  // ── Cliente de prueba ────────────────────────────────────────
  const baseUrl = process.env.BASE_URL || 'http://localhost';
  const clienteId = 'test-cliente-uuid-1234';

  await prisma.cliente.upsert({
    where:  { id: clienteId },
    update: { tenant_id: TENANT_ID },
    create: {
      id:        clienteId,
      tenant_id: TENANT_ID,
      nombre:    'Kiosco Escolar San Juan',
      direccion: 'Jr. Los Estudiantes 123',
      telefono:  '987654321',
      lat:       -13.5319,
      lng:       -71.9675,
      accuracy:  10,
      margen:    0.30,
      qr_code:   `${baseUrl}/order?client_id=${clienteId}`,
      notas:     'Entregar antes del recreo 10am',
      activo:    true,
    },
  });

  // Asignar tenant_id a clientes existentes sin él
  await prisma.cliente.updateMany({
    where: { tenant_id: null },
    data:  { tenant_id: TENANT_ID },
  });

  // Asignar tenant_id a pedidos existentes sin él
  await prisma.pedido.updateMany({
    where: { tenant_id: null },
    data:  { tenant_id: TENANT_ID },
  });

  console.log('✅ Seed completado');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
