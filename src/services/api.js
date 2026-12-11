import seedDb from '../../db.json';

// Tầng truy cập dữ liệu (Data Access Layer)
// - Chạy local: giao tiếp REST API với json-server (http://localhost:3000 hoặc VITE_API_BASE_URL)
// - Chạy bản triển khai online (Vercel/Netlify) không có json-server: tự động dùng kho dữ liệu localStorage khởi tạo từ db.json
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';

const LOCAL_DB_KEY = 'tayfbook_online_db_v1';

const isOnlineFallbackMode = () => {
  if (import.meta.env.VITE_API_BASE_URL) return false;
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname;
  return host !== 'localhost' && host !== '127.0.0.1';
};

const loadLocalDb = () => {
  try {
    const raw = window.localStorage.getItem(LOCAL_DB_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // Bỏ qua lỗi đọc storage và khởi tạo lại từ seedDb
  }
  const cloned = JSON.parse(JSON.stringify(seedDb));
  try {
    window.localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(cloned));
  } catch {
    // Bỏ qua nếu vượt dung lượng localStorage
  }
  return cloned;
};

const saveLocalDb = (db) => {
  try {
    window.localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(db));
  } catch {
    // Bỏ qua lỗi ghi storage
  }
};

const handleLocalRequest = (endpoint, options = {}) => {
  const method = (options.method || 'GET').toUpperCase();
  const body = options.body ? JSON.parse(options.body) : null;
  const cleanPath = endpoint.split('?')[0].replace(/^\/+/, '');
  const [resource, id] = cleanPath.split('/');
  const db = loadLocalDb();

  if (resource === 'settings') {
    if (method === 'GET') return db.settings || {};
    if (method === 'PUT') {
      db.settings = body;
      saveLocalDb(db);
      return db.settings;
    }
    if (method === 'PATCH') {
      db.settings = { ...(db.settings || {}), ...body };
      saveLocalDb(db);
      return db.settings;
    }
  }

  const collection = Array.isArray(db[resource]) ? db[resource] : [];

  if (method === 'GET') {
    if (id !== undefined) {
      const found = collection.find((item) => String(item.id) === String(id));
      if (!found) throw new Error(`Không tìm thấy bản ghi (${endpoint})`);
      return found;
    }
    return collection;
  }

  if (method === 'POST') {
    const created = {
      id: body?.id || `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
      ...body,
    };
    db[resource] = [...collection, created];
    saveLocalDb(db);
    return created;
  }

  if (method === 'PUT' || method === 'PATCH') {
    let updatedItem = null;
    db[resource] = collection.map((item) => {
      if (String(item.id) !== String(id)) return item;
      updatedItem = method === 'PUT' ? { ...body, id: item.id } : { ...item, ...body };
      return updatedItem;
    });
    saveLocalDb(db);
    return updatedItem;
  }

  if (method === 'DELETE') {
    db[resource] = collection.filter((item) => String(item.id) !== String(id));
    saveLocalDb(db);
    return null;
  }

  return null;
};

const request = async (endpoint, options = {}) => {
  if (isOnlineFallbackMode()) {
    return handleLocalRequest(endpoint, options);
  }

  const url = `${API_BASE_URL}${endpoint}`;
  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  };

  const response = await fetch(url, config);
  if (!response.ok) {
    throw new Error(`Lỗi API (${response.status}): ${endpoint}`);
  }
  const text = await response.text();
  return text ? JSON.parse(text) : null;
};

export const api = {
  // Sản phẩm
  getProducts: () => request('/products'),
  getProductById: (id) => request(`/products/${id}`),
  createProduct: (data) => request('/products', { method: 'POST', body: JSON.stringify(data) }),
  updateProduct: (id, data) => request(`/products/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  patchProduct: (id, data) => request(`/products/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteProduct: (id) => request(`/products/${id}`, { method: 'DELETE' }),

  // Danh mục
  getCategories: () => request('/categories'),
  createCategory: (data) => request('/categories', { method: 'POST', body: JSON.stringify(data) }),
  updateCategory: (id, data) => request(`/categories/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteCategory: (id) => request(`/categories/${id}`, { method: 'DELETE' }),

  // Đơn hàng (lọc userId phía client để tránh lỗi ép kiểu string/number của json-server v1)
  getOrders: async (query = '') => {
    const orders = await request('/orders');
    if (!query) return orders;
    const params = new URLSearchParams(query);
    const userId = params.get('userId');
    if (userId !== null) {
      return orders.filter((o) => String(o.userId) === String(userId));
    }
    return orders;
  },
  getOrderById: (id) => request(`/orders/${id}`),
  createOrder: (data) => request('/orders', { method: 'POST', body: JSON.stringify(data) }),
  patchOrder: (id, data) => request(`/orders/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteOrder: (id) => request(`/orders/${id}`, { method: 'DELETE' }),

  // Người dùng (lọc an toàn tránh lỗi ép kiểu query của json-server v1)
  getUsers: async (query = '') => {
    const users = await request('/users');
    if (!query) return users;
    const params = new URLSearchParams(query);
    const id = params.get('id');
    const username = params.get('username');
    return users.filter((u) => {
      if (id !== null && String(u.id) !== String(id)) return false;
      if (username !== null && String(u.username) !== String(username)) return false;
      return true;
    });
  },
  createUser: (data) => request('/users', { method: 'POST', body: JSON.stringify(data) }),
  updateUser: (id, data) => request(`/users/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  patchUser: (id, data) => request(`/users/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteUser: (id) => request(`/users/${id}`, { method: 'DELETE' }),

  // Cài đặt hệ thống & Giao diện
  getSettings: () => request('/settings'),
  updateSettings: (data) => request('/settings', { method: 'PUT', body: JSON.stringify(data) }),
  patchSettings: (data) => request('/settings', { method: 'PATCH', body: JSON.stringify(data) }),

  // Đánh giá, Blog & Thông báo khách hàng
  getReviews: async (productId) => {
    const reviews = await request('/reviews');
    if (!productId) return reviews;
    return reviews.filter((r) => String(r.productId) === String(productId));
  },
  createReview: (data) => request('/reviews', { method: 'POST', body: JSON.stringify(data) }),
  deleteReview: (id) => request(`/reviews/${id}`, { method: 'DELETE' }),
  getBlogs: () => request('/blogs'),
  getNotifications: async (userId) => {
    const notifications = await request('/notifications');
    if (!userId) return notifications;
    return notifications.filter((n) => String(n.userId) === String(userId));
  },
  createNotification: (data) => request('/notifications', { method: 'POST', body: JSON.stringify(data) }),
  patchNotification: (id, data) => request(`/notifications/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
};
