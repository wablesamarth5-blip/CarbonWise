import mongoose from 'mongoose';

const carbonImpactSchema = new mongoose.Schema(
  {
    transactionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PurchaseRequest',
      required: [true, 'Transaction ID is required'],
      unique: true,
    },
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: [true, 'Product ID is required'],
      index: true,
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
    estimatedCarbonSaved: {
      type: Number,
      required: true,
      min: [0, 'Estimated carbon saved cannot be negative'],
    },
    buyerCarbonCredit: {
      type: Number,
      required: true,
      min: [0, 'Buyer carbon credit cannot be negative'],
    },
    sellerReuseContribution: {
      type: Number,
      required: true,
      min: [0, 'Seller reuse contribution cannot be negative'],
    },
    unit: {
      type: String,
      default: 'kgCO2e',
    },
    recordedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

const CarbonImpact = mongoose.model('CarbonImpact', carbonImpactSchema);

export default CarbonImpact;
