/**
 * Configurable Carbon Estimation Service for Second-Hand Electronic Components.
 *
 * IMPORTANT DISCLAIMER:
 * These calculations provide approximate, illustrative estimates based on
 * configurable category-level emission factors (in kgCO2e per unit). They are NOT
 * scientifically verified Life Cycle Assessment (LCA) measurements and should be
 * presented to users as directional sustainability estimates only.
 */

// Default illustrative embodied carbon factors (kgCO2e per newly manufactured unit).
// Can be overridden via CARBON_EMISSION_FACTORS_JSON in server/.env or passed per call.
export const DEFAULT_CATEGORY_EMISSION_FACTORS = {
  'development boards': 12.0,
  arduino: 9.5,
  microcontrollers: 8.5,
  'single-board computers': 22.0,
  sensors: 2.8,
  actuators: 4.5,
  motors: 6.0,
  'power modules': 5.0,
  displays: 7.5,
  resistors: 0.15,
  capacitors: 0.2,
  breadboards: 1.5,
  'cables & connectors': 0.8,
  tools: 10.0,
  default: 4.0,
};

// Default fraction of new-manufacturing footprint attributed to reuse overhead
// (local campus handoff, basic inspection/cleaning, packaging reuse).
export const DEFAULT_REUSE_OVERHEAD_RATIO = 0.12;

// Multiplier representing the fraction of a new product's lifecycle displaced by reuse,
// adjusted by remaining physical condition.
export const DEFAULT_CONDITION_RETENTION_FACTORS = {
  Excellent: 0.95,
  Good: 0.85,
  Fair: 0.7,
};

const roundToTwo = (value) => Math.round((value + Number.EPSILON) * 100) / 100;

/**
 * Loads optional factor overrides from environment variables safely.
 */
const getConfiguredFactors = () => {
  let envCategoryFactors = {};
  const rawJson = process.env.CARBON_EMISSION_FACTORS_JSON?.trim();

  if (rawJson) {
    try {
      const parsed = JSON.parse(rawJson);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        envCategoryFactors = Object.fromEntries(
          Object.entries(parsed)
            .filter(([, v]) => typeof v === 'number' && Number.isFinite(v) && v > 0)
            .map(([k, v]) => [k.trim().toLowerCase(), v])
        );
      }
    } catch {
      console.warn('[CarbonService] Invalid CARBON_EMISSION_FACTORS_JSON; using defaults.');
    }
  }

  const parsedRatio = Number(process.env.CARBON_REUSE_OVERHEAD_RATIO);
  const reuseOverheadRatio =
    Number.isFinite(parsedRatio) && parsedRatio >= 0 && parsedRatio < 1
      ? parsedRatio
      : DEFAULT_REUSE_OVERHEAD_RATIO;

  return {
    categoryFactors: {
      ...DEFAULT_CATEGORY_EMISSION_FACTORS,
      ...envCategoryFactors,
    },
    reuseOverheadRatio,
    conditionRetentionFactors: { ...DEFAULT_CONDITION_RETENTION_FACTORS },
  };
};

/**
 * Resolves the category emission factor using exact or partial normalized matching.
 */
const resolveCategoryFactor = (category, categoryFactors) => {
  const normalized = typeof category === 'string' ? category.trim().toLowerCase() : '';
  if (!normalized) {
    return { factorKey: 'default', factorKg: categoryFactors.default };
  }

  if (Object.prototype.hasOwnProperty.call(categoryFactors, normalized)) {
    return { factorKey: normalized, factorKg: categoryFactors[normalized] };
  }

  const partialMatch = Object.keys(categoryFactors).find(
    (key) => key !== 'default' && (normalized.includes(key) || key.includes(normalized))
  );

  if (partialMatch) {
    return { factorKey: partialMatch, factorKg: categoryFactors[partialMatch] };
  }

  return { factorKey: 'default', factorKg: categoryFactors.default };
};

/**
 * Estimates carbon footprint metrics for reusing an electronic component listing.
 *
 * @param {Object} productInput
 * @param {string} [productInput.category] - Component category
 * @param {string} [productInput.condition='Good'] - Excellent, Good, or Fair
 * @param {number} [productInput.quantity=1] - Number of units
 * @param {Object} [configOverrides] - Optional runtime overrides for factors/ratios
 * @returns {Object} Carbon footprint estimate in kgCO2e
 */
export const estimateCarbonImpact = (productInput = {}, configOverrides = {}) => {
  const baseConfig = getConfiguredFactors();
  const categoryFactors = {
    ...baseConfig.categoryFactors,
    ...(configOverrides.categoryFactors || {}),
  };
  const reuseOverheadRatio =
    typeof configOverrides.reuseOverheadRatio === 'number' &&
    configOverrides.reuseOverheadRatio >= 0 &&
    configOverrides.reuseOverheadRatio < 1
      ? configOverrides.reuseOverheadRatio
      : baseConfig.reuseOverheadRatio;
  const conditionRetentionFactors = {
    ...baseConfig.conditionRetentionFactors,
    ...(configOverrides.conditionRetentionFactors || {}),
  };

  const quantity =
    Number.isInteger(productInput.quantity) && productInput.quantity >= 1
      ? productInput.quantity
      : 1;
  const condition = productInput.condition || 'Good';

  const { factorKey, factorKg } = resolveCategoryFactor(productInput.category, categoryFactors);
  const retentionFactor = conditionRetentionFactors[condition] ?? conditionRetentionFactors.Good;

  const estimatedNewProductFootprint = roundToTwo(factorKg * quantity);
  const estimatedReuseFootprint = roundToTwo(estimatedNewProductFootprint * reuseOverheadRatio);
  const estimatedCarbonSaved = roundToTwo(
    Math.max(0, estimatedNewProductFootprint * retentionFactor - estimatedReuseFootprint)
  );

  return {
    estimatedNewProductFootprint,
    estimatedReuseFootprint,
    estimatedCarbonSaved,
    unit: 'kgCO2e',
    assumptions: {
      matchedCategoryFactor: factorKey,
      emissionFactorPerUnitKg: factorKg,
      quantity,
      condition,
      conditionRetentionFactor: retentionFactor,
      reuseOverheadRatio,
      note: 'Approximate directional estimate using configurable category emission factors; not a scientifically verified LCA measurement.',
    },
  };
};
