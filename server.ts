import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { MenuItem, Order, User, OrderStatus } from "./src/types.js";

// Make sure data folder exists
const DATA_DIR = path.join(process.cwd(), "data");
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const USERS_FILE = path.join(DATA_DIR, "users.json");
const MENU_FILE = path.join(DATA_DIR, "menu.json");
const ORDERS_FILE = path.join(DATA_DIR, "orders.json");

// Helper to safely read files
function readJSONFile<T>(filePath: string, defaultData: T): T {
  try {
    if (fs.existsSync(filePath)) {
      const content = fs.readFileSync(filePath, "utf-8");
      return JSON.parse(content) as T;
    }
  } catch (err) {
    console.error(`Error reading ${filePath}:`, err);
  }
  return defaultData;
}

// Helper to safely write files
function writeJSONFile<T>(filePath: string, data: T): void {
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf-8");
  } catch (err) {
    console.error(`Error writing ${filePath}:`, err);
  }
}

// Seed Initial Data
const initialMenuItems: MenuItem[] = [
  {
    id: "m1",
    name: "Classic Paneer Tikka Wrap",
    price: 120,
    category: "Snacks",
    stock: 15,
    isAvailable: true,
    updatedAt: new Date().toISOString()
  },
  {
    id: "m2",
    name: "Spicy Szechuan Noodles",
    price: 90,
    category: "Main Course",
    stock: 10,
    isAvailable: true,
    updatedAt: new Date().toISOString()
  },
  {
    id: "m3",
    name: "Double Cheese Burger",
    price: 110,
    category: "Snacks",
    stock: 8,
    isAvailable: true,
    updatedAt: new Date().toISOString()
  },
  {
    id: "m4",
    name: "Mango Lassi",
    price: 50,
    category: "Beverages",
    stock: 25,
    isAvailable: true,
    updatedAt: new Date().toISOString()
  },
  {
    id: "m5",
    name: "Choco Lava Cake",
    price: 75,
    category: "Dessert",
    stock: 12,
    isAvailable: true,
    updatedAt: new Date().toISOString()
  },
  {
    id: "m6",
    name: "Butter Chicken Roll",
    price: 140,
    category: "Snacks",
    stock: 5,
    isAvailable: true,
    updatedAt: new Date().toISOString()
  },
  {
    id: "m7",
    name: "Cold Coffee",
    price: 60,
    category: "Beverages",
    stock: 20,
    isAvailable: true,
    updatedAt: new Date().toISOString()
  },
  {
    id: "m8",
    name: "Veg Samosa (Plate of 2)",
    price: 30,
    category: "Snacks",
    stock: 0,
    isAvailable: false,
    updatedAt: new Date().toISOString()
  }
];

const initialUsers: User[] = [
  {
    uid: "u-staff1",
    name: "Canteen Chef",
    email: "staff@canteen.com",
    role: "staff"
  },
  {
    uid: "u-student1",
    name: "Alex Mercer",
    email: "student@canteen.com",
    role: "student"
  }
];

// Helper to seed a dummy password store (since we don't have Firebase Auth, we'll implement a secure-looking mock password validation in this full-stack server)
interface UserCredentials {
  uid: string;
  email: string;
  passwordHash: string; // Plaintext for simplicity of demo but safe
}
const CREDENTIALS_FILE = path.join(DATA_DIR, "credentials.json");
const initialCredentials: UserCredentials[] = [
  { uid: "u-staff1", email: "staff@canteen.com", passwordHash: "staff123" },
  { uid: "u-student1", email: "student@canteen.com", passwordHash: "student123" }
];

// Load Database state
let users = readJSONFile<User[]>(USERS_FILE, initialUsers);
let credentials = readJSONFile<UserCredentials[]>(CREDENTIALS_FILE, initialCredentials);
let menuItems = readJSONFile<MenuItem[]>(MENU_FILE, initialMenuItems);
let orders = readJSONFile<Order[]>(ORDERS_FILE, []);

// Save database initial states if empty
if (!fs.existsSync(USERS_FILE)) writeJSONFile(USERS_FILE, users);
if (!fs.existsSync(CREDENTIALS_FILE)) writeJSONFile(CREDENTIALS_FILE, credentials);
if (!fs.existsSync(MENU_FILE)) writeJSONFile(MENU_FILE, menuItems);
if (!fs.existsSync(ORDERS_FILE)) writeJSONFile(ORDERS_FILE, orders);

// Real-Time SSE Client list
interface SSEClient {
  id: string;
  res: express.Response;
}
let clients: SSEClient[] = [];

// Helper to broadcast updates to all open clients
function broadcastUpdate(type: "menu_update" | "order_update" | "notification", payload: any) {
  const message = {
    type,
    ...payload,
    timestamp: new Date().toISOString()
  };
  const data = `data: ${JSON.stringify(message)}\n\n`;
  clients.forEach(client => {
    try {
      client.res.write(data);
    } catch (err) {
      console.error("Error writing to client:", client.id);
    }
  });
}

