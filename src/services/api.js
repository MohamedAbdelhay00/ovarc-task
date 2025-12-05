// API service layer that supports both static JSON and mock server

const USE_MOCK_SERVER = import.meta.env.VITE_USE_MOCK_SERVER === 'true';
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001';

// Helper to build the correct endpoint
const getEndpoint = (resource) => {
  if (USE_MOCK_SERVER) {
    return `${API_BASE_URL}/api/${resource}`;
  }
  return `/data/${resource}.json`;
};

// Generic fetch with error handling
const fetchData = async (url, options = {}) => {
  try {
    const response = await fetch(url, options);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    return await response.json();
  } catch (error) {
    console.error(`Error fetching from ${url}:`, error);
    throw error;
  }
};

// Books API
export const booksAPI = {
  getAll: () => fetchData(getEndpoint('books')),
  getById: (id) => fetchData(`${getEndpoint('books')}/${id}`),
  create: (book) => fetchData(getEndpoint('books'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(book)
  }),
  update: (id, book) => fetchData(`${getEndpoint('books')}/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(book)
  }),
  delete: (id) => fetchData(`${getEndpoint('books')}/${id}`, {
    method: 'DELETE'
  })
};

// Authors API
export const authorsAPI = {
  getAll: () => fetchData(getEndpoint('authors')),
  getById: (id) => fetchData(`${getEndpoint('authors')}/${id}`),
  create: (author) => fetchData(getEndpoint('authors'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(author)
  }),
  update: (id, author) => fetchData(`${getEndpoint('authors')}/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(author)
  }),
  delete: (id) => fetchData(`${getEndpoint('authors')}/${id}`, {
    method: 'DELETE'
  })
};

// Stores API
export const storesAPI = {
  getAll: () => fetchData(getEndpoint('stores')),
  getById: (id) => fetchData(`${getEndpoint('stores')}/${id}`),
  create: (store) => fetchData(getEndpoint('stores'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(store)
  }),
  update: (id, store) => fetchData(`${getEndpoint('stores')}/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(store)
  }),
  delete: (id) => fetchData(`${getEndpoint('stores')}/${id}`, {
    method: 'DELETE'
  })
};

// Inventory API
export const inventoryAPI = {
  getAll: () => fetchData(getEndpoint('inventory')),
  getById: (id) => fetchData(`${getEndpoint('inventory')}/${id}`),
  getByStoreId: async (storeId) => {
    const inventory = await fetchData(getEndpoint('inventory'));
    return Array.isArray(inventory)
      ? inventory.filter(item => item.store_id === parseInt(storeId, 10))
      : [];
  },
  create: (inventoryItem) => fetchData(getEndpoint('inventory'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(inventoryItem)
  }),
  update: (id, inventoryItem) => fetchData(`${getEndpoint('inventory')}/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(inventoryItem)
  }),
  delete: (id) => fetchData(`${getEndpoint('inventory')}/${id}`, {
    method: 'DELETE'
  })
};

// Authentication API (only works with mock server)
export const authAPI = {
  login: async (email, password) => {
    if (!USE_MOCK_SERVER) {
      // Simulate authentication with static data
      const mockUsers = [
        { id: 1, email: 'admin@bookstore.com', password: 'admin123', name: 'Admin User', role: 'admin' },
        { id: 2, email: 'user@bookstore.com', password: 'user123', name: 'Regular User', role: 'user' }
      ];

      const user = mockUsers.find(u => u.email === email && u.password === password);

      if (user) {
        const { password: _, ...userWithoutPassword } = user;
        return {
          success: true,
          user: userWithoutPassword,
          token: `mock-jwt-token-${user.id}-${Date.now()}`
        };
      } else {
        throw new Error('Invalid email or password');
      }
    }

    const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Login failed');
    }

    return await response.json();
  },

  logout: async () => {
    if (!USE_MOCK_SERVER) {
      return { success: true, message: 'Logged out successfully' };
    }

    const response = await fetch(`${API_BASE_URL}/api/auth/logout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    });

    return await response.json();
  }
};
