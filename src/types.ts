export interface User {
  uid: string;
  name: string;
  email: string;
  role: 'student' | 'staff';
}

export interface MenuItem {
  id: string;
  name: string;
  price: number;
  category: string;
  stock: number;
  isAvailable: boolean; // Derived: stock > 0
  updatedAt: string;
}

export interface OrderItem {
  itemId: string;
  name: string;
  qty: number;
  price: number;
}

export type OrderStatus = 'pending' | 'accepted' | 'rejected' | 'preparing' | 'ready' | 'collected';

export interface Order {
  id: string;
  studentId: string;
  studentName: string;
  items: OrderItem[];
  totalAmount: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CartItem {
  menuItem: MenuItem;
  qty: number;
}

export interface ServerUpdateMessage {
  type: 'init' | 'menu_update' | 'order_update' | 'notification';
  menuItems?: MenuItem[];
  orders?: Order[];
  notification?: {
    title: string;
    message: string;
    timestamp: string;
  };
}
