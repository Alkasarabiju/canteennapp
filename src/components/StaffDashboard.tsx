import { useState, useMemo, FormEvent } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  ShieldAlert, Plus, Edit2, Trash2, CheckCircle2, XCircle, 
  ChevronRight, TrendingUp, DollarSign, Package, ShoppingBag, 
  LogOut, Shield, Filter, Search, PlusCircle, AlertCircle
} from "lucide-react";
import { MenuItem, Order, User, OrderStatus } from "../types.js";
import { api } from "../lib/api.js";

interface StaffDashboardProps {
  user: User;
  onLogout: () => void;
  menuItems: MenuItem[];
  orders: Order[];
}

export default function StaffDashboard({
  user,
  onLogout,
  menuItems,
  orders
}: StaffDashboardProps) {
  // Inventory state
  const [editingItem, setEditingItem] = useState<Partial<MenuItem> | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [inventorySearch, setInventorySearch] = useState("");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveLoading, setSaveLoading] = useState(false);

  // Pipeline order history filter
  const [statusFilter, setStatusFilter] = useState<string>("all");

  // Form Fields for Add/Edit Menu Item
  const [formName, setFormName] = useState("");
  const [formPrice, setFormPrice] = useState(0);
  const [formCategory, setFormCategory] = useState("Snacks");
  const [formStock, setFormStock] = useState(0);

  // Compute Today's Analytics live from real-time database!
  const analytics = useMemo(() => {
    // Filter for today's orders
    const todayStr = new Date().toDateString();
    const todayOrders = orders.filter(
      (o) => new Date(o.createdAt).toDateString() === todayStr
    );

    // Compute total revenue
    const revenue = todayOrders
      .filter((o) => o.status !== "rejected")
      .reduce((sum, o) => sum + o.totalAmount, 0);

    // Compute most ordered item
    const itemCounts: Record<string, number> = {};
    todayOrders
      .filter((o) => o.status !== "rejected")
      .forEach((o) => {
        o.items.forEach((it) => {
          itemCounts[it.name] = (itemCounts[it.name] || 0) + it.qty;
        });
      });

    let mostOrdered = "None";
    let maxQty = 0;
    Object.entries(itemCounts).forEach(([name, qty]) => {
      if (qty > maxQty) {
        maxQty = qty;
        mostOrdered = name;
      }
    });

    // Compute low stock items count (< 5 items)
    const lowStockCount = menuItems.filter((m) => m.stock <= 5).length;

    return {
      todayOrdersCount: todayOrders.length,
      revenue,
      mostOrdered: maxQty > 0 ? `${mostOrdered} (qty ${maxQty})` : "No orders yet",
      lowStockCount
    };
  }, [orders, menuItems]);

  // Handle Edit click
  const handleOpenEdit = (item: MenuItem) => {
    setEditingItem(item);
    setFormName(item.name);
    setFormPrice(item.price);
    setFormCategory(item.category);
    setFormStock(item.stock);
    setSaveError(null);
    setIsModalOpen(true);
  };

  // Handle Add click
  const handleOpenAdd = () => {
    setEditingItem({});
    setFormName("");
    setFormPrice(30);
    setFormCategory("Snacks");
    setFormStock(10);
    setSaveError(null);
    setIsModalOpen(true);
  };

  // Handle Save Menu Item (create/update)
  const handleSaveItem = async (e: FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || formPrice < 0 || formStock < 0) {
      setSaveError("Please provide valid field values");
      return;
    }
    setSaveLoading(true);
    setSaveError(null);

    try {
      const payload: Partial<MenuItem> = {
        ...editingItem,
        name: formName.trim(),
        price: Number(formPrice),
        category: formCategory,
        stock: Number(formStock)
      };

      await api.saveMenuItem(payload);
      setIsModalOpen(false);
      setEditingItem(null);
    } catch (err: any) {
      setSaveError(err.message || "Failed to save menu item");
    } finally {
      setSaveLoading(false);
    }
  };

  // Handle Delete Menu Item
  const handleDeleteItem = async (itemId: string) => {
    if (!confirm("Are you sure you want to delete this menu item?")) return;
    try {
      await api.deleteMenuItem(itemId);
    } catch (err) {
      alert("Failed to delete item from database");
    }
  };

  // Handle Pipeline status transitions
  const handleTransitionStatus = async (orderId: string, currentStatus: OrderStatus, action: "accept" | "reject" | "next") => {
    let nextStatus: OrderStatus = currentStatus;

    if (action === "accept") {
      nextStatus = "accepted";
    } else if (action === "reject") {
      nextStatus = "rejected";
    } else if (action === "next") {
      if (currentStatus === "accepted") nextStatus = "preparing";
      else if (currentStatus === "preparing") nextStatus = "ready";
      else if (currentStatus === "ready") nextStatus = "collected";
    }

    try {
      await api.updateOrderStatus(orderId, nextStatus);
    } catch (err: any) {
      alert("Failed to update status: " + err.message);
    }
  };

  // Filter menu items for display inside inventory table
  const filteredInventory = menuItems.filter((m) =>
    m.name.toLowerCase().includes(inventorySearch.toLowerCase()) ||
    m.category.toLowerCase().includes(inventorySearch.toLowerCase())
  );

  // Divide orders into categories
  const incomingOrders = orders.filter((o) => o.status === "pending");
  const activePipelineOrders = orders.filter(
    (o) => o.status !== "pending" && o.status !== "rejected" && o.status !== "collected"
  );
  const completedOrHistoricalOrders = orders.filter(
    (o) => o.status === "collected" || o.status === "rejected" || statusFilter === "all"
  );

  const displayedHistoricalOrders = useMemo(() => {
    return orders.filter((o) => {
      if (statusFilter === "all") return true;
      return o.status === statusFilter;
    });
  }, [orders, statusFilter]);

  return (
    <div className="w-full max-w-7xl mx-auto px-4 py-6 md:py-8 min-h-screen flex flex-col">
      {/* Staff View Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8 border-b border-white/5 pb-6">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-orange-500 rounded-2xl flex items-center justify-center shadow-[0_0_20px_rgba(249,115,22,0.4)]">
              <span className="font-black text-xl text-white">CG</span>
            </div>
            <div>
              <h1 className="text-3xl font-light tracking-tight text-white">
                CanteenGo <span className="font-bold text-orange-400">Staff Console</span>
              </h1>
              <p className="text-white/40 text-xs mt-0.5">
                Logged in as <strong className="text-gray-300 font-semibold">{user.name}</strong> • Real-time Sync Active
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={onLogout}
          className="px-5 py-2.5 bg-rose-500/10 hover:bg-rose-500/25 border border-rose-500/20 text-rose-300 rounded-xl transition-all cursor-pointer flex items-center gap-2 text-xs font-bold"
        >
          <LogOut className="w-4 h-4" />
          Logout Console
        </button>
      </div>

      {/* Analytics Bento Grid (Computed Live) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {/* Metric 1 */}
        <div className="glass-card rounded-2xl p-5 border border-white/5 flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] uppercase tracking-wider font-bold font-mono text-white/40">Today's Revenue</span>
            <h3 className="text-2xl font-bold text-white font-mono">₹{analytics.revenue}</h3>
            <span className="text-[10px] text-emerald-400 font-semibold flex items-center gap-0.5">
              <TrendingUp className="w-3 h-3" /> Live computed
            </span>
          </div>
          <div className="p-3 bg-emerald-500/20 text-emerald-400 rounded-xl border border-emerald-500/20">
            <DollarSign className="w-5.5 h-5.5" />
          </div>
        </div>

        {/* Metric 2 */}
        <div className="glass-card rounded-2xl p-5 border border-white/5 flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] uppercase tracking-wider font-bold font-mono text-white/40">Orders Today</span>
            <h3 className="text-2xl font-bold text-white font-mono">{analytics.todayOrdersCount}</h3>
            <span className="text-[10px] text-orange-400 font-semibold font-mono">Syncing updates...</span>
          </div>
          <div className="p-3 bg-orange-500/20 text-orange-400 rounded-xl border border-orange-500/20">
            <ShoppingBag className="w-5.5 h-5.5" />
          </div>
        </div>

        {/* Metric 3 */}
        <div className="glass-card rounded-2xl p-5 border border-white/5 flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] uppercase tracking-wider font-bold font-mono text-white/40">Most Popular Today</span>
            <h3 className="text-sm font-semibold text-white truncate max-w-[160px]" title={analytics.mostOrdered}>
              {analytics.mostOrdered}
            </h3>
            <span className="text-[10px] text-white/30 font-mono">Based on orders</span>
          </div>
          <div className="p-3 bg-orange-500/20 text-orange-400 rounded-xl border border-orange-500/20">
            <TrendingUp className="w-5.5 h-5.5" />
          </div>
        </div>

        {/* Metric 4 */}
        <div className="glass-card rounded-2xl p-5 border border-white/5 flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] uppercase tracking-wider font-bold font-mono text-white/40">Critical Stock Alerts</span>
            <h3 className={`text-2xl font-bold font-mono ${analytics.lowStockCount > 0 ? "text-rose-400 animate-pulse" : "text-emerald-400"}`}>
              {analytics.lowStockCount} items
            </h3>
            <span className="text-[10px] text-white/30 font-mono">Stock level ≤ 5</span>
          </div>
          <div className={`p-3 rounded-xl border ${analytics.lowStockCount > 0 ? "bg-rose-500/20 text-rose-400 border-rose-500/20" : "bg-white/5 text-white/40 border-white/10"}`}>
            <Package className="w-5.5 h-5.5" />
          </div>
        </div>
      </div>

      {/* Main Split Layout: LEFT (Orders) / RIGHT (Inventory) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 flex-1">
        
        {/* LEFT COLUMN: ACTIVE ORDERS WORKSPACE - 7 cols */}
        <div className="lg:col-span-7 space-y-8">
          
          {/* SECTION 1: INCOMING PENDING BOOKINGS */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold font-display text-white flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-amber-400" />
                Incoming Real-time Bookings ({incomingOrders.length})
              </h2>
              {incomingOrders.length > 0 && (
                <span className="flex h-2 w-2 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
                </span>
              )}
            </div>

            {incomingOrders.length === 0 ? (
              <div className="text-center py-10 bg-white/2 rounded-2xl border border-dashed border-white/5 text-white/30 text-xs">
                Waiting for students to submit pre-bookings. Syncing live...
              </div>
            ) : (
              <div className="space-y-4">
                <AnimatePresence mode="popLayout">
                  {incomingOrders.map((order) => (
                    <motion.div
                      key={order.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="bg-white/3 border border-orange-500/20 rounded-2xl p-5 space-y-4 shadow-[0_10px_30px_rgba(0,0,0,0.1)]"
                    >
                      <div className="flex justify-between items-start gap-4">
                        <div>
                          <span className="text-sm font-semibold text-white">
                            Order #{order.id.slice(-5).toUpperCase()}
                          </span>
                          <span className="text-xs text-white/40 block mt-0.5">
                            By student: <strong className="text-gray-300 font-semibold">{order.studentName}</strong>
                          </span>
                        </div>
                        <span className="text-sm font-bold text-orange-400 font-mono">
                          ₹{order.totalAmount}
                        </span>
                      </div>

                      {/* Items */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-white/3 p-3 rounded-xl border border-white/5">
                        {order.items.map((it, i) => (
                          <div key={i} className="text-xs text-white/80 flex justify-between pr-2 font-mono">
                            <span>{it.name}</span>
                            <span className="text-orange-400 font-bold">×{it.qty}</span>
                          </div>
                        ))}
                      </div>

                      {/* Action Decision buttons */}
                      <div className="flex gap-2.5 justify-end pt-1">
                        <button
                          onClick={() => handleTransitionStatus(order.id, "pending", "reject")}
                          className="px-4 py-2 bg-rose-500/10 hover:bg-rose-500/25 border border-rose-500/20 text-rose-300 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Reject
                        </button>
                        <button
                          onClick={() => handleTransitionStatus(order.id, "pending", "accept")}
                          className="px-5 py-2.5 bg-gradient-to-r from-orange-600 to-orange-400 hover:opacity-90 text-white rounded-[28px] text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-lg shadow-orange-500/15 transition-all"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Accept Booking
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </div>

          {/* SECTION 2: ACTIVE ORDER PIPELINE (PREPARING / READY FOR PICKUP) */}
          <div className="space-y-4 pt-4 border-t border-white/5">
            <h2 className="text-lg font-bold font-display text-white flex items-center gap-2">
              <Package className="w-5 h-5 text-orange-400" />
              Kitchen Prep & Pickup Pipeline ({activePipelineOrders.length})
            </h2>

            {activePipelineOrders.length === 0 ? (
              <div className="text-center py-10 bg-white/2 rounded-2xl border border-dashed border-white/5 text-white/30 text-xs">
                No bookings in preparation right now. Accept incoming orders to load.
              </div>
            ) : (
              <div className="space-y-4">
                <AnimatePresence mode="popLayout">
                  {activePipelineOrders.map((order) => (
                    <motion.div
                      key={order.id}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, x: 20 }}
                      className="bg-white/3 border border-white/5 rounded-2xl p-5 space-y-4"
                    >
                      <div className="flex justify-between items-center pb-2.5 border-b border-white/5">
                        <div>
                          <div className="flex items-center gap-2.5">
                            <span className="text-sm font-semibold text-white">
                              Order #{order.id.slice(-5).toUpperCase()}
                            </span>
                            <span className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full ${
                              order.status === "accepted"
                                ? "bg-orange-500/20 text-orange-400 border border-orange-500/30"
                                : "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 animate-pulse"
                            }`}>
                              {order.status}
                            </span>
                          </div>
                          <span className="text-xs text-white/40 block mt-1 font-mono">
                            By {order.studentName} • ₹{order.totalAmount}
                          </span>
                        </div>

                        {/* Status step buttons */}
                        <div>
                          {order.status === "accepted" && (
                            <button
                              onClick={() => handleTransitionStatus(order.id, "accepted", "next")}
                              className="px-4 py-2.5 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 transition-all cursor-pointer"
                            >
                              Start Preparing
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {order.status === "preparing" && (
                            <button
                              onClick={() => handleTransitionStatus(order.id, "preparing", "next")}
                              className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 transition-all cursor-pointer animate-pulse"
                            >
                              Mark Ready
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {order.status === "ready" && (
                            <button
                              onClick={() => handleTransitionStatus(order.id, "ready", "next")}
                              className="px-4 py-2.5 bg-white hover:bg-white/90 text-[#121212] text-xs font-bold rounded-lg flex items-center gap-1.5 transition-all cursor-pointer shadow-[0_0_15px_rgba(255,255,255,0.4)]"
                            >
                              Complete Collection
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Items */}
                      <div className="flex flex-wrap gap-2">
                        {order.items.map((it, i) => (
                          <div key={i} className="text-xs bg-white/5 border border-white/5 px-2.5 py-1 rounded-lg text-white/85 font-mono">
                            {it.name} <strong className="text-orange-400 ml-1">×{it.qty}</strong>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </div>

          {/* SECTION 3: FILTERABLE ORDER HISTORY ARCHIVE */}
          <div className="space-y-4 pt-4 border-t border-white/5">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <h2 className="text-lg font-bold font-display text-white flex items-center gap-2">
                <Filter className="w-5 h-5 text-gray-400" />
                Pre-booking Records History
              </h2>

              <div className="flex bg-white/5 p-1 rounded-xl border border-white/5 overflow-x-auto scrollbar-none">
                {["all", "pending", "accepted", "preparing", "ready", "collected", "rejected"].map((stat) => (
                  <button
                    key={stat}
                    onClick={() => setStatusFilter(stat)}
                    className={`px-2.5 py-1.5 text-[10px] font-bold uppercase rounded-lg transition-all shrink-0 cursor-pointer ${
                      statusFilter === stat
                        ? "bg-orange-500/20 text-orange-400 border border-orange-500/20"
                        : "text-white/40 hover:text-white/60"
                    }`}
                  >
                    {stat}
                  </button>
                ))}
              </div>
            </div>

            {displayedHistoricalOrders.length === 0 ? (
              <div className="text-center py-8 bg-white/2 rounded-2xl border border-white/5 text-white/30 text-xs">
                No orders match selected status filter.
              </div>
            ) : (
              <div className="max-h-[300px] overflow-y-auto pr-1 space-y-2.5">
                {displayedHistoricalOrders.map((order) => (
                  <div
                    key={order.id}
                    className="bg-white/3 border border-white/5 p-4 rounded-xl flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white">#{order.id.slice(-5).toUpperCase()}</span>
                        <span className="text-white/40">{order.studentName}</span>
                      </div>
                      <span className="text-[10px] text-white/30 block mt-1 font-mono">
                        {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • {order.items.length} item(s)
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="font-bold text-orange-400 font-mono">₹{order.totalAmount}</span>
                      <span className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded ${
                        order.status === "collected"
                          ? "bg-white/5 text-white/40 border border-white/5"
                          : order.status === "rejected"
                          ? "bg-rose-500/20 text-rose-400 border border-rose-500/20"
                          : "bg-orange-500/20 text-orange-400 border border-orange-500/20"
                      }`}>
                        {order.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

        {/* RIGHT COLUMN: CANTEEN MENU INVENTORY MANAGER - 5 cols */}
        <div className="lg:col-span-5 space-y-6">
          <div className="glass-card rounded-[32px] p-6 space-y-5">
            
            <div className="flex justify-between items-center border-b border-white/5 pb-4">
              <h2 className="text-lg font-bold font-display text-white flex items-center gap-2">
                <Package className="w-5 h-5 text-orange-400" />
                Canteen Inventory
              </h2>
              <button
                onClick={handleOpenAdd}
                className="px-4 py-2 bg-gradient-to-r from-orange-600 to-orange-400 hover:opacity-90 text-white text-xs font-bold rounded-[20px] flex items-center gap-1.5 cursor-pointer shadow-lg shadow-orange-500/10 transition-all"
              >
                <PlusCircle className="w-4 h-4" />
                Add Item
              </button>
            </div>

            {/* Inventory search bar */}
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
              <input
                type="text"
                value={inventorySearch}
                onChange={(e) => setInventorySearch(e.target.value)}
                placeholder="Search inventory..."
                className="w-full bg-white/3 border border-white/5 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-white/30 focus:outline-none focus:border-orange-500/50 transition-all font-sans"
              />
            </div>

            {/* Inventory Table */}
            <div className="max-h-[500px] overflow-y-auto pr-1">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/5 text-[10px] uppercase tracking-wider font-bold text-white/40">
                    <th className="py-3 font-mono">Item Name</th>
                    <th className="py-3 font-mono text-center">Stock</th>
                    <th className="py-3 font-mono text-right">Price</th>
                    <th className="py-3 font-mono text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-xs">
                  {filteredInventory.map((item) => (
                    <tr key={item.id} className="hover:bg-white/2 transition-colors">
                      <td className="py-3.5 pr-2">
                        <p className="font-bold text-white">{item.name}</p>
                        <span className="text-[9px] text-orange-400 uppercase font-mono font-bold">{item.category}</span>
                      </td>
                      <td className="py-3.5 text-center">
                        <span className={`text-[10px] font-bold font-mono px-2.5 py-0.5 rounded-full ${
                          item.stock === 0
                            ? "bg-rose-500/20 text-rose-300 border border-rose-500/30"
                            : item.stock <= 5
                            ? "bg-amber-500/20 text-amber-300 border border-amber-500/30 font-extrabold animate-pulse"
                            : "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                        }`}>
                          {item.stock} qty
                        </span>
                      </td>
                      <td className="py-3.5 text-right font-bold text-orange-400 font-mono">
                        ₹{item.price}
                      </td>
                      <td className="py-3.5 text-right">
                        <div className="flex gap-1.5 justify-end">
                          <button
                            onClick={() => handleOpenEdit(item)}
                            className="p-2 bg-white/5 hover:bg-orange-500/20 text-orange-400 hover:text-white border border-white/5 rounded-lg transition-colors cursor-pointer"
                            title="Edit"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteItem(item.id)}
                            className="p-2 bg-white/5 hover:bg-rose-500/20 text-rose-400 hover:text-white border border-white/5 rounded-lg transition-colors cursor-pointer"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

          </div>
        </div>

      </div>

      {/* INVENTORY ADD/EDIT GLASS MORPHISM MODAL */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Modal Overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-[#0a0a0a]/85 backdrop-blur-md"
            />

            {/* Modal Body Card */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="w-full max-w-md bg-[#121212]/95 border border-white/5 rounded-[32px] p-8 relative z-10 overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.8)]"
            >
              <div className="flex justify-between items-center border-b border-white/5 pb-4 mb-6">
                <h3 className="text-xl font-bold font-display text-white">
                  {editingItem?.id ? "Edit Menu Item" : "Create New Menu Item"}
                </h3>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="text-xs font-bold text-white/40 hover:text-white transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>

              {saveError && (
                <div className="bg-rose-500/10 border border-rose-500/15 text-rose-300 text-xs p-3 rounded-xl mb-5 flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{saveError}</span>
                </div>
              )}

              <form onSubmit={handleSaveItem} className="space-y-5">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-white/60" htmlFor="item-name">
                    Item Name
                  </label>
                  <input
                    id="item-name"
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="e.g. Garlic Bread Plate"
                    className="w-full bg-white/3 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-white/20 focus:outline-none focus:border-orange-500/50 transition-all focus:ring-1 focus:ring-orange-500/20"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-white/60" htmlFor="item-price">
                      Price (₹)
                    </label>
                    <input
                      id="item-price"
                      type="number"
                      required
                      min={0}
                      value={formPrice}
                      onChange={(e) => setFormPrice(Number(e.target.value))}
                      className="w-full bg-white/3 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-orange-500/50 transition-all font-mono focus:ring-1 focus:ring-orange-500/20"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-white/60" htmlFor="item-stock">
                      Initial Stock
                    </label>
                    <input
                      id="item-stock"
                      type="number"
                      required
                      min={0}
                      value={formStock}
                      onChange={(e) => setFormStock(Number(e.target.value))}
                      className="w-full bg-white/3 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-orange-500/50 transition-all font-mono focus:ring-1 focus:ring-orange-500/20"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-white/60" htmlFor="item-cat">
                    Menu Category
                  </label>
                  <select
                    id="item-cat"
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full bg-neutral-900 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-orange-500/50 transition-all cursor-pointer focus:ring-1 focus:ring-orange-500/20"
                  >
                    <option value="Snacks">Snacks</option>
                    <option value="Main Course">Main Course</option>
                    <option value="Beverages">Beverages</option>
                    <option value="Dessert">Dessert</option>
                  </select>
                </div>

                <div className="flex gap-3 justify-end pt-4">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-5 py-2.5 bg-white/5 border border-white/5 hover:bg-white/10 text-white/70 hover:text-white rounded-[20px] text-xs font-bold cursor-pointer transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saveLoading}
                    className="px-6 py-2.5 bg-gradient-to-r from-orange-600 to-orange-400 hover:opacity-90 text-white rounded-[20px] text-xs font-extrabold cursor-pointer shadow-lg shadow-orange-500/10 transition-all"
                  >
                    {saveLoading ? "Saving..." : "Save Menu Item"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
