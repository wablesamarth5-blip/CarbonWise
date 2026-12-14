import CarbonImpact from '../models/CarbonImpact.js';
import Product from '../models/Product.js';
import PurchaseRequest from '../models/PurchaseRequest.js';
import { CARBON_DISCLAIMER } from '../services/impactService.js';

const roundToTwo = (value) => Math.round((value + Number.EPSILON) * 100) / 100;

/**
 * GET /api/impact/platform
 * Returns platform-wide verified-transaction carbon savings (counted once per completed transaction)
 * alongside live listing counts.
 */
export const getPlatformImpact = async (req, res, next) => {
  try {
    const [impactAgg, availableProductsCount, totalListingsCount, distinctCategories] =
      await Promise.all([
        CarbonImpact.aggregate([
          {
            $group: {
              _id: null,
              totalEstimatedCarbonSaved: { $sum: '$estimatedCarbonSaved' },
              completedTransactionsCount: { $sum: 1 },
            },
          },
        ]),
        Product.countDocuments({ status: 'Available' }),
        Product.countDocuments({}),
        Product.distinct('category'),
      ]);

    const summary = impactAgg[0] || {
      totalEstimatedCarbonSaved: 0,
      completedTransactionsCount: 0,
    };

    res.status(200).json({
      success: true,
      data: {
        platformEstimatedCarbonSaved: roundToTwo(summary.totalEstimatedCarbonSaved),
        completedTransactionsCount: summary.completedTransactionsCount,
        availableProductsCount,
        totalListingsCount,
        categoriesCount: distinctCategories.length,
        unit: 'kgCO2e',
        disclaimer: CARBON_DISCLAIMER,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/impact/my-dashboard
 * Returns personal buyer carbon savings, seller reuse contributions, transaction counts,
 * carbon impact history, and platform-wide impact summary for the authenticated student.
 */
export const getMyDashboardImpact = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const [
      buyerImpacts,
      sellerImpacts,
      platformAgg,
      myListingsCount,
      availableListingsCount,
      pendingIncomingRequestsCount,
      pendingOutgoingRequestsCount,
    ] = await Promise.all([
      CarbonImpact.find({ buyerId: userId })
        .populate('productId', 'title category condition price')
        .sort({ recordedAt: -1 }),
      CarbonImpact.find({ sellerId: userId })
        .populate('productId', 'title category condition price')
        .sort({ recordedAt: -1 }),
      CarbonImpact.aggregate([
        {
          $group: {
            _id: null,
            totalEstimatedCarbonSaved: { $sum: '$estimatedCarbonSaved' },
            completedTransactionsCount: { $sum: 1 },
          },
        },
      ]),
      Product.countDocuments({ sellerId: userId }),
      Product.countDocuments({ sellerId: userId, status: 'Available' }),
      PurchaseRequest.countDocuments({ sellerId: userId, status: 'Pending' }),
      PurchaseRequest.countDocuments({ buyerId: userId, status: 'Pending' }),
    ]);

    const buyerCarbonSavings = roundToTwo(
      buyerImpacts.reduce((sum, entry) => sum + (entry.buyerCarbonCredit || 0), 0)
    );
    const sellerReuseContribution = roundToTwo(
      sellerImpacts.reduce((sum, entry) => sum + (entry.sellerReuseContribution || 0), 0)
    );

    const impactHistory = [
      ...buyerImpacts.map((entry) => ({
        id: `${entry._id.toString()}-buyer`,
        ledgerId: entry._id.toString(),
        transactionId: entry.transactionId.toString(),
        role: 'buyer',
        product: entry.productId
          ? {
              id: entry.productId._id?.toString(),
              title: entry.productId.title,
              category: entry.productId.category,
              condition: entry.productId.condition,
              price: entry.productId.price,
            }
          : null,
        carbonAmount: entry.buyerCarbonCredit,
        unit: entry.unit,
        recordedAt: entry.recordedAt,
      })),
      ...sellerImpacts.map((entry) => ({
        id: `${entry._id.toString()}-seller`,
        ledgerId: entry._id.toString(),
        transactionId: entry.transactionId.toString(),
        role: 'seller',
        product: entry.productId
          ? {
              id: entry.productId._id?.toString(),
              title: entry.productId.title,
              category: entry.productId.category,
              condition: entry.productId.condition,
              price: entry.productId.price,
            }
          : null,
        carbonAmount: entry.sellerReuseContribution,
        unit: entry.unit,
        recordedAt: entry.recordedAt,
      })),
    ].sort((a, b) => new Date(b.recordedAt) - new Date(a.recordedAt));

    const platformSummary = platformAgg[0] || {
      totalEstimatedCarbonSaved: 0,
      completedTransactionsCount: 0,
    };

    res.status(200).json({
      success: true,
      data: {
        buyerCarbonSavings,
        sellerReuseContribution,
        completedPurchasesCount: buyerImpacts.length,
        completedSalesCount: sellerImpacts.length,
        myListingsCount,
        availableListingsCount,
        pendingIncomingRequestsCount,
        pendingOutgoingRequestsCount,
        impactHistory,
        platformEstimatedCarbonSaved: roundToTwo(platformSummary.totalEstimatedCarbonSaved),
        platformCompletedTransactionsCount: platformSummary.completedTransactionsCount,
        unit: 'kgCO2e',
        disclaimer: CARBON_DISCLAIMER,
      },
    });
  } catch (error) {
    next(error);
  }
};