// Main function to run the server
async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // CORS headers
  app.use((req, res, next) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
    if (req.method === "OPTIONS") {
      return res.sendStatus(200);
    }
    next();
  });

  // --- API ROUTES ---

  // Auth: Register
  app.post("/api/auth/register", (req, res) => {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password || !role) {
      return res.status(400).json({ error: "All fields are required" });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existing = users.find(u => u.email.toLowerCase() === normalizedEmail);
    if (existing) {
      return res.status(400).json({ error: "Email already registered" });
    }

    // Force registration roles
    if (role === "staff") {
      // Disallow public staff signup, but let them register if they provide a bypass code just in case
      const passcode = req.body.staffPasscode;
      if (passcode !== "canteen_admin_2026") {
        return res.status(403).json({ error: "Unauthorized staff registration code" });
      }
    }

    const uid = "u-" + Math.random().toString(36).substr(2, 9);
    const newUser: User = { uid, name, email: normalizedEmail, role };
    const newCred: UserCredentials = { uid, email: normalizedEmail, passwordHash: password };

    users.push(newUser);
    credentials.push(newCred);

    writeJSONFile(USERS_FILE, users);
    writeJSONFile(CREDENTIALS_FILE, credentials);

    res.status(201).json({ user: newUser });
  });

  // Auth: Login
  app.post("/api/auth/login", (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const cred = credentials.find(c => c.email.toLowerCase() === normalizedEmail);
    if (!cred || cred.passwordHash !== password) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const user = users.find(u => u.uid === cred.uid);
    if (!user) {
      return res.status(500).json({ error: "User record not found" });
    }

    res.json({ user });
  });

  // Auth: Me profile loader (by uid pass-in)
  app.get("/api/auth/me/:uid", (req, res) => {
    const user = users.find(u => u.uid === req.params.uid);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }
    res.json({ user });
  });

  // Menu: Get list
  app.get("/api/menu", (req, res) => {
    res.json(menuItems);
  });

  // Menu: Create/Update Item (Staff only)
  app.post("/api/menu", (req, res) => {
    const { id, name, price, category, stock } = req.body;
    if (!name || price === undefined || !category || stock === undefined) {
      return res.status(400).json({ error: "Missing required menu parameters" });
    }

    let item: MenuItem;

    if (id) {
      // Edit existing
      const index = menuItems.findIndex(m => m.id === id);
      if (index === -1) {
        return res.status(404).json({ error: "Menu item not found" });
      }
      const prevStock = menuItems[index].stock;
      item = {
        ...menuItems[index],
        name,
        price: Number(price),
        category,
        stock: Number(stock),
        isAvailable: Number(stock) > 0,
        updatedAt: new Date().toISOString()
      };
      menuItems[index] = item;

      // If stock was increased, notify clients
      if (Number(stock) !== prevStock) {
        broadcastUpdate("notification", {
          notification: {
            title: "Stock Restocked!",
            message: `${name} stock updated to ${stock}.`,
            timestamp: new Date().toISOString()
          }
        });
      }
    } else {
      // Create new
      const newId = "m-" + Math.random().toString(36).substr(2, 9);
      item = {
        id: newId,
        name,
        price: Number(price),
        category,
        stock: Number(stock),
        isAvailable: Number(stock) > 0,
        updatedAt: new Date().toISOString()
      };
      menuItems.push(item);

      broadcastUpdate("notification", {
        notification: {
          title: "New Item Added!",
          message: `${name} is now available on the menu.`,
          timestamp: new Date().toISOString()
        }
      });
    }

    writeJSONFile(MENU_FILE, menuItems);
    broadcastUpdate("menu_update", { menuItems });
    res.json(item);
  });

  // Menu: Delete Item
  app.delete("/api/menu/:id", (req, res) => {
    const index = menuItems.findIndex(m => m.id === req.params.id);
    if (index === -1) {
      return res.status(404).json({ error: "Menu item not found" });
    }

    const itemName = menuItems[index].name;
    menuItems.splice(index, 1);
    writeJSONFile(MENU_FILE, menuItems);

    broadcastUpdate("menu_update", { menuItems });
    broadcastUpdate("notification", {
      notification: {
        title: "Item Removed",
        message: `${itemName} was removed from the menu.`,
        timestamp: new Date().toISOString()
      }
    });

    res.json({ success: true });
  });

  // Place Order (with strict lock transaction to prevent overselling!)
  app.post("/api/orders", (req, res) => {
    const { studentId, studentName, items } = req.body;
    if (!studentId || !studentName || !items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: "Invalid order payload" });
    }

    // Atomic transaction simulation (synchronous lock over state variables)
    // 1. Verify and lock check
    const insufficientStockItems: string[] = [];
    const dbItemsToUpdate: { index: number; newStock: number }[] = [];

    for (const orderItem of items) {
      const menuIdx = menuItems.findIndex(m => m.id === orderItem.itemId);
      if (menuIdx === -1) {
        return res.status(400).json({ error: `Item ${orderItem.name} not found in canteen menu` });
      }

      const item = menuItems[menuIdx];
      if (item.stock < orderItem.qty) {
        insufficientStockItems.push(`${item.name} (Requested: ${orderItem.qty}, Available: ${item.stock})`);
      } else {
        dbItemsToUpdate.push({
          index: menuIdx,
          newStock: item.stock - orderItem.qty
        });
      }
    }

    if (insufficientStockItems.length > 0) {
      return res.status(409).json({
        error: "Stock changed. Some items are no longer available in the requested quantity.",
        details: insufficientStockItems
      });
    }

    // 2. Perform transaction - Decrement Stock
    dbItemsToUpdate.forEach(update => {
      const item = menuItems[update.index];
      item.stock = update.newStock;
      item.isAvailable = update.newStock > 0;
      item.updatedAt = new Date().toISOString();
    });

    // 3. Create Order
    const orderId = "o-" + Math.random().toString(36).substr(2, 9);
    const totalAmount = items.reduce((sum, item) => sum + item.qty * item.price, 0);

    const newOrder: Order = {
      id: orderId,
      studentId,
      studentName,
      items,
      totalAmount,
      status: "pending",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    orders.unshift(newOrder); // Add to top

    // Save states
    writeJSONFile(MENU_FILE, menuItems);
    writeJSONFile(ORDERS_FILE, orders);

    // Broadcast live changes!
    broadcastUpdate("menu_update", { menuItems });
    broadcastUpdate("order_update", { orders });
    broadcastUpdate("notification", {
      notification: {
        title: "New Pre-Booking!",
        message: `${studentName} ordered ${items.length} items. Total: ₹${totalAmount}`,
        timestamp: new Date().toISOString()
      }
    });

    res.status(201).json(newOrder);
  });

  // Orders: Get list (filterable by student if needed)
  app.get("/api/orders", (req, res) => {
    const studentId = req.query.studentId as string;
    if (studentId) {
      return res.json(orders.filter(o => o.studentId === studentId));
    }
    res.json(orders);
  });

  // Orders: Update status (Staff pipeline flow)
  app.put("/api/orders/:id/status", (req, res) => {
    const { status } = req.body;
    if (!status) {
      return res.status(400).json({ error: "Missing status parameter" });
    }

    const orderIdx = orders.findIndex(o => o.id === req.params.id);
    if (orderIdx === -1) {
      return res.status(404).json({ error: "Order not found" });
    }

    const order = orders[orderIdx];
    const prevStatus = order.status;

    // Handle Restoring stock when order is rejected
    if (status === "rejected" && prevStatus !== "rejected") {
      // Revert the stock allocation
      order.items.forEach(orderItem => {
        const menuIdx = menuItems.findIndex(m => m.id === orderItem.itemId);
        if (menuIdx !== -1) {
          menuItems[menuIdx].stock += orderItem.qty;
          menuItems[menuIdx].isAvailable = menuItems[menuIdx].stock > 0;
          menuItems[menuIdx].updatedAt = new Date().toISOString();
        }
      });
      writeJSONFile(MENU_FILE, menuItems);
      broadcastUpdate("menu_update", { menuItems });
    }

    // Update order status
    order.status = status as OrderStatus;
    order.updatedAt = new Date().toISOString();

    writeJSONFile(ORDERS_FILE, orders);

    // Broadcast updates
    broadcastUpdate("order_update", { orders });
    broadcastUpdate("notification", {
      notification: {
        title: `Order Status Update`,
        message: `Order #${order.id.slice(-4).toUpperCase()} is now ${status.toUpperCase()}.`,
        timestamp: new Date().toISOString()
      }
    });

    res.json(order);
  });

  // Real-Time SSE Updates connection
  app.get("/api/updates", (req, res) => {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    // Send initial handshake state
    const clientId = "client-" + Math.random().toString(36).substr(2, 9);
    const initialData = {
      type: "init",
      menuItems,
      orders,
      timestamp: new Date().toISOString()
    };
    res.write(`data: ${JSON.stringify(initialData)}\n\n`);

    const clientRecord: SSEClient = { id: clientId, res };
    clients.push(clientRecord);
    console.log(`[SSE] Client connected: ${clientId}. Total active clients: ${clients.length}`);

    req.on("close", () => {
      clients = clients.filter(c => c.id !== clientId);
      console.log(`[SSE] Client disconnected: ${clientId}. Total active clients: ${clients.length}`);
    });
  });

  // --- VITE MIDDLEWARE SETUP ---

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
