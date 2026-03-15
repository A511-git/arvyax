import apiClient, { setUser, clearToken, clearUser } from "../../utils/api-client.js";

const UserService = {
  async register(payload) {
    return apiClient.post("/user/register", payload);
  },

  async login(payload) {
    const data = await apiClient.post("/user/login", payload);
    setUser(data);
    return data;
  },

  async getProfile() {
    return apiClient.get("/user/profile");
  },

  logout() {
    clearToken();
    clearUser();
  },
};

export { UserService };
