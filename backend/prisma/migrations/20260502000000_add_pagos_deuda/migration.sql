-- AlterTable
ALTER TABLE "pedidos"
  ADD COLUMN "monto_pagado" DOUBLE PRECISION NOT NULL DEFAULT 0,
  ADD COLUMN "deuda" DOUBLE PRECISION NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "pagos_clientes" (
    "id" TEXT NOT NULL,
    "cliente_id" TEXT NOT NULL,
    "pedido_id" TEXT,
    "monto" DOUBLE PRECISION NOT NULL,
    "concepto" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pagos_clientes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "pagos_clientes_cliente_id_created_at_idx" ON "pagos_clientes"("cliente_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "pagos_clientes_pedido_id_idx" ON "pagos_clientes"("pedido_id");

-- AddForeignKey
ALTER TABLE "pagos_clientes" ADD CONSTRAINT "pagos_clientes_cliente_id_fkey" FOREIGN KEY ("cliente_id") REFERENCES "clientes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pagos_clientes" ADD CONSTRAINT "pagos_clientes_pedido_id_fkey" FOREIGN KEY ("pedido_id") REFERENCES "pedidos"("id") ON DELETE SET NULL ON UPDATE CASCADE;
