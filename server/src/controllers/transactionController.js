import mongoose from 'mongoose';
import CarbonImpact from '../models/CarbonImpact.js';
import Product from '../models/Product.js';
import PurchaseRequest from '../models/PurchaseRequest.js';
import { AppError } from '../middleware/errorHandler.js';
import { estimateCarbonImpact } from '../services/carbonService.js';
import {
  CARBON_DISCLAIMER,
  recordCompletedTransactionImpact,
} from '../services/impactService.js';

const PARTICIPANT_FIELDS = 'name email phone collegeName profileImage role';
const PRODUCT_FIELDS = 'title category brand condition price originalPrice quantity imageUrl status location';

const ensureValidObjectId = (id, label = 'ID') => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(400, `Invalid ${label} format`);
  }
};

/**
 * Formats a participant user object, revealing private contact info (email, phone)
 * ONLY when the transaction status is Accepted or Completed.
 */
const formatParticipant = (userDoc, revealContact) => {
  if (!userDoc) return null;
  const id = userDoc._id ? userDoc._id.toString() : userDoc.toString();
  if (!userDoc.name) return { id };

  const base = {
    id,
    name: userDoc.name,
    collegeName: userDoc.collegeName || '',
    profileImage: userDoc.profileImage || '',
  };

  if (revealContact) {
    base.email = userDoc.email;
    base.phone = userDoc.phone;
  }

  return base;
};

/**
 * Formats a PurchaseRequest for an authorized participant (buyer or seller).
 */
const formatTransaction = (txDoc, impactDoc = null) => {
  const tx = txDoc.toObject ? txDoc.toObject() : txDoc;
  const revealContact = tx.status === 'Accepted' || tx.status === 'Completed';

  const productObj =
    tx.productId && typeof tx.productId === 'object' && tx.productId._id
      ? {
          id: tx.productId._id.toString(),
          title: tx.productId.title,
          category: tx.productId.category,
          brand: tx.productId.brand || '',
          condition: tx.productId.condition,
          price: tx.productId.price,
          originalPrice: tx.productId.originalPrice,
          quantity: tx.productId.quantity,
          imageUrl: tx.productId.imageUrl || '',
          status: tx.productId.status,
          location: revealContact ? tx.productId.location || '' : undefined,
          carbonEstimate: estimateCarbonImpact({
            category: tx.productId.category,
            condition: tx.productId.condition,
            quantity: tx.productId.quantity,
          }),
        }
      : { id: tx.productId?.toString() };

  return {
    id: tx._id.toString(),
    productId: productObj.id,
    product: productObj,
    buyerId: tx.buyerId?._id ? tx.buyerId._id.toString() : tx.buyerId?.toString(),
    sellerId: tx.sellerId?._id ? tx.sellerId._id.toString() : tx.sellerId?.toString(),
    buyer: formatParticipant(tx.buyerId, revealContact),
    seller: formatParticipant(tx.sellerId, revealContact),
    offeredPrice: tx.offeredPrice,
    agreedPrice: tx.agreedPrice ?? null,
    message: tx.message || '',
    status: tx.status,
    contactUnlocked: revealContact,
    handoverNote:
      'No online payment is processed here. Students arrange payment and physical campus handover directly.',
    completedAt: tx.completedAt,
    createdAt: tx.createdAt,
    updatedAt: tx.updatedAt,
    carbonImpact: impactDoc
      ? {
          id: impactDoc._id.toString(),
          estimatedCarbonSaved: impactDoc.estimatedCarbonSaved,
          buyerCarbonCredit: impactDoc.buyerCarbonCredit,
          sellerReuseContribution: impactDoc.sellerReuseContribution,
          unit: impactDoc.unit,
          recordedAt: impactDoc.recordedAt,
          disclaimer: CARBON_DISCLAIMER,
        }
      : null,
  };
};

const populateTransactionQuery = (query) =>
  query.populate('productId', PRODUCT_FIELDS).populate('buyerId', PARTICIPANT_FIELDS).populate('sellerId', PARTICIPANT_FIELDS);

/**
 * POST /api/transactions/request/:productId
 * Buyer submits a purchase request for an Available listing.
 */
