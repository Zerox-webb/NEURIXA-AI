import axios from "axios";
import toast from "react-hot-toast";
import { store } from "../store";
import { logout } from "../store/slices/authSlice";

const instance = axios.create({
  baseURL: "http://localhost:8000",
  headers: {
    "Content-Type": "application/json",
  },
});

// Request Interceptor: Attach bearer token
instance.interceptors.request.use(
  (config) => {
    // 1. Check local storage first (fastest/synced)
    let token = typeof window !== "undefined" ? localStorage.getItem("neurixa_token") : null;
    
    // 2. Fallback to Redux store
    if (!token) {
      token = store.getState().auth.token;
    }

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response Interceptor: Manage token expiration and globally toast errors
instance.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    const status = error.response?.status;
    
    let detail = error.response?.data?.detail;
    if (detail && typeof detail !== "string") {
      if (Array.isArray(detail)) {
        detail = detail
          .map((e: any) => {
            if (typeof e === "string") return e;
            if (e && typeof e === "object") {
              const locStr = e.loc ? ` (${e.loc.join(".")})` : "";
              return `${e.msg || "Validation error"}${locStr}`;
            }
            return JSON.stringify(e);
          })
          .join(", ");
      } else {
        detail = JSON.stringify(detail);
      }
      if (error.response?.data) {
        try {
          error.response.data = { ...error.response.data, detail };
        } catch (e) {
          console.warn("Failed to update error.response.data in-place, using read-only path", e);
        }
      }
    }

    const errorMessage = detail || error.message || "An unexpected error occurred.";

    if (status === 401) {
      // Avoid infinite loops
      if (typeof window !== "undefined" && !window.location.pathname.includes("/login")) {
        store.dispatch(logout());
        toast.error("Session expired. Please log in again.");
        window.location.href = "/login";
      }
    } else {
      toast.error(errorMessage);
    }
    return Promise.reject(error);
  }
);

export default instance;

export function getErrorMessage(error: any, fallback: string = "An unexpected error occurred."): string {
  let detail = error?.response?.data?.detail || error?.message || fallback;
  if (detail && typeof detail !== "string") {
    if (Array.isArray(detail)) {
      detail = detail
        .map((e: any) => {
          if (typeof e === "string") return e;
          if (e && typeof e === "object") {
            const locStr = e.loc ? ` (${e.loc.join(".")})` : "";
            return `${e.msg || "Validation error"}${locStr}`;
          }
          return JSON.stringify(e);
        })
        .join(", ");
    } else {
      detail = JSON.stringify(detail);
    }
  }
  return detail;
}

