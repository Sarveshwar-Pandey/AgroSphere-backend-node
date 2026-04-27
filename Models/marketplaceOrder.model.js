const mongoose = require('mongoose');

const MarketplaceOrderItemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'marketplace_products', required: true },
    name: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 1 },
    lineTotal: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const MarketplaceOrderSchema = new mongoose.Schema(
  {
    buyerId: { type: mongoose.Schema.Types.ObjectId, ref: 'users', required: true, index: true },
    items: { type: [MarketplaceOrderItemSchema], default: [] },
    subtotal: { type: Number, required: true, min: 0 },
    gst: { type: Number, required: true, min: 0 },
    deliveryCharge: { type: Number, required: true, min: 0 },
    handlingCharge: { type: Number, required: true, min: 0 },
    grandTotal: { type: Number, required: true, min: 0 },
    paymentMethod: { type: String, default: 'UPI/Card' },
    paymentStatus: { type: String, enum: ['paid'], default: 'paid' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('marketplace_orders', MarketplaceOrderSchema);
