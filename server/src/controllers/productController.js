import mongoose from 'mongoose';
import Product, { PRODUCT_CONDITIONS, PRODUCT_STATUSES } from '../models/Product.js';
import { AppError } from '../middleware/errorHandler.js';
import { assertResourceOwner } from '../middleware/authMiddleware.js';
import { estimateCarbonImpact } from '../services/carbonService.js';

const PUBLIC_SELLER_FIELDS = 'name collegeName profileImage role createdAt';

const ALLOWED_PRODUCT_FIELDS = [
  'title',
  'description',
  'category',
  'brand',
  'condition',
  'price',
  'originalPrice',
  'quantity',
  'imageUrl',
  'location',
];

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const ensureValidObjectId = (id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(400, 'Invalid product ID format');
  }
};

const parsePositiveNumber = (value, fieldLabel) => {
  const num = Number(value);
  if (typeof value === 'boolean' || value === '' || !Number.isFinite(num) || num <= 0) {
    throw new AppError(400, `${fieldLabel} must be a positive number greater than 0`);
  }
  return num;
};

const parsePositiveInt = (value, fieldLabel) => {
  const num = Number(value);
  if (!Number.isInteger(num) || num < 1) {
    throw new AppError(400, `${fieldLabel} must be an integer of at least 1`);
  }
  return num;
};

const normalizeEnumValue = (value, allowedValues, fieldLabel) => {
  if (typeof value !== 'string') {
    throw new AppError(400, `${fieldLabel} must be one of: ${allowedValues.join(', ')}`);
  }
  const match = allowedValues.find((v) => v.toLowerCase() === value.trim().toLowerCase());
  if (!match) {
    throw new AppError(400, `${fieldLabel} must be one of: ${allowedValues.join(', ')}`);
  }
  return match;
};

/**
 * Extracts and validates whitelisted product fields for create and partial update flows.
 * Never accepts sellerId or status overrides from request body.
 */
const extractProductPayload = (body, { isUpdate = false } = {}) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new AppError(400, 'Request body must be a JSON object');
  }

  const payload = {};

  for (const field of ALLOWED_PRODUCT_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(body, field) && body[field] !== undefined) {
      payload[field] = body[field];
    }
  }

  if (isUpdate && Object.keys(payload).length === 0) {
    throw new AppError(400, 'No valid fields provided for update');
  }

  if (!isUpdate) {
    if (typeof payload.title !== 'string' || !payload.title.trim()) {
      throw new AppError(400, 'Product title is required');
    }
    if (typeof payload.category !== 'string' || !payload.category.trim()) {
      throw new AppError(400, 'Product category is required');
    }
    if (payload.price === undefined || payload.price === null || payload.price === '') {
      throw new AppError(400, 'Product price is required');
    }
  }

  if (Object.prototype.hasOwnProperty.call(payload, 'price')) {
    payload.price = parsePositiveNumber(payload.price, 'Price');
  }

  if (Object.prototype.hasOwnProperty.call(payload, 'originalPrice')) {
    if (payload.originalPrice === null || payload.originalPrice === '') {
      payload.originalPrice = undefined;
    } else {
      payload.originalPrice = parsePositiveNumber(payload.originalPrice, 'Original price');
    }
  }

  if (Object.prototype.hasOwnProperty.call(payload, 'quantity')) {
    payload.quantity = parsePositiveInt(payload.quantity, 'Quantity');
  }

  if (Object.prototype.hasOwnProperty.call(payload, 'condition')) {
    payload.condition = normalizeEnumValue(payload.condition, PRODUCT_CONDITIONS, 'Condition');
  }

  return payload;
};

/**
 * Formats a Mongoose Product document with public seller info and carbon estimate.
 * Never includes private seller contact details (email/phone).
 */
export const formatProductResponse = (productDoc) => {
  const product = productDoc.toObject ? productDoc.toObject() : productDoc;

  let seller = null;
  let sellerIdStr = null;

  if (product.sellerId && typeof product.sellerId === 'object' && product.sellerId._id) {
    sellerIdStr = product.sellerId._id.toString();
    seller = {
      id: sellerIdStr,
      name: product.sellerId.name,
      collegeName: product.sellerId.collegeName,
      profileImage: product.sellerId.profileImage || '',
      role: product.sellerId.role,
    };
  } else if (product.sellerId) {
    sellerIdStr = product.sellerId.toString();
  }

  return {
    ...product,
    sellerId: sellerIdStr,
    sellerName: seller?.name || product.sellerName || '',
    seller,
    carbonEstimate: estimateCarbonImpact({
      category: product.category,
      condition: product.condition,
      quantity: product.quantity,
    }),
  };
};

/**
 * POST /api/products
 * Creates a new second-hand listing owned by the authenticated student.
 */
