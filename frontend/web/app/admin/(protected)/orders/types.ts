export type OrderStatus =
  | "pending_payment"
  | "confirmed"
  | "preparing"
  | "ready"
  | "completed"
  | "cancelled"

export type PaymentStatus =
  | "unpaid"
  | "submitted"
  | "verified"
  | "rejected"

export type PaymentMethod = "cash" | "transfer"

export type AdminOrderItem = {
  product_name: string
  unit_price: number | string
  quantity: number
}

export type AdminOrderPayment = {
  id: number
  order_id: number
  method: PaymentMethod
  status: PaymentStatus
  rejection_reason: string | null
} | null

export type AdminOrder = {
  id: number
  status: OrderStatus
  payment_status: PaymentStatus
  total_amount: number | string
  customer_name: string | null
  notes: string | null
  created_at: string
  items: AdminOrderItem[]
  payment: AdminOrderPayment
}

export type AdminOrdersResponse = {
  items: AdminOrder[]
  pagination: {
    page: number
    limit: number
    total: number
  }
}
