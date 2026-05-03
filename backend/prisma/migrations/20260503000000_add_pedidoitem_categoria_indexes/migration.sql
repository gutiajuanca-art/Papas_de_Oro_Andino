-- CreateIndex: pedido_items.pedido_id (JOIN principal en cada pedido)
CREATE INDEX IF NOT EXISTS "pedido_items_pedido_id_idx" ON "pedido_items"("pedido_id");

-- CreateIndex: pedido_items.producto_id (JOIN en includes de producto)
CREATE INDEX IF NOT EXISTS "pedido_items_producto_id_idx" ON "pedido_items"("producto_id");

-- CreateIndex: categorias.tenant_id (filtrado multi-tenant)
CREATE INDEX IF NOT EXISTS "categorias_tenant_id_idx" ON "categorias"("tenant_id");

-- CreateIndex: pedidos(tenant_id, estado, created_at DESC) — panel admin
CREATE INDEX IF NOT EXISTS "pedidos_tenant_id_estado_created_at_idx" ON "pedidos"("tenant_id", "estado", "created_at" DESC);
