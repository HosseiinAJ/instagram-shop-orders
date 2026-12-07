-- CreateTable
CREATE TABLE "OrderPublicLink" (
    "id" TEXT NOT NULL,
    "storeId" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "disabledAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OrderPublicLink_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "OrderPublicLink_tokenHash_key" ON "OrderPublicLink"("tokenHash");

-- CreateIndex
CREATE INDEX "OrderPublicLink_storeId_idx" ON "OrderPublicLink"("storeId");

-- CreateIndex
CREATE INDEX "OrderPublicLink_orderId_idx" ON "OrderPublicLink"("orderId");

-- Only one customer-facing link may be active for an order at a time.
CREATE UNIQUE INDEX "OrderPublicLink_one_active_per_order_key"
ON "OrderPublicLink"("orderId")
WHERE "disabledAt" IS NULL;

-- AddForeignKey
ALTER TABLE "OrderPublicLink"
ADD CONSTRAINT "OrderPublicLink_orderId_storeId_fkey"
FOREIGN KEY ("orderId", "storeId") REFERENCES "Order"("id", "storeId")
ON DELETE CASCADE ON UPDATE CASCADE;
