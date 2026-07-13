import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  ShoppingBag, Trash2, ChevronRight, Sparkles, Check, 
  Search, Clock, ClipboardList, LogOut, Coffee, ArrowUpRight, Plus, Minus
} from "lucide-react";
import { MenuItem, Order, User, CartItem, OrderStatus } from "../types.js";
import { api } from "../lib/api.js";

interface StudentMenuProps {
  user: User;
  onLogout: () => void;
  menuItems: MenuItem[];
  orders: Order[];
  onPlaceOrderSuccess: (order: Order) => void;
  liveNotification: { title: string; message: string; timestamp: string } | null;
}

export default function StudentMenu({
  user,
  onLogout,
  menuItems,
  orders,
  onPlaceOrderSuccess,
  liveNotification
}: StudentMenuProps) {
  const [activeTab, setActiveTab] = useState<"menu" | "orders">("menu");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Keep track of previous stock states to trigger custom real-time change pulse animations!
  const prevStocks = useRef<Record<string, number>>({});
  const [pulsingItems, setPulsingItems] = useState<Record<string, "increase" | "decrease" | null>>({});

  useEffect(() => {
    // Look for changes in menuItems stock values
    const newPulsing: Record<string, "increase" | "decrease" | null> = {};
    let hasChanges = false;

    menuItems.forEach((item) => {
      const prev = prevStocks.current[item.id];
      if (prev !== undefined && prev !== item.stock) {
        newPulsing[item.id] = item.stock > prev ? "increase" : "decrease";
        hasChanges = true;
      }
      prevStocks.current[item.id] = item.stock;
    });

    if (hasChanges) {
      setPulsingItems((prev) => ({ ...prev, ...newPulsing }));
      // Clear pulses after animation duration (1.2s)
      const timer = setTimeout(() => {
        setPulsingItems({});
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [menuItems]);

  // Sync cart quantities to ensure they never exceed live stock updates!
  useEffect(() => {
    setCart((prevCart) => {
      let changed = false;
      const updated = prevCart.map((cartItem) => {
        const liveItem = menuItems.find((m) => m.id === cartItem.menuItem.id);
        if (!liveItem) return null; // removed from menu
        if (cartItem.qty > liveItem.stock) {
          changed = true;
          return { ...cartItem, menuItem: liveItem, qty: liveItem.stock };
        }
        return { ...cartItem, menuItem: liveItem };
      }).filter(Boolean) as CartItem[];

      // Filter out items that have 0 stock now
      const final = updated.filter((item) => item.qty > 0);
      if (final.length !== updated.length) changed = true;

      return changed ? final : prevCart;
    });
  }, [menuItems]);

  const addToCart = (item: MenuItem) => {
    if (item.stock <= 0) return;
    setCart((prev) => {
      const existing = prev.find((i) => i.menuItem.id === item.id);
      if (existing) {
        if (existing.qty >= item.stock) return prev; // Cannot exceed stock
        return prev.map((i) =>
          i.menuItem.id === item.id ? { ...i, qty: i.qty + 1 } : i
        );
      }
      return [...prev, { menuItem: item, qty: 1 }];
    });
  };

  const updateCartQty = (itemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.menuItem.id !== itemId) return item;
          const newQty = item.qty + delta;
          if (newQty <= 0) return null;
          if (newQty > item.menuItem.stock) return item; // Cannot exceed stock
          return { ...item, qty: newQty };
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const removeFromCart = (itemId: string) => {
    setCart((prev) => prev.filter((i) => i.menuItem.id !== itemId));
  };

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    setSubmittingOrder(true);
    setErrorMessage(null);

    const orderItems = cart.map((i) => ({
      itemId: i.menuItem.id,
      name: i.menuItem.name,
      qty: i.qty,
      price: i.menuItem.price
    }));

    try {
      const newOrder = await api.placeOrder(user.uid, user.name, orderItems);
      onPlaceOrderSuccess(newOrder);
      setCart([]); // Clear cart
      setActiveTab("orders"); // View orders timeline
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to place order. Please review stock.");
    } finally {
      setSubmittingOrder(false);
    }
  };

  // Filter menu
  const categories = ["All", "Snacks", "Main Course", "Beverages", "Dessert"];
  const filteredMenu = menuItems.filter((item) => {
    const matchesCategory = categoryFilter === "All" || item.category === categoryFilter;
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const cartTotal = cart.reduce((sum, item) => sum + item.menuItem.price * item.qty, 0);

  // Stepper helper for order statuses
  const statusSteps: { key: OrderStatus; label: string; desc: string }[] = [
    { key: "pending", label: "Pending", desc: "Placed & waiting for confirmation" },
    { key: "accepted", label: "Accepted", desc: "Approved by kitchen team" },
    { key: "preparing", label: "Preparing", desc: "Chef is preparing your meal" },
    { key: "ready", label: "Ready", desc: "Pick up from counter" },
    { key: "collected", label: "Collected", desc: "Enjoy your meal!" }
  ];

  const getStatusIndex = (status: OrderStatus) => {
    if (status === "rejected") return -1;
    return statusSteps.findIndex((step) => step.key === status);
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-4 py-6 md:py-8 min-h-screen flex flex-col">
      {/* Student View Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8 border-b border-white/5 pb-6">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-orange-500 rounded-2xl flex items-center justify-center shadow-[0_0_20px_rgba(249,115,22,0.4)]">
              <span className="font-black text-xl text-white">CG</span>
            </div>
            <div>
              <h1 className="text-3xl font-light tracking-tight text-white">
                CanteenGo <span className="font-bold text-orange-400">Hub</span>
              </h1>
              <p className="text-white/40 text-xs mt-0.5">
                Logged in as <strong className="text-gray-300 font-semibold">{user.name}</strong> • Canteen busy, prep: 10-15m
              </p>
            </div>
          </div>
        </div>

        {/* Tab Controls + Logout */}
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="flex bg-white/5 p-1 rounded-xl border border-white/5 w-full md:w-auto">
            <button
              onClick={() => setActiveTab("menu")}
              className={`flex-1 md:flex-initial flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                activeTab === "menu"
                  ? "bg-orange-500/20 text-orange-400 border border-orange-500/20"
                  : "text-white/40 hover:text-white/60"
              }`}
            >
              <Coffee className="w-4 h-4" />
              Pre-book Menu
            </button>
            <button
              onClick={() => setActiveTab("orders")}
              className={`flex-1 md:flex-initial flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                activeTab === "orders"
                  ? "bg-orange-500/20 text-orange-400 border border-orange-500/20"
                  : "text-white/40 hover:text-white/60"
              }`}
            >
              <ClipboardList className="w-4 h-4" />
              Active Orders
              {orders.filter((o) => o.status !== "collected" && o.status !== "rejected").length > 0 && (
                <span className="bg-orange-500 text-white text-[10px] w-4.5 h-4.5 rounded-full flex items-center justify-center font-bold animate-pulse shadow-[0_0_10px_rgba(249,115,22,0.5)]">
                  {orders.filter((o) => o.status !== "collected" && o.status !== "rejected").length}
                </span>
              )}
            </button>
          </div>
          <button
            onClick={onLogout}
            className="p-2.5 bg-rose-500/10 hover:bg-rose-500/25 border border-rose-500/20 text-rose-300 rounded-xl transition-all cursor-pointer shrink-0"
            title="Log Out"
          >
            <LogOut className="w-4.5 h-4.5" />
          </button>
        </div>
      </div>

      {/* Main Grid Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start flex-1">
        {activeTab === "menu" ? (
          <>
            {/* LEFT: Menu items selection - 8 cols */}
            <div className="lg:col-span-8 space-y-6">
              {/* Category filters & Search */}
              <div className="flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center bg-white/3 p-3 rounded-2xl border border-white/5 backdrop-blur-sm">
                {/* Search Bar */}
                <div className="relative flex-1">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search delicious meals..."
                    className="w-full bg-white/5 border border-white/5 rounded-xl pl-10 pr-4 py-2 text-sm text-white placeholder-white/30 focus:outline-none focus:border-orange-500/50 transition-all"
                  />
                </div>

                {/* Categories */}
                <div className="flex gap-1 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setCategoryFilter(cat)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all shrink-0 cursor-pointer ${
                        categoryFilter === cat
                          ? "bg-orange-500/20 text-orange-400 border border-orange-500/20"
                          : "text-white/40 hover:text-white/60"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Items Grid */}
              {filteredMenu.length === 0 ? (
                <div className="text-center py-20 bg-white/2 rounded-2xl border border-dashed border-white/5">
                  <Coffee className="w-12 h-12 text-white/20 mx-auto mb-4 stroke-1" />
                  <h3 className="text-lg font-bold text-white/50 font-display">No food items found</h3>
                  <p className="text-sm text-white/30 mt-1">Try adjusting your filters or search keywords</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6" id="menu-grid">
                  <AnimatePresence mode="popLayout">
                    {filteredMenu.map((item) => {
                      const pulseState = pulsingItems[item.id];
                      const outOfStock = item.stock <= 0;

                      // Stock glow selector
                      let stockBadgeClass = "";
                      if (outOfStock) {
                        stockBadgeClass = "bg-rose-500/20 text-rose-400 border-rose-500/30 shadow-[0_0_15px_rgba(239,68,68,0.2)]";
                      } else if (item.stock <= 5) {
                        stockBadgeClass = "bg-orange-500/20 text-orange-400 border-orange-500/30 shadow-[0_0_15px_rgba(249,115,22,0.3)] animate-pulse";
                      } else {
                        stockBadgeClass = "bg-emerald-500/20 text-emerald-400 border-emerald-500/30 shadow-[0_0_15px_rgba(34,197,94,0.3)]";
                      }

                      return (
                        <motion.div
                          key={item.id}
                          layout
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.95 }}
                          transition={{ duration: 0.3 }}
                          className={`glass-card rounded-[32px] p-6 flex flex-col justify-between relative overflow-hidden transition-all ${
                            outOfStock ? "opacity-40 grayscale" : ""
                          } ${
                            pulseState === "increase"
                              ? "border-emerald-500/40 ring-1 ring-emerald-500/20"
                              : pulseState === "decrease"
                              ? "border-orange-500/40 ring-1 ring-orange-500/20"
                              : "hover:border-orange-500/30"
                          }`}
                        >
                          {/* Real-time sync visual pulse animation */}
                          <AnimatePresence>
                            {pulseState && (
                              <motion.div
                                initial={{ opacity: 0.7, scale: 1 }}
                                animate={{ opacity: 0, scale: 1.05 }}
                                exit={{ opacity: 0 }}
                                className={`absolute inset-0 pointer-events-none rounded-[32px] border-2 ${
                                  pulseState === "increase" ? "border-emerald-500" : "border-orange-500"
                                }`}
                                transition={{ duration: 0.8 }}
                              />
                            )}
                          </AnimatePresence>

                          <div>
                            {/* Card top details */}
                            <div className="flex justify-between items-start gap-2 mb-4 relative z-10">
                              <span className="text-[10px] font-mono tracking-widest uppercase bg-white/5 border border-white/5 px-2.5 py-1 rounded-md text-white/40">
                                {item.category}
                              </span>
                              <span className={`text-[10px] font-bold border px-3 py-1 rounded-full ${stockBadgeClass}`}>
                                {outOfStock ? "OUT OF STOCK" : `${item.stock} LEFT`}
                              </span>
                            </div>

                            {/* Food visual simulation block matching geometric design HTML */}
                            <div className="h-32 w-full bg-gradient-to-br from-white/3 to-white/1 border border-white/5 rounded-2xl mb-4 overflow-hidden relative">
                              <div className="absolute inset-0 flex items-center justify-center">
                                <div className="w-24 h-24 rounded-full bg-white/5 border border-white/10 flex items-center justify-center shadow-inner">
                                  <div className={`w-16 h-16 rounded-full blur-sm ${
                                    outOfStock ? "bg-rose-500/10 border-rose-500/20" : "bg-orange-500/10 border-orange-500/20"
                                  }`} />
                                </div>
                              </div>
                            </div>

                            {/* Title & Price */}
                            <div className="flex justify-between items-start mt-2">
                              <div>
                                <h3 className="font-semibold text-lg text-white">
                                  {item.name}
                                </h3>
                                <p className="text-xs text-white/30">Canteen | Freshly Prepared</p>
                              </div>
                              <p className="font-mono font-bold text-lg text-orange-400">₹{item.price}</p>
                            </div>
                          </div>

                          <div className="mt-5 pt-3 border-t border-white/5">
                            <button
                              disabled={outOfStock}
                              onClick={() => addToCart(item)}
                              className={`w-full py-3 rounded-xl font-medium transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                                outOfStock
                                  ? "bg-white/5 text-white/20 border border-white/5 cursor-not-allowed"
                                  : "bg-white/5 hover:bg-orange-500 hover:text-white border border-white/10 text-white"
                              }`}
                            >
                              {outOfStock ? "Unavailable" : "Add to Tray"}
                              {!outOfStock && <Plus className="w-4 h-4" />}
                            </button>
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>
              )}
            </div>

            {/* RIGHT: Modern Floating Cart - 4 cols */}
            <div className="lg:col-span-4 lg:sticky lg:top-8">
              <div className="glass-card rounded-[32px] p-6 space-y-6">
                <div className="flex items-center justify-between border-b border-white/5 pb-4">
                  <h2 className="text-lg font-light tracking-tight text-white flex items-center gap-2">
                    <ShoppingBag className="w-5 h-5 text-orange-400" />
                    Pre-booking Tray
                  </h2>
                  <span className="bg-orange-500/10 text-orange-400 text-xs font-semibold px-2.5 py-0.5 rounded-full border border-orange-500/20">
                    {cart.reduce((sum, item) => sum + item.qty, 0)} items
                  </span>
                </div>

                {errorMessage && (
                  <div className="bg-red-500/10 border border-red-500/20 text-red-200 text-xs p-3 rounded-lg flex items-start gap-2">
                    <span>{errorMessage}</span>
                  </div>
                )}

                {cart.length === 0 ? (
                  <div className="text-center py-12 text-white/20 space-y-3">
                    <div className="w-16 h-16 rounded-full bg-white/3 flex items-center justify-center mx-auto mb-2 border border-white/5">
                      <ShoppingBag className="w-6 h-6 text-white/40" />
                    </div>
                    <p className="text-sm font-semibold text-white/50">Your pre-booking tray is empty</p>
                    <p className="text-xs text-white/30">Select foods from the menu grid to load the tray.</p>
                  </div>
                ) : (
                  <>
                    <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
                      <AnimatePresence initial={false}>
                        {cart.map((item) => (
                          <motion.div
                            key={item.menuItem.id}
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            className="bg-white/3 border border-white/5 p-3 rounded-xl flex justify-between items-center"
                          >
                            <div className="space-y-0.5">
                              <h4 className="text-xs font-semibold text-white leading-tight">
                                {item.menuItem.name}
                              </h4>
                              <p className="text-[11px] font-mono text-orange-400">
                                ₹{item.menuItem.price} × {item.qty} = ₹{item.menuItem.price * item.qty}
                              </p>
                            </div>

                            <div className="flex items-center gap-2">
                              {/* Quantity Controls */}
                              <div className="flex items-center bg-white/5 rounded-lg border border-white/5">
                                <button
                                  onClick={() => updateCartQty(item.menuItem.id, -1)}
                                  className="p-1.5 text-white/40 hover:text-white transition-colors"
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <span className="text-xs font-bold text-white px-1 w-4 text-center font-mono">
                                  {item.qty}
                                </span>
                                <button
                                  onClick={() => updateCartQty(item.menuItem.id, 1)}
                                  disabled={item.qty >= item.menuItem.stock}
                                  className="p-1.5 text-white/40 hover:text-white transition-colors disabled:opacity-35"
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                              </div>

                              {/* Remove */}
                              <button
                                onClick={() => removeFromCart(item.menuItem.id)}
                                className="p-1.5 bg-rose-500/5 hover:bg-rose-500/20 border border-rose-500/10 text-rose-400 rounded-lg transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </motion.div>
                        ))}
                      </AnimatePresence>
                    </div>

                    {/* Check out calculation */}
                    <div className="border-t border-white/5 pt-4 space-y-3">
                      <div className="flex justify-between text-xs text-white/40 font-medium">
                        <span>Pre-booking Subtotal</span>
                        <span className="font-mono">₹{cartTotal}</span>
                      </div>
                      <div className="flex justify-between text-xs text-white/40 font-medium">
                        <span>CGST & SGST (0%)</span>
                        <span className="font-mono">₹0.00</span>
                      </div>
                      <div className="flex justify-between text-sm font-bold text-white border-t border-white/5 pt-2 font-display">
                        <span>Total Payable</span>
                        <span className="text-orange-400 text-lg font-mono">₹{cartTotal}</span>
                      </div>

                      <button
                        onClick={handleCheckout}
                        disabled={submittingOrder}
                        className="w-full py-3.5 bg-gradient-to-r from-orange-600 to-orange-400 text-white font-bold rounded-[28px] text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-[0_20px_40px_rgba(249,115,22,0.15)] hover:shadow-[0_20px_50px_rgba(249,115,22,0.25)] transition-all disabled:opacity-50"
                      >
                        {submittingOrder ? (
                          <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        ) : (
                          <>
                            Confirm Pre-Booking
                            <ChevronRight className="w-4 h-4" />
                          </>
                        )}
                      </button>
                      <span className="text-[10px] text-white/20 block text-center uppercase tracking-wider font-mono">
                        No online payment required. Pay on collection.
                      </span>
                    </div>
                  </>
                )}
              </div>
            </div>
          </>
        ) : (
          /* ACTIVE STUDENT ORDERS TIMELINE VIEW */
          <div className="lg:col-span-12 space-y-6">
            <h2 className="text-xl font-bold font-display text-white mb-4 flex items-center gap-2">
              <ClipboardList className="w-5.5 h-5.5 text-orange-400" />
              Pre-booked Orders & Status Steppers
            </h2>

            {orders.length === 0 ? (
              <div className="text-center py-20 bg-white/2 rounded-2xl border border-dashed border-white/5">
                <ClipboardList className="w-12 h-12 text-white/20 mx-auto mb-4 stroke-1" />
                <h3 className="text-base font-bold text-white/50 font-display">No active pre-bookings</h3>
                <p className="text-xs text-white/30 mt-1">Place an order from the Canteen Menu to monitor live updates.</p>
                <button
                  onClick={() => setActiveTab("menu")}
                  className="mt-4 px-5 py-2.5 bg-orange-500/15 hover:bg-orange-500/25 border border-orange-500/25 text-orange-400 rounded-lg text-xs font-bold transition-all cursor-pointer"
                >
                  View Canteen Menu
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                {orders.map((order) => {
                  const statusIdx = getStatusIndex(order.status);
                  const isRejected = order.status === "rejected";

                  return (
                    <motion.div
                      key={order.id}
                      layout
                      className="glass-card rounded-[32px] p-6 border border-white/5 space-y-6"
                    >
                      {/* Order top details */}
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-white/5">
                        <div>
                          <div className="flex items-center gap-2.5">
                            <span className="text-sm font-bold text-white">
                              Order #{order.id.slice(-5).toUpperCase()}
                            </span>
                            <span className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full ${
                              order.status === "pending"
                                ? "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                                : order.status === "accepted" || order.status === "preparing"
                                ? "bg-orange-500/20 text-orange-400 border border-orange-500/30 animate-pulse"
                                : order.status === "ready"
                                ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 shadow-[0_0_15px_rgba(34,197,94,0.3)]"
                                : order.status === "collected"
                                ? "bg-white/5 text-white/40 border border-white/5"
                                : "bg-rose-500/20 text-rose-400 border border-rose-500/30"
                            }`}>
                              {order.status}
                            </span>
                          </div>
                          <span className="text-xs text-white/40 block mt-1 font-mono">
                            Pre-booked: {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>

                        {/* Order calculation overview */}
                        <div className="flex items-baseline gap-4">
                          <div className="text-left sm:text-right">
                            <p className="text-[10px] text-white/40 uppercase font-mono tracking-wider">Total Value</p>
                            <span className="text-lg font-bold text-orange-400 font-mono">₹{order.totalAmount}</span>
                          </div>
                        </div>
                      </div>

                      {/* Items Ordered */}
                      <div className="bg-white/3 p-4 rounded-2xl border border-white/5">
                        <span className="text-[10px] text-white/40 uppercase tracking-wider font-mono font-bold block mb-2.5">Items Ordered:</span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                          {order.items.map((it, idx) => (
                            <div key={idx} className="flex justify-between items-center text-xs bg-white/5 px-3 py-2 rounded-xl border border-white/5">
                              <span className="text-white/80 font-medium truncate pr-2">{it.name}</span>
                              <span className="text-orange-400 font-bold shrink-0 font-mono">x {it.qty}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* 3D-ish connected timeline stepper status */}
                      <div className="pt-4 overflow-x-auto scrollbar-none">
                        {isRejected ? (
                          <div className="bg-rose-500/5 border border-rose-500/15 p-4 rounded-xl flex items-center gap-3">
                            <span className="w-2.5 h-2.5 bg-rose-500 rounded-full animate-ping" />
                            <p className="text-xs text-rose-300 font-medium">
                              <strong>Pre-booking Rejected:</strong> We are unable to confirm your booking at this time. Stock limits have been restored.
                            </p>
                          </div>
                        ) : (
                          <div className="min-w-[650px] relative py-4 px-2">
                            {/* Connector line background */}
                            <div className="absolute top-8 left-[10%] right-[10%] h-1 bg-white/5 rounded z-0" />
                            {/* Animated progress connector line */}
                            <div
                              className="absolute top-8 left-[10%] h-1 bg-gradient-to-r from-orange-500 to-emerald-400 rounded z-0 transition-all duration-700"
                              style={{
                                width: `${(statusIdx / (statusSteps.length - 1)) * 80}%`
                              }}
                            />

                            {/* Timeline Stepper Nodes */}
                            <div className="relative z-10 flex justify-between">
                              {statusSteps.map((step, idx) => {
                                const isCompleted = idx <= statusIdx;
                                const isActive = idx === statusIdx;

                                return (
                                  <div key={step.key} className="flex flex-col items-center w-[18%]">
                                    {/* Glowing Node Button */}
                                    <div
                                      className={`w-9 h-9 rounded-full flex items-center justify-center border-2 transition-all duration-500 ${
                                        isActive
                                          ? "bg-orange-500 text-white border-orange-400 shadow-[0_0_15px_rgba(249,115,22,0.8)] scale-110"
                                          : isCompleted
                                          ? "bg-emerald-500/20 text-emerald-300 border-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.3)]"
                                          : "bg-white/5 text-white/20 border-white/10"
                                      }`}
                                    >
                                      {isCompleted && !isActive ? (
                                        <Check className="w-4 h-4" />
                                      ) : (
                                        <span className="text-xs font-extrabold font-mono">{idx + 1}</span>
                                      )}
                                    </div>

                                    {/* Labels */}
                                    <span className={`text-[11px] font-bold mt-2 ${
                                      isActive ? "text-orange-400 font-extrabold" : isCompleted ? "text-emerald-400" : "text-white/30"
                                    }`}>
                                      {step.label}
                                    </span>
                                    <span className="text-[9px] text-white/20 text-center mt-1 font-sans hidden md:block leading-normal">
                                      {step.desc}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Real-time Dynamic Live Notification Feed / Logger */}
      <AnimatePresence>
        {liveNotification && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            className="fixed bottom-6 right-6 z-50 max-w-sm w-full bg-[#121212]/95 border border-orange-500/30 text-white p-4 rounded-2xl shadow-[0_15px_40px_rgba(0,0,0,0.6)] backdrop-blur-xl flex gap-3.5 items-start"
          >
            <div className="bg-orange-500/20 p-2 border border-orange-500/30 rounded-xl text-orange-400 shrink-0">
              <Sparkles className="w-4.5 h-4.5 animate-spin" style={{ animationDuration: '6s' }} />
            </div>
            <div className="space-y-1 overflow-hidden flex-1">
              <h5 className="text-xs font-bold text-orange-400 flex items-center gap-1.5 leading-none">
                Live Server Update
                <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping" />
              </h5>
              <p className="text-xs text-gray-100 font-semibold truncate">
                {liveNotification.title}
              </p>
              <p className="text-[10px] text-white/40 leading-tight">
                {liveNotification.message}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
