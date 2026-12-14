import Product from '../models/Product.js';
import { estimateCarbonImpact } from './carbonService.js';

const MAX_CONTEXT_PRODUCTS = 5;
const MAX_KEYWORDS = 6;

const STOP_WORDS = new Set([
  'a',
  'an',
  'and',
  'any',
  'are',
  'as',
  'at',
  'available',
  'be',
  'buy',
  'buying',
  'can',
  'compare',
  'cost',
  'do',
  'does',
  'electronic',
  'electronics',
  'find',
  'for',
  'from',
  'get',
  'good',
  'have',
  'help',
  'here',
  'how',
  'i',
  'if',
  'in',
  'is',
  'it',
  'list',
  'many',
  'me',
  'much',
  'my',
  'need',
  'new',
  'of',
  'on',
  'or',
  'price',
  'project',
  'purchase',
  'recommend',
  'reuse',
  'second',
  'secondhand',
  'should',
  'show',
  'some',
  'stock',
  'tell',
  'the',
  'there',
  'this',
  'to',
  'used',
  'vs',
  'want',
  'what',
  'which',
  'with',
  'worth',
]);

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Extracts normalized search terms from a user query, stripping simple plural suffixes.
 */
export const extractSearchKeywords = (message) => {
  if (typeof message !== 'string') return [];

  const tokens = message
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .map((word) => word.trim())
    .filter((word) => word.length >= 2 && !STOP_WORDS.has(word));

  const expanded = [];
  for (const token of tokens) {
    expanded.push(token);
    if (token.length > 4 && token.endsWith('s')) {
      expanded.push(token.slice(0, -1));
    }
  }

  return Array.from(new Set(expanded)).slice(0, MAX_KEYWORDS);
};

/**
 * Searches MongoDB for available products relevant to the user's message and returns
 * sanitized, seller-free product records with indicative carbon estimates.
 *
 * @param {string} message - User prompt
 * @param {number} [limit=5] - Maximum number of context products to retrieve
 * @returns {Promise<Array<Object>>}
 */
export const retrieveRelevantProductContext = async (
  message,
  limit = MAX_CONTEXT_PRODUCTS
) => {
  const keywords = extractSearchKeywords(message);
  if (keywords.length === 0) {
    return [];
  }

  const keywordRegexes = keywords.map((kw) => new RegExp(escapeRegex(kw), 'i'));

  // Select only non-sensitive product fields; explicitly omit sellerName and location.
  const products = await Product.find({
    status: 'Available',
    $or: [
      { title: { $in: keywordRegexes } },
      { category: { $in: keywordRegexes } },
      { brand: { $in: keywordRegexes } },
    ],
  })
    .select('title category condition price quantity')
    .sort({ createdAt: -1 })
    .limit(Math.min(limit, MAX_CONTEXT_PRODUCTS))
    .lean();

  return products.map((product) => {
    const carbon = estimateCarbonImpact({
      category: product.category,
      condition: product.condition,
      quantity: product.quantity,
    });

    return {
      id: product._id.toString(),
      title: product.title,
      category: product.category,
      condition: product.condition,
      price: product.price,
      carbonEstimate: {
        estimatedNewProductFootprint: carbon.estimatedNewProductFootprint,
        estimatedReuseFootprint: carbon.estimatedReuseFootprint,
        estimatedCarbonSaved: carbon.estimatedCarbonSaved,
        unit: carbon.unit,
      },
    };
  });
};
