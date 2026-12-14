import mongoose from 'mongoose';

export const PRODUCT_CONDITIONS = ['Excellent', 'Good', 'Fair'];
export const PRODUCT_STATUSES = ['Available', 'Reserved', 'Sold'];

const productSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Product title is required'],
      trim: true,
      minlength: [2, 'Title must be at least 2 characters'],
      maxlength: [120, 'Title cannot exceed 120 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
      default: '',
    },
    category: {
      type: String,
      required: [true, 'Product category is required'],
      trim: true,
      minlength: [2, 'Category must be at least 2 characters'],
      maxlength: [60, 'Category cannot exceed 60 characters'],
    },
    brand: {
      type: String,
      trim: true,
      maxlength: [60, 'Brand cannot exceed 60 characters'],
      default: '',
    },
    condition: {
      type: String,
      enum: {
        values: PRODUCT_CONDITIONS,
        message: `Condition must be one of: ${PRODUCT_CONDITIONS.join(', ')}`,
      },
      default: 'Good',
    },
    price: {
      type: Number,
      required: [true, 'Product price is required'],
      validate: {
        validator: (value) => typeof value === 'number' && Number.isFinite(value) && value > 0,
        message: 'Price must be a positive number greater than 0',
      },
    },
    originalPrice: {
      type: Number,
      validate: {
        validator: (value) =>
          value === undefined ||
          value === null ||
          (typeof value === 'number' && Number.isFinite(value) && value > 0),
        message: 'Original price must be a positive number greater than 0',
      },
    },
    quantity: {
      type: Number,
      default: 1,
      validate: {
        validator: (value) => Number.isInteger(value) && value >= 1,
        message: 'Quantity must be an integer of at least 1',
      },
    },
    imageUrl: {
      type: String,
      trim: true,
      default: '',
      validate: {
        validator: (value) => !value || /^https?:\/\/.+/i.test(value),
        message: 'Image URL must start with http:// or https://',
      },
    },
    sellerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Seller account is required'],
      index: true,
    },
    sellerName: {
      type: String,
      trim: true,
      maxlength: [100, 'Seller name cannot exceed 100 characters'],
      default: '',
    },
    location: {
      type: String,
      trim: true,
      maxlength: [120, 'Location cannot exceed 120 characters'],
      default: '',
    },
    status: {
      type: String,
      enum: {
        values: PRODUCT_STATUSES,
        message: `Status must be one of: ${PRODUCT_STATUSES.join(', ')}`,
      },
      default: 'Available',
    },
  },
  {
    timestamps: true,
  }
);

productSchema.index({ category: 1, condition: 1, status: 1, price: 1 });
productSchema.index({ createdAt: -1 });

const Product = mongoose.model('Product', productSchema);

export default Product;
