
import axios from "axios";

const API_URL = process.env.REACT_APP_API_URL || "";

const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
});

// ---------- Helpers ----------

const readJson = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key) || "null");
  } catch {
    return null;
  }
};

const getStoredToken = () => {
  const user = readJson("user");
  const staff = readJson("staff");

  return user?.accessToken || staff?.accessToken || null;
};

const tokenType = (token) => {
  try {
    const payload = token.split(".")[1]
      .replace(/-/g, "+")
      .replace(/_/g, "/");

    return JSON.parse(atob(payload)).type || null;
  } catch {
    return null;
  }
};

const storeNewToken = (newToken) => {
  const user = readJson("user");
  const staff = readJson("staff");
  const type = tokenType(newToken);

  let kind;

  if (type === "Staff" && staff) {
    kind = "staff";
  } else if (type === "User" && user) {
    kind = "user";
  } else {
    kind = user ? "user" : "staff";
  }

  const current = kind === "user" ? user : staff;

  if (current) {
    localStorage.setItem(
      kind,
      JSON.stringify({
        ...current,
        accessToken: newToken,
      })
    );
  }

  return kind;
};

// ---------- Attach access token ----------

api.interceptors.request.use(
  (config) => {
    const token = getStoredToken();

    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// ---------- Refresh access token ----------

let isRefreshing = false;
let pendingQueue = [];

const processQueue = (error, token = null) => {
  pendingQueue.forEach(({ resolve, reject }) => {
    if (error) {
      reject(error);
    } else {
      resolve(token);
    }
  });

  pendingQueue = [];
};

const AUTH_ROUTES = [
  "/auth/login",
  "/auth/staff/login",
  "/auth/refresh",
  "/auth/logout",
];

const getSentToken = (config) => {
  const header =
    config.headers?.Authorization ||
    config.headers?.get?.("Authorization") ||
    "";

  return String(header).replace("Bearer ", "");
};

api.interceptors.response.use(
  (response) => response,

  async (error) => {
    const originalRequest = error.config;

    if (!originalRequest) {
      return Promise.reject(error);
    }

    const isAuthRoute = AUTH_ROUTES.some((path) =>
      originalRequest.url?.includes(path)
    );

    if (
      error.response?.status !== 401 ||
      originalRequest._retry ||
      isAuthRoute
    ) {
      return Promise.reject(error);
    }

    // Check whether another request already refreshed the token.
    const currentToken = getStoredToken();

    if (
      currentToken &&
      currentToken !== getSentToken(originalRequest)
    ) {
      originalRequest._retry = true;
      originalRequest.headers = originalRequest.headers || {};
      originalRequest.headers.Authorization = `Bearer ${currentToken}`;

      return api(originalRequest);
    }

    // Wait if another request is already refreshing.
    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        pendingQueue.push({ resolve, reject });
      }).then((token) => {
        originalRequest._retry = true;
        originalRequest.headers = originalRequest.headers || {};
        originalRequest.headers.Authorization = `Bearer ${token}`;

        return api(originalRequest);
      });
    }

    originalRequest._retry = true;
    isRefreshing = true;

    try {
      // Read the refresh token at request time, not app startup.
      const refreshToken = localStorage.getItem("coifferRefreshToken");

      const { data } = await axios.post(
        `${API_URL}/api/auth/refresh`,
        { refreshToken },
        { withCredentials: true }
      );

      const newToken = data.accessToken;

      if (!newToken) {
        throw new Error("Refresh response did not contain an access token.");
      }

      const kind = storeNewToken(newToken);

      window.dispatchEvent(
        new CustomEvent("token-refreshed", {
          detail: {
            token: newToken,
            kind,
          },
        })
      );

      processQueue(null, newToken);

      originalRequest.headers = originalRequest.headers || {};
      originalRequest.headers.Authorization = `Bearer ${newToken}`;

      return api(originalRequest);

    } catch (refreshError) {
      processQueue(refreshError, null);

      const status = refreshError.response?.status;

      // Only clear the session when the server confirms it is invalid.
      if (status === 401 || status === 403) {
        const staff = readJson("staff");
        const user = readJson("user");

        const wasStaff = Boolean(staff) && !user;

        localStorage.removeItem("user");
        localStorage.removeItem("staff");
        localStorage.removeItem("coifferRefreshToken");

        const loginPath = wasStaff ? "/staffLogin" : "/login";

        if (
          !window.location.pathname
            .toLowerCase()
            .startsWith(loginPath.toLowerCase())
        ) {
          window.location.href = loginPath;
        }
      }

      return Promise.reject(refreshError);

    } finally {
      isRefreshing = false;
    }
  }
);

export default api;
