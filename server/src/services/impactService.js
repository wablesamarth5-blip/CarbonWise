import CarbonImpact from '../models/CarbonImpact.js';
import { estimateCarbonImpact } from './carbonService.js';

export const CARBON_DISCLAIMER =
  'Carbon savings are indicative estimates derived from configurable category emission factors in carbonService.js, not scientifically verified product-specific lifecycle assessments.';

/**
 * Idempotently records a CarbonImpact ledger entry for a Completed transaction.
 * Guarantees the same transactionId can never award carbon credits twice.
 *
 * @param {Object} params
 * @param {Object} params.transaction - Completed PurchaseRequest document
 * @param {Object} params.product - Sold Product document
 * @returns {Promise<Object>} CarbonImpact document
 */
export const recordCompletedTransactionImpact = async ({ transaction, product }) => {
  const estimate = estimateCarbonImpact({
    category: product.category,
    condition: product.condition,
    quantity: product.quantity,
  });

  const savedKg = estimate.estimatedCarbonSaved;

  // Atomic upsert with $setOnInsert prevents duplicate credits under concurrent calls
  const impact = await CarbonImpact.findOneAndUpdate(
    { transactionId: transaction._id },
    {
      $setOnInsert: {
        transactionId: transaction._id,
        productId: product._id,
        buyerId: transaction.buyerId,
        sellerId: transaction.sellerId,
        estimatedCarbonSaved: savedKg,
        buyerCarbonCredit: savedKg,
        sellerReuseContribution: savedKg,
        unit: estimate.unit,
        recordedAt: transaction.completedAt || new Date(),
      },
    },
    {
      upsert: true,
      new: true,
    }
  );

  return impact;
};
