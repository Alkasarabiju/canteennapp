import { MenuItem, Order, User, ServerUpdateMessage, OrderStatus } from "../types.js";

const API_BASE = ""; // Relative paths since we run a unified Express-Vite backend

export const api = {
  // Authentication Actions
  async login(email: string, passwordHash: string): Promise<User> {
    const res = await fetch(`${API_BASE}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password: passwordHash })
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || "Login failed");
    }
    const data = await res.json();
    localStorage.setItem("canteen_user", JSON.stringify(data.user));
    return data.user;
  },

  async register(
    name: string,
    email: string,
    passwordHash: string,
    role: "student" | "staff",
    staffPasscode?: string
  ): Promise<User> {
    const res = await fetch(`${API_BASE}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password: passwordHash, role, staffPasscode })
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || "Registration failed");
    }
    const data = await res.json();
    localStorage.setItem("canteen_user", JSON.stringify(data.user));
    return data.user;
  },

  async getMe(uid: string): Promise<User> {
    const res = await fetch(`${API_BASE}/api/auth/me/${uid}`);
    if (!res.ok) throw new Error("Could not restore user session");
    const data = await res.json();
    return data.user;
  },

  logout() {
    localStorage.removeItem("canteen_user");
  },

  getCurrentUser(): User | null {
    const userStr = localStorage.getItem("canteen_user");
    if (!userStr) return null;
    try {
      return JSON.parse(userStr) as User;
    } catch {
      return null;
    }
  },

  // Menu Operations
  async getMenu(): Promise<MenuItem[]> {
    const res = await fetch(`${API_BASE}/api/menu`);
    if (!res.ok) throw new Error("Failed to load menu");
    return res.json();
  },

  async saveMenuItem(item: Partial<MenuItem>): Promise<MenuItem> {
    const res = await fetch(`${API_BASE}/api/menu`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(item)
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || "Failed to save menu item");
    }
    return res.json();
  },

  async deleteMenuItem(id: string): Promise<boolean> {
    const res = await fetch(`${API_BASE}/api/menu/${id}`, {
      method: "DELETE"
    });
    if (!res.ok) throw new Error("Failed to delete menu item");
    const data = await res.json();
    return data.success;
  },

  // Order Operations
  async getOrders(studentId?: string): Promise<Order[]> {
    const url = studentId ? `${API_BASE}/api/orders?studentId=${studentId}` : `${API_BASE}/api/orders`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("Failed to fetch orders");
    return res.json();
  },

  async placeOrder(studentId: string, studentName: string, items: { itemId: string; name: string; qty: number; price: number }[]): Promise<Order> {
    const res = await fetch(`${API_BASE}/api/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ studentId, studentName, items })
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || "Order placement failed");
    }
    return res.json();
  },

  async updateOrderStatus(orderId: string, status: OrderStatus): Promise<Order> {
    const res = await fetch(`${API_BASE}/api/orders/${orderId}/status`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status })
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || "Failed to update order status");
    }
    return res.json();
  }
};

// SSE Real-time Subscription Listener Hook/Helper
export function subscribeToUpdates(onUpdate: (data: ServerUpdateMessage) => void): () => void {
  // Create EventSource to listen to updates
  const eventSource = new EventSource(`${API_BASE}/api/updates`);

  eventSource.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data) as ServerUpdateMessage;
      onUpdate(data);
    } catch (err) {
      console.error("[SSE] Error parsing stream message:", err);
    }
  };

  eventSource.onerror = (err) => {
    console.error("[SSE] Connection stream error. Reconnecting...", err);
  };

  return () => {
    eventSource.close();
  };
}
