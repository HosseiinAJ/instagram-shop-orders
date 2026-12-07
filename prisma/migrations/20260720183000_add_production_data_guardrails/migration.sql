ALTER TABLE "Product"
  ADD CONSTRAINT "Product_stock_nonnegative" CHECK ("stock" >= 0),
  ADD CONSTRAINT "Product_lowStockThreshold_nonnegative" CHECK ("lowStockThreshold" IS NULL OR "lowStockThreshold" >= 0),
  ADD CONSTRAINT "Product_price_nonnegative" CHECK ("price" >= 0);

ALTER TABLE "Order"
  ADD CONSTRAINT "Order_totalAmount_nonnegative" CHECK ("totalAmount" >= 0),
  ADD CONSTRAINT "Order_shippingCost_nonnegative" CHECK ("shippingCost" >= 0);

ALTER TABLE "OrderItem"
  ADD CONSTRAINT "OrderItem_quantity_positive" CHECK ("quantity" > 0),
  ADD CONSTRAINT "OrderItem_unitPrice_nonnegative" CHECK ("unitPrice" >= 0),
  ADD CONSTRAINT "OrderItem_totalAmount_nonnegative" CHECK ("totalAmount" >= 0);
