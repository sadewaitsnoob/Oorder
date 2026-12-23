export type MenuCategory = "food" | "snack" | "drink";

export type MenuItem = {
  id: number;
  name: string;
  description: string | null;
  price: number;
  category: MenuCategory;
  image_url: string | null;
  is_available: boolean | number;
};

export type CartItem = {
  id: number;
  menu_id: number;
  name: string;
  price: number;
  quantity: number;
  line_total: number;
  is_available: boolean;
  image_url: string | null;
};

export type CartData = {
  id: number;
  items: CartItem[];
  subtotal: number;
};

export type GuestSession = {
  guestSessionId: string;
  guestToken: string;
  expiresInHours: number;
  tableId: number;
};

export type PaymentMethod = "cash" | "transfer";

export type OrderStatus =
  | "pending_payment"
  | "confirmed"
  | "preparing"
  | "ready"
  | "completed"
  | "cancelled";

export type PaymentStatus = "unpaid" | "submitted" | "verified" | "rejected";

export type CheckoutResult = {
  id: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  total: number;
  trackingToken: string;
};

export type TrackedOrder = {
  id: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  payment: {
    method: PaymentMethod;
    status: PaymentStatus;
    rejectionReason: string | null;
  } | null;
  total: number;
  customerName: string | null;
  notes: string | null;
  createdAt: string;
  items: {
    product_name: string;
    unit_price: number;
    quantity: number;
  }[];
  history: {
    status: string;
    note: string | null;
    created_at: string;
  }[];
};
