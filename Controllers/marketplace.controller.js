const MarketplaceProduct = require('../Models/marketplaceProduct.model');
const MarketplaceOrder = require('../Models/marketplaceOrder.model');
const UserModel = require('../Models/user.model');

const GST_RATE = 0.05;
const DELIVERY_CHARGE = 40;
const HANDLING_CHARGE = 20;

function parsePositiveInt(value, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return fallback;
  return Math.floor(n);
}

const listProducts = async (req, res) => {
  try {
    const search = String(req.query.search || '').trim();
    const category = String(req.query.category || '').trim();
    const sortBy = String(req.query.sort || 'latest');
    const onlyMine = String(req.query.onlyMine || '') === '1';

    const filter = { verificationStatus: 'approved' };
    if (onlyMine) delete filter.verificationStatus;
    if (onlyMine) filter.sellerId = req.user._id;
    if (search) filter.name = { $regex: search, $options: 'i' };
    if (category && category !== 'all') filter.category = category;

    const sort = { createdAt: -1 };
    if (sortBy === 'price_asc') sort.price = 1;
    if (sortBy === 'price_desc') sort.price = -1;

    const products = await MarketplaceProduct.find(filter).sort(sort).limit(200);
    return res.json({ success: true, products });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const createProduct = async (req, res) => {
  try {
    if (req.user.role !== 'farmer') {
      return res.status(403).json({ success: false, message: 'Only farmers can sell products' });
    }

    const name = String(req.body?.name || '').trim();
    const description = String(req.body?.description || '').trim();
    const category = String(req.body?.category || 'General').trim() || 'General';
    const price = Number(req.body?.price || 0);
    const stock = parsePositiveInt(req.body?.stock, 1);

    if (!name) return res.status(400).json({ success: false, message: 'Product name is required' });
    if (!Number.isFinite(price) || price <= 0) return res.status(400).json({ success: false, message: 'Valid price is required' });

    const seller = await UserModel.findById(req.user._id).select('name');
    const imageUrl = req.file ? `/uploads/marketplace/${req.user._id}/${req.file.filename}` : '';

    const product = await MarketplaceProduct.create({
      sellerId: req.user._id,
      sellerName: seller?.name || 'Farmer',
      name,
      description,
      category,
      price,
      stock,
      imageUrl,
      verificationStatus: 'pending',
    });

    return res.status(201).json({ success: true, product });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const listProductsForAdminReview = async (req, res) => {
  try {
    const status = String(req.query.status || 'pending');
    const filter = {};
    if (['pending', 'approved', 'rejected'].includes(status)) filter.verificationStatus = status;
    const products = await MarketplaceProduct.find(filter).sort({ createdAt: -1 }).limit(300);
    return res.json({ success: true, products });
  } catch {
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const reviewProduct = async (req, res) => {
  try {
    const productId = req.params.productId;
    const action = String(req.body?.action || '');
    const note = String(req.body?.note || '');
    if (!['approved', 'rejected'].includes(action)) {
      return res.status(400).json({ success: false, message: 'Valid review action is required' });
    }

    const product = await MarketplaceProduct.findById(productId);
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });

    product.verificationStatus = action;
    product.verificationNote = note;
    product.verifiedBy = req.user._id;
    product.verifiedAt = new Date();
    await product.save();

    return res.json({ success: true, product });
  } catch {
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const computeCart = async (req, res) => {
  try {
    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
    if (!rawItems.length) return res.status(400).json({ success: false, message: 'Cart is empty' });

    const productIds = rawItems.map((i) => i.productId).filter(Boolean);
    const products = await MarketplaceProduct.find({
      _id: { $in: productIds },
      verificationStatus: 'approved',
    });

    const byId = new Map(products.map((p) => [String(p._id), p]));
    const items = [];
    for (const raw of rawItems) {
      const id = String(raw.productId || '');
      const qty = parsePositiveInt(raw.quantity, 1);
      const product = byId.get(id);
      if (!product) continue;
      if (product.stock < qty) {
        return res.status(400).json({ success: false, message: `Not enough stock for ${product.name}` });
      }
      items.push({
        productId: product._id,
        name: product.name,
        quantity: qty,
        unitPrice: product.price,
        lineTotal: product.price * qty,
      });
    }

    if (!items.length) return res.status(400).json({ success: false, message: 'No valid cart items found' });

    const subtotal = items.reduce((acc, item) => acc + item.lineTotal, 0);
    const gst = Number((subtotal * GST_RATE).toFixed(2));
    const deliveryCharge = subtotal > 0 ? DELIVERY_CHARGE : 0;
    const handlingCharge = subtotal > 0 ? HANDLING_CHARGE : 0;
    const grandTotal = Number((subtotal + gst + deliveryCharge + handlingCharge).toFixed(2));

    return res.json({
      success: true,
      bill: { items, subtotal, gst, deliveryCharge, handlingCharge, grandTotal },
    });
  } catch {
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const checkout = async (req, res) => {
  try {
    if (req.user.role !== 'farmer') {
      return res.status(403).json({ success: false, message: 'Only farmers can place orders' });
    }

    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
    if (!rawItems.length) return res.status(400).json({ success: false, message: 'Cart is empty' });

    const productIds = rawItems.map((i) => i.productId).filter(Boolean);
    const products = await MarketplaceProduct.find({
      _id: { $in: productIds },
      verificationStatus: 'approved',
    });
    const byId = new Map(products.map((p) => [String(p._id), p]));

    const items = [];
    for (const raw of rawItems) {
      const id = String(raw.productId || '');
      const qty = parsePositiveInt(raw.quantity, 1);
      const product = byId.get(id);
      if (!product) continue;
      if (product.stock < qty) {
        return res.status(400).json({ success: false, message: `Not enough stock for ${product.name}` });
      }
      items.push({
        productId: product._id,
        name: product.name,
        quantity: qty,
        unitPrice: product.price,
        lineTotal: product.price * qty,
      });
    }
    if (!items.length) return res.status(400).json({ success: false, message: 'No valid cart items found' });

    const subtotal = items.reduce((acc, item) => acc + item.lineTotal, 0);
    const gst = Number((subtotal * GST_RATE).toFixed(2));
    const deliveryCharge = DELIVERY_CHARGE;
    const handlingCharge = HANDLING_CHARGE;
    const grandTotal = Number((subtotal + gst + deliveryCharge + handlingCharge).toFixed(2));

    for (const item of items) {
      await MarketplaceProduct.updateOne(
        { _id: item.productId, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity } }
      );
    }

    const order = await MarketplaceOrder.create({
      buyerId: req.user._id,
      items,
      subtotal,
      gst,
      deliveryCharge,
      handlingCharge,
      grandTotal,
      paymentMethod: String(req.body?.paymentMethod || 'UPI/Card'),
      paymentStatus: 'paid',
    });

    return res.status(201).json({ success: true, order });
  } catch {
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

module.exports = {
  listProducts,
  createProduct,
  listProductsForAdminReview,
  reviewProduct,
  computeCart,
  checkout,
};
