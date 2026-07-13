import { useState, useEffect } from "react";
import { User, MenuItem, Order } from "./types.js";
import { api, subscribeToUpdates } from "./lib/api.js";
import AuthScreen from "./components/AuthScreen.tsx";
import StudentMenu from "./components/StudentMenu.tsx";
import StaffDashboard from "./components/StaffDashboard.tsx";

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [liveNotification, setLiveNotification] = useState<{
    title: string;
    message: string;
    timestamp: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  // Restore session and fetch initial states
  useEffect(() => {
    async function restoreSession() {
      const stored = api.getCurrentUser();
      if (stored) {
        try {
          // Verify user still exists / sync profile
          const profile = await api.getMe(stored.uid);
          setCurrentUser(profile);

          // Get initial menu list
          const menu = await api.getMenu();
          setMenuItems(menu);

          // Get initial order list (scoped appropriately)
          const ords = await api.getOrders(profile.role === "student" ? profile.uid : undefined);
          setOrders(ords);
        } catch (err) {
          console.error("Session restoration error:", err);
          api.logout();
          setCurrentUser(null);
        }
      }
      setLoading(false);
    }
    restoreSession();
  }, []);

  // Connect to the Real-Time Broadcast Server-Sent Events stream when logged in!
  useEffect(() => {
    if (!currentUser) return;

    // Establish real-time stream subscription listener
    const unsubscribe = subscribeToUpdates((update) => {
      if (update.type === "init") {
        if (update.menuItems) {
          setMenuItems(update.menuItems);
        }
        if (update.orders) {
          const filtered = currentUser.role === "student"
            ? update.orders.filter((o) => o.studentId === currentUser.uid)
            : update.orders;
          setOrders(filtered);
        }
      } else if (update.type === "menu_update") {
        if (update.menuItems) {
          setMenuItems(update.menuItems);
        }
      } else if (update.type === "order_update") {
        if (update.orders) {
          const filtered = currentUser.role === "student"
            ? update.orders.filter((o) => o.studentId === currentUser.uid)
            : update.orders;
          setOrders(filtered);
        }
      } else if (update.type === "notification" && update.notification) {
        setLiveNotification(update.notification);
        // Automatically hide the toast alert after 4.5 seconds
        const timer = setTimeout(() => {
          setLiveNotification(null);
        }, 4500);
        return () => clearTimeout(timer);
      }
    });

    return () => {
      unsubscribe();
    };
  }, [currentUser]);

  // Auth helper methods
  const handleAuthSuccess = async (user: User) => {
    setCurrentUser(user);
    setLoading(true);
    try {
      const menu = await api.getMenu();
      setMenuItems(menu);

      const ords = await api.getOrders(user.role === "student" ? user.uid : undefined);
      setOrders(ords);
    } catch (err) {
      console.error("Error loading workspace data:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    api.logout();
    setCurrentUser(null);
    setMenuItems([]);
    setOrders([]);
  };

  const handleOrderSuccess = (newOrder: Order) => {
    setOrders((prev) => [newOrder, ...prev]);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#08080a] flex flex-col items-center justify-center space-y-4">
        <div className="w-12 h-12 bg-orange-500 rounded-2xl flex items-center justify-center shadow-[0_0_20px_rgba(249,115,22,0.4)] animate-bounce">
          <span className="font-black text-xl text-white">CG</span>
        </div>
        <p className="text-xs font-mono tracking-wider text-orange-400/80 uppercase animate-pulse">
          Synchronizing CanteenGo Portal...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen text-slate-100 flex flex-col justify-between">
      {/* Active portal selector */}
      <main className="flex-1">
        {currentUser ? (
          currentUser.role === "staff" ? (
            <StaffDashboard
              user={currentUser}
              onLogout={handleLogout}
              menuItems={menuItems}
              orders={orders}
            />
          ) : (
            <StudentMenu
              user={currentUser}
              onLogout={handleLogout}
              menuItems={menuItems}
              orders={orders}
              onPlaceOrderSuccess={handleOrderSuccess}
              liveNotification={liveNotification}
            />
          )
        ) : (
          <AuthScreen onAuthSuccess={handleAuthSuccess} />
        )}
      </main>

      {/* Clean Aesthetic Footer */}
      <footer className="py-6 border-t border-white/5 text-center bg-slate-950/20">
        <span className="text-4xs font-mono text-gray-600 uppercase tracking-widest">
          CanteenGo Pre-booking Portal • Powered by Full-Stack Real-Time SSE Engine
        </span>
      </footer>
    </div>
  );
}
