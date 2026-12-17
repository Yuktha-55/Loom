const API_BASE = window.location.origin;
const API_URL = `${API_BASE}/api`;

const Auth = {
  getToken: () => localStorage.getItem("loom_token"),
  setToken: (token) => localStorage.setItem("loom_token", token),
  getUser: () => {
    try {
      return JSON.parse(localStorage.getItem("loom_user"));
    } catch {
      return null;
    }
  },
  setUser: (user) => localStorage.setItem("loom_user", JSON.stringify(user)),
  logout: () => {
    localStorage.removeItem("loom_token");
    localStorage.removeItem("loom_user");
    window.location.href = "index.html";
  },
  requireAuth: () => {
    if (!Auth.getToken()) {
      window.location.href = "index.html";
    }
  },
  normalizeAuthResponse: (data) => {
    const token = data.token || data.accessToken || (data.data && data.data.token);
    const user = data.user || (data.data && data.data.user) || {
      _id: data._id || data.id,
      name: data.name,
      username: data.username,
      email: data.email,
      bio: data.bio || "",
      profilePicture: data.profilePicture || data.avatar || ""
    };
    return { token, user };
  }
};

function resolveImageUrl(path) {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  const clean = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE}${clean}`;
}

async function apiRequest(endpoint, options = {}) {
  const token = Auth.getToken();
  const isFormData = options.body instanceof FormData;

  const headers = {
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {})
  };

  const res = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || data.error || `Request failed (${res.status})`);
  }
  return data;
}

const API = {
  // Auth
  login: (credentials) => apiRequest("/auth/login", { method: "POST", body: JSON.stringify(credentials) }),
  register: (payload) => apiRequest("/auth/register", { method: "POST", body: JSON.stringify(payload) }),

  // Posts
  getFeed: () => apiRequest("/posts"),
  createPost: (formData) => apiRequest("/posts", { method: "POST", body: formData }),
  deletePost: (postId) => apiRequest(`/posts/${postId}`, { method: "DELETE" }),
  toggleLike: (postId) => apiRequest(`/posts/${postId}/like`, { method: "POST" }),
  addComment: (postId, text) =>
    apiRequest(`/posts/${postId}/comments`, {
      method: "POST",
      body: JSON.stringify({ text, content: text })
    }),

  // Users
  getProfile: (id) => apiRequest(`/users/${id}`),
  updateProfile: (formData) => apiRequest("/users/me", { method: "PATCH", body: formData }),
  toggleFollow: (id) => apiRequest(`/users/${id}/follow`, { method: "POST" }),

  // Search
  search: async (query) => {
    const [users, posts] = await Promise.all([
      apiRequest(`/users/search?q=${encodeURIComponent(query)}`),
      apiRequest(`/posts/search?q=${encodeURIComponent(query)}`)
    ]);
    return { users, posts };
  }
};