export const createProduct = async (req, res, next) => {
  try {
    const payload = extractProductPayload(req.body, { isUpdate: false });

    const product = await Product.create({
      ...payload,
      sellerId: req.user._id,
      sellerName: req.user.name,
      status: 'Available',
    });

    await product.populate('sellerId', PUBLIC_SELLER_FIELDS);

    res.status(201).json({
      success: true,
      data: formatProductResponse(product),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/products
 * Publicly lists products with search, filters, and pagination (no private seller contacts).
 */
export const getAllProducts = async (req, res, next) => {
  try {
    const {
      category,
      search,
      minPrice,
      maxPrice,
      condition,
      status,
      page = '1',
      limit = '12',
    } = req.query;

    const filter = {};

    if (typeof category === 'string' && category.trim()) {
      filter.category = new RegExp(`^${escapeRegex(category.trim())}$`, 'i');
    }

    if (typeof condition === 'string' && condition.trim()) {
      filter.condition = normalizeEnumValue(condition, PRODUCT_CONDITIONS, 'Condition');
    }

    if (typeof status === 'string' && status.trim()) {
      filter.status = normalizeEnumValue(status, PRODUCT_STATUSES, 'Status');
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.price = {};
      if (minPrice !== undefined && minPrice !== '') {
        const min = Number(minPrice);
        if (!Number.isFinite(min) || min < 0) {
          throw new AppError(400, 'minPrice must be a non-negative number');
        }
        filter.price.$gte = min;
      }
      if (maxPrice !== undefined && maxPrice !== '') {
        const max = Number(maxPrice);
        if (!Number.isFinite(max) || max < 0) {
          throw new AppError(400, 'maxPrice must be a non-negative number');
        }
        filter.price.$lte = max;
      }
      if (
        filter.price.$gte !== undefined &&
        filter.price.$lte !== undefined &&
        filter.price.$gte > filter.price.$lte
      ) {
        throw new AppError(400, 'minPrice cannot be greater than maxPrice');
      }
      if (Object.keys(filter.price).length === 0) {
        delete filter.price;
      }
    }

    if (typeof search === 'string' && search.trim()) {
      const searchRegex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [
        { title: searchRegex },
        { description: searchRegex },
        { brand: searchRegex },
        { category: searchRegex },
      ];
    }

    const parsedPage = parsePositiveInt(page, 'page');
    const parsedLimit = Math.min(parsePositiveInt(limit, 'limit'), 100);
    const skip = (parsedPage - 1) * parsedLimit;

    const [products, total] = await Promise.all([
      Product.find(filter)
        .populate('sellerId', PUBLIC_SELLER_FIELDS)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parsedLimit),
      Product.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(total / parsedLimit) || 1;

    res.status(200).json({
      success: true,
      data: products.map(formatProductResponse),
      pagination: {
        total,
        page: parsedPage,
        limit: parsedLimit,
        totalPages,
        hasNextPage: parsedPage < totalPages,
        hasPrevPage: parsedPage > 1,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/products/my-listings
 * Lists all products created by the currently authenticated student.
 */
export const getMyListings = async (req, res, next) => {
  try {
    const products = await Product.find({ sellerId: req.user._id })
      .populate('sellerId', PUBLIC_SELLER_FIELDS)
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: products.map(formatProductResponse),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/products/:id
 * Fetches a single product with public seller profile and carbon estimate.
 */
export const getProductById = async (req, res, next) => {
  try {
    const { id } = req.params;
    ensureValidObjectId(id);

    const product = await Product.findById(id).populate('sellerId', PUBLIC_SELLER_FIELDS);
    if (!product) {
      throw new AppError(404, 'Product not found');
    }

    res.status(200).json({
      success: true,
      data: formatProductResponse(product),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/products/:id
 * Updates a product owned by the authenticated student.
 */
export const updateProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    ensureValidObjectId(id);

    const existingProduct = await Product.findById(id);
    if (!existingProduct) {
      throw new AppError(404, 'Product not found');
    }

    assertResourceOwner(existingProduct.sellerId, req.user, 'edit this listing');

    if (existingProduct.status === 'Sold') {
      throw new AppError(409, 'Sold listings cannot be modified');
    }

    const updates = extractProductPayload(req.body, { isUpdate: true });

    const product = await Product.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    }).populate('sellerId', PUBLIC_SELLER_FIELDS);

    res.status(200).json({
      success: true,
      data: formatProductResponse(product),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/products/:id
 * Deletes a product owned by the authenticated student (blocked if Reserved).
 */
export const deleteProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    ensureValidObjectId(id);

    const existingProduct = await Product.findById(id);
    if (!existingProduct) {
      throw new AppError(404, 'Product not found');
    }

    assertResourceOwner(existingProduct.sellerId, req.user, 'delete this listing');

    if (existingProduct.status === 'Reserved') {
      throw new AppError(
        409,
        'Cannot delete a reserved listing with an accepted purchase request'
      );
    }

    await Product.findByIdAndDelete(id);

    res.status(200).json({
      success: true,
      message: 'Product deleted successfully',
      data: { id: existingProduct._id },
    });
  } catch (error) {
    next(error);
  }
};