export const createPurchaseRequest = async (req, res, next) => {
  try {
    const { productId } = req.params;
    ensureValidObjectId(productId, 'product ID');

    const product = await Product.findById(productId);
    if (!product) {
      throw new AppError(404, 'Product listing not found');
    }

    if (!product.sellerId) {
      throw new AppError(409, 'This listing does not have an assigned seller account');
    }

    if (product.sellerId.toString() === req.user._id.toString()) {
      throw new AppError(400, 'You cannot request to buy your own product listing');
    }

    if (product.status !== 'Available') {
      throw new AppError(
        409,
        `This listing is currently ${product.status} and cannot accept new purchase requests`
      );
    }

    let offeredPrice = product.price;
    if (req.body?.offeredPrice !== undefined && req.body.offeredPrice !== '') {
      const parsedOffer = Number(req.body.offeredPrice);
      if (!Number.isFinite(parsedOffer) || parsedOffer <= 0) {
        throw new AppError(400, 'Offered price must be a positive number greater than 0');
      }
      offeredPrice = parsedOffer;
    }

    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    if (message.length > 500) {
      throw new AppError(400, 'Request message cannot exceed 500 characters');
    }

    const existingActive = await PurchaseRequest.findOne({
      productId: product._id,
      buyerId: req.user._id,
      status: { $in: ['Pending', 'Accepted'] },
    });

    if (existingActive) {
      throw new AppError(
        409,
        'You already have an active purchase request for this product'
      );
    }

    const created = await PurchaseRequest.create({
      productId: product._id,
      buyerId: req.user._id,
      sellerId: product.sellerId,
      offeredPrice,
      message,
      status: 'Pending',
    });

    const populated = await populateTransactionQuery(PurchaseRequest.findById(created._id));

    res.status(201).json({
      success: true,
      data: formatTransaction(populated),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/transactions/my-purchases
 */
export const getMyPurchases = async (req, res, next) => {
  try {
    const transactions = await populateTransactionQuery(
      PurchaseRequest.find({ buyerId: req.user._id }).sort({ createdAt: -1 })
    );

    const completedIds = transactions
      .filter((t) => t.status === 'Completed')
      .map((t) => t._id);
    const impacts =
      completedIds.length > 0
        ? await CarbonImpact.find({ transactionId: { $in: completedIds } })
        : [];
    const impactMap = new Map(impacts.map((imp) => [imp.transactionId.toString(), imp]));

    res.status(200).json({
      success: true,
      data: transactions.map((tx) => formatTransaction(tx, impactMap.get(tx._id.toString()) || null)),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/transactions/my-sales
 */
export const getMySales = async (req, res, next) => {
  try {
    const transactions = await populateTransactionQuery(
      PurchaseRequest.find({ sellerId: req.user._id }).sort({ createdAt: -1 })
    );

    const completedIds = transactions
      .filter((t) => t.status === 'Completed')
      .map((t) => t._id);
    const impacts =
      completedIds.length > 0
        ? await CarbonImpact.find({ transactionId: { $in: completedIds } })
        : [];
    const impactMap = new Map(impacts.map((imp) => [imp.transactionId.toString(), imp]));

    res.status(200).json({
      success: true,
      data: transactions.map((tx) => formatTransaction(tx, impactMap.get(tx._id.toString()) || null)),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/transactions/:id
 * Accessible only by the buyer or seller involved in the transaction.
 */
export const getTransactionById = async (req, res, next) => {
  try {
    const { id } = req.params;
    ensureValidObjectId(id, 'transaction ID');

    const tx = await populateTransactionQuery(PurchaseRequest.findById(id));
    if (!tx) {
      throw new AppError(404, 'Transaction not found');
    }

    const userId = req.user._id.toString();
    const isBuyer = tx.buyerId?._id?.toString() === userId || tx.buyerId?.toString() === userId;
    const isSeller = tx.sellerId?._id?.toString() === userId || tx.sellerId?.toString() === userId;

    if (!isBuyer && !isSeller && req.user.role !== 'admin') {
      throw new AppError(403, 'You are not authorized to view this transaction');
    }

    const impact =
      tx.status === 'Completed' ? await CarbonImpact.findOne({ transactionId: tx._id }) : null;

    res.status(200).json({
      success: true,
      data: formatTransaction(tx, impact),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/transactions/:id/accept
 * Seller atomically reserves the product and accepts a Pending purchase request.
 */
export const acceptPurchaseRequest = async (req, res, next) => {
  try {
    const { id } = req.params;
    ensureValidObjectId(id, 'transaction ID');

    const tx = await PurchaseRequest.findById(id);
    if (!tx) {
      throw new AppError(404, 'Purchase request not found');
    }

    if (tx.sellerId.toString() !== req.user._id.toString()) {
      throw new AppError(403, 'Only the listing seller can accept this purchase request');
    }

    if (tx.status !== 'Pending') {
      throw new AppError(409, `Cannot accept a request that is already ${tx.status}`);
    }

    // Atomically reserve the product only if it is currently Available
    const reservedProduct = await Product.findOneAndUpdate(
      { _id: tx.productId, sellerId: req.user._id, status: 'Available' },
      { $set: { status: 'Reserved' } },
      { new: true }
    );

    if (!reservedProduct) {
      throw new AppError(
        409,
        'This product is already Reserved or Sold and cannot accept another request'
      );
    }

    // Atomically transition the purchase request from Pending -> Accepted
    const acceptedTx = await PurchaseRequest.findOneAndUpdate(
      { _id: id, sellerId: req.user._id, status: 'Pending' },
      { $set: { status: 'Accepted', agreedPrice: tx.offeredPrice } },
      { new: true }
    );

    if (!acceptedTx) {
      await Product.findByIdAndUpdate(tx.productId, { $set: { status: 'Available' } });
      throw new AppError(409, 'Purchase request status changed concurrently; please refresh');
    }

    const populated = await populateTransactionQuery(PurchaseRequest.findById(acceptedTx._id));

    res.status(200).json({
      success: true,
      message: 'Purchase request accepted. Contact details are now unlocked for both students.',
      data: formatTransaction(populated),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/transactions/:id/reject
 * Seller rejects a Pending purchase request.
 */
export const rejectPurchaseRequest = async (req, res, next) => {
  try {
    const { id } = req.params;
    ensureValidObjectId(id, 'transaction ID');

    const tx = await PurchaseRequest.findById(id);
    if (!tx) {
      throw new AppError(404, 'Purchase request not found');
    }

    if (tx.sellerId.toString() !== req.user._id.toString()) {
      throw new AppError(403, 'Only the listing seller can reject this purchase request');
    }

    const rejectedTx = await PurchaseRequest.findOneAndUpdate(
      { _id: id, sellerId: req.user._id, status: 'Pending' },
      { $set: { status: 'Rejected' } },
      { new: true }
    );

    if (!rejectedTx) {
      throw new AppError(409, `Cannot reject a request that is already ${tx.status}`);
    }

    const populated = await populateTransactionQuery(PurchaseRequest.findById(rejectedTx._id));

    res.status(200).json({
      success: true,
      data: formatTransaction(populated),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/transactions/:id/cancel
 * Buyer cancels their Pending (or Accepted, releasing product reservation) request.
 */
export const cancelPurchaseRequest = async (req, res, next) => {
  try {
    const { id } = req.params;
    ensureValidObjectId(id, 'transaction ID');

    const tx = await PurchaseRequest.findById(id);
    if (!tx) {
      throw new AppError(404, 'Purchase request not found');
    }

    if (tx.buyerId.toString() !== req.user._id.toString()) {
      throw new AppError(403, 'Only the buyer can cancel this purchase request');
    }

    if (tx.status !== 'Pending' && tx.status !== 'Accepted') {
      throw new AppError(409, `Cannot cancel a request that is already ${tx.status}`);
    }

    const previousStatus = tx.status;

    const cancelledTx = await PurchaseRequest.findOneAndUpdate(
      { _id: id, buyerId: req.user._id, status: previousStatus },
      { $set: { status: 'Cancelled' } },
      { new: true }
    );

    if (!cancelledTx) {
      throw new AppError(409, 'Purchase request status changed concurrently; please refresh');
    }

    // If an Accepted request is cancelled, release the product back to Available
    if (previousStatus === 'Accepted') {
      await Product.findOneAndUpdate(
        { _id: tx.productId, status: 'Reserved' },
        { $set: { status: 'Available' } }
      );
    }

    const populated = await populateTransactionQuery(PurchaseRequest.findById(cancelledTx._id));

    res.status(200).json({
      success: true,
      data: formatTransaction(populated),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/transactions/:id/complete
 * Marks an Accepted transaction Completed, marks Product Sold, and idempotently records CarbonImpact.
 */
export const completeTransaction = async (req, res, next) => {
  try {
    const { id } = req.params;
    ensureValidObjectId(id, 'transaction ID');

    const tx = await PurchaseRequest.findById(id);
    if (!tx) {
      throw new AppError(404, 'Transaction not found');
    }

    const userId = req.user._id.toString();
    const isParticipant =
      tx.buyerId.toString() === userId || tx.sellerId.toString() === userId;

    if (!isParticipant) {
      throw new AppError(403, 'Only the buyer or seller involved can complete this transaction');
    }

    if (tx.status !== 'Accepted') {
      throw new AppError(
        409,
        `Only an Accepted transaction can be completed (current status: ${tx.status})`
      );
    }

    const completedAt = new Date();
    const completedTx = await PurchaseRequest.findOneAndUpdate(
      { _id: id, status: 'Accepted' },
      {
        $set: {
          status: 'Completed',
          completedAt,
          agreedPrice: tx.agreedPrice || tx.offeredPrice,
        },
      },
      { new: true }
    );

    if (!completedTx) {
      throw new AppError(409, 'Transaction was already modified or completed');
    }

    const soldProduct = await Product.findOneAndUpdate(
      { _id: tx.productId, status: { $in: ['Reserved', 'Available'] } },
      { $set: { status: 'Sold' } },
      { new: true }
    );

    if (!soldProduct) {
      // Rollback transaction status to avoid inconsistent state
      await PurchaseRequest.findByIdAndUpdate(id, {
        $set: { status: 'Accepted', completedAt: null },
      });
      throw new AppError(409, 'Unable to mark product as Sold; transaction reverted');
    }

    // Reject any remaining Pending requests on the now-Sold listing
    await PurchaseRequest.updateMany(
      { productId: tx.productId, _id: { $ne: tx._id }, status: 'Pending' },
      { $set: { status: 'Rejected' } }
    );

    const impact = await recordCompletedTransactionImpact({
      transaction: completedTx,
      product: soldProduct,
    });

    const populated = await populateTransactionQuery(PurchaseRequest.findById(completedTx._id));

    res.status(200).json({
      success: true,
      message: 'Transaction completed! Product marked Sold and carbon credits recorded.',
      data: formatTransaction(populated, impact),
    });
  } catch (error) {
    next(error);
  }
};
