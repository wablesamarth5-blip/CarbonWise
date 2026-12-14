const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(
  /\/+$/,
  ''
);

/**
 * Custom error representing a structured backend API failure.
 */
export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request(path, options = {}) {
  const url = `${API_BASE_URL}${path}`;
  const config = {
    credentials: 'include',
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {}),
    },
  };

  let response;
  try {
    response = await fetch(url, config);
  } catch {
    throw new ApiError(
      'Unable to reach the CarbonWise server. Please verify the backend is running.',
      0
    );
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const message = payload?.message || `Request failed with status ${response.status}`;
    throw new ApiError(message, response.status);
  }

  return payload;
}

/**
 * Checks backend API health status.
 */
export function fetchHealth() {
  return request('/health');
}

/**
 * Registers a new student account and establishes an HttpOnly auth cookie.
 */
export function registerUser(userData) {
  return request('/auth/register', {
    method: 'POST',
    body: JSON.stringify(userData),
  });
}

/**
 * Logs in an existing student account.
 */
export function loginUser(credentials) {
  return request('/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
  });
}

/**
 * Fetches the currently authenticated student's profile.
 */
export function fetchCurrentUser() {
  return request('/auth/me');
}

/**
 * Logs out the current user by clearing the HttpOnly auth cookie.
 */
export function logoutUser() {
  return request('/auth/logout', {
    method: 'POST',
  });
}

/**
 * Fetches paginated products with optional search and filter parameters.
 */
export function fetchProducts(params = {}) {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      searchParams.set(key, String(value).trim());
    }
  });

  const query = searchParams.toString();
  return request(`/products${query ? `?${query}` : ''}`);
}

/**
 * Fetches all products across pagination pages (up to 100 per page) for aggregate analytics.
 */
export async function fetchAllProductsForStats() {
  const firstPage = await fetchProducts({ page: 1, limit: 100 });
  const allProducts = [...(firstPage.data || [])];
  const totalPages = firstPage.pagination?.totalPages || 1;

  for (let page = 2; page <= totalPages; page += 1) {
    const nextPage = await fetchProducts({ page, limit: 100 });
    allProducts.push(...(nextPage.data || []));
  }

  return {
    products: allProducts,
    total: firstPage.pagination?.total ?? allProducts.length,
  };
}

/**
 * Fetches a single product by ID.
 */
export function fetchProductById(id) {
  return request(`/products/${encodeURIComponent(id)}`);
}

/**
 * Creates a new product listing.
 */
export function createProduct(productData) {
  return request('/products', {
    method: 'POST',
    body: JSON.stringify(productData),
  });
}

/**
 * Updates an existing product listing by ID.
 */
export function updateProduct(id, updates) {
  return request(`/products/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(updates),
  });
}

/**
 * Deletes a product listing by ID.
 */
export function deleteProduct(id) {
  return request(`/products/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

/**
 * Fetches listings owned by the currently authenticated student.
 */
export function fetchMyListings() {
  return request('/products/my-listings');
}

/**
 * Submits a buyer purchase request for an available product.
 */
export function createPurchaseRequest(productId, payload = {}) {
  return request(`/transactions/request/${encodeURIComponent(productId)}`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

/**
 * Lists purchase requests initiated by the logged-in buyer.
 */
export function fetchMyPurchases() {
  return request('/transactions/my-purchases');
}

/**
 * Lists purchase requests received by the logged-in seller.
 */
export function fetchMySales() {
  return request('/transactions/my-sales');
}

/**
 * Fetches full details for one authorized transaction.
 */
export function fetchTransactionById(id) {
  return request(`/transactions/${encodeURIComponent(id)}`);
}

export function acceptTransaction(id) {
  return request(`/transactions/${encodeURIComponent(id)}/accept`, { method: 'PATCH' });
}

export function rejectTransaction(id) {
  return request(`/transactions/${encodeURIComponent(id)}/reject`, { method: 'PATCH' });
}

export function cancelTransaction(id) {
  return request(`/transactions/${encodeURIComponent(id)}/cancel`, { method: 'PATCH' });
}

export function completeTransaction(id) {
  return request(`/transactions/${encodeURIComponent(id)}/complete`, { method: 'PATCH' });
}

/**
 * Fetches platform-wide carbon savings and completed transaction counts.
 */
export function fetchPlatformImpact() {
  return request('/impact/platform');
}

/**
 * Fetches personal buyer/seller carbon credits and impact history for the logged-in student.
 */
export function fetchMyDashboardImpact() {
  return request('/impact/my-dashboard');
}

/**
 * Sends a sustainability or component question to the Gemini-powered backend assistant.
 */
export function askAiAssistant(message) {
  return request('/ai/assistant', {
    method: 'POST',
    body: JSON.stringify({ message }),
  });
}
