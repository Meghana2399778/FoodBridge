import axios from "axios";
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  withCredentials: true
});
api.interceptors.response.use(
  response => {
    // Notify pages to refresh stats after mutations that change donation state
    const method = (response.config?.method || "get").toLowerCase();
    if (["post", "put", "patch", "delete"].includes(method)) {
      const url = response.config?.url || "";
      if (/\/donations|\/requests|\/pickups|\/distributions|\/admin/.test(url)) {
        window.dispatchEvent(new CustomEvent("foodbridge:data-changed"));
      }
    }
    return response;
  },
  error => {
    const data = error.response?.data || {};
    const message = data.message || error.message || "Request failed";
    const normalized = new Error(message);
    normalized.code = data.code;
    normalized.data = data;
    if (error.response?.status === 403 && typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("foodbridge:auth-changed"));
    }
    return Promise.reject(normalized);
  }
);
export default api;
