import mongoose from 'mongoose';

export const TRANSACTION_STATUSES = [
  'Pending',
  'Accepted',
  'Rejected',
  'Completed',
  'Cancelled',
];

const purchaseRequestSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: [true, 'Product ID is required'],
    },
    buyerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Buyer ID is required'],
      index: true,
    },
    sellerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Seller ID is required'],
      index: true,
    },
    offeredPrice: {
      type: Number,
      required: [true, 'Offered price is required'],
      validate: {
        validator: (value) => typeof value === 'number' && Number.isFinite(value) && value > 0,
        message: 'Offered price must be a positive number greater than 0',
      },
    },
    agreedPrice: {
      type: Number,
      validate: {
        validator: (value) =>
          value === undefined ||
          value === null ||
          (typeof value === 'number' && Number.isFinite(value) && value > 0),
        message: 'Agreed price must be a positive number greater than 0',
      },
    },
    message: {
      type: String,
      trim: true,
      maxlength: [500, 'Request message cannot exceed 500 characters'],
      default: '',
    },
    status: {
      type: String,
      enum: {
        values: TRANSACTION_STATUSES,
        message: `Status must be one of: ${TRANSACTION_STATUSES.join(', ')}`,
      },
      default: 'Pending',
      index: true,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent multiple conflicting Accepted purchases for the same product
purchaseRequestSchema.index(
  { productId: 1 },
  { unique: true, partialFilterExpression: { status: 'Accepted' } }
);

// Prevent duplicate active Pending/Accepted requests from the same buyer on the same product
purchaseRequestSchema.index(
  { productId: 1, buyerId: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ['Pending', 'Accepted'] } },
  }
);

const PurchaseRequest = mongoose.model('PurchaseRequest', purchaseRequestSchema);

export default PurchaseRequest;
