export type Role = 'buyer' | 'seller' | 'admin'

export type OrderStatus =
  | 'pending'
  | 'paid'
  | 'in_progress'
  | 'delivered'
  | 'completed'

export interface Profile {
  id: string
  user_id: string
  role: Role
  name: string
  bio: string
  avatar_url: string
  portfolio_url: string
  stack: string[]
  rating_avg: number
  created_at: string
}

export interface Category {
  id: string
  slug: string
  label: string
  icon: string
}

export interface Service {
  id: string
  seller_id: string
  title: string
  description: string
  category: string | null
  price_usd: number
  delivery_days: number
  features: string[]
  demo_url: string
  thumbnail_url: string
  is_active: boolean
  created_at: string
}

export interface Order {
  id: string
  buyer_id: string
  seller_id: string
  service_id: string | null
  status: OrderStatus
  price_usd: number
  stripe_session_id: string
  created_at: string
}

export interface Review {
  id: string
  order_id: string
  buyer_id: string
  seller_id: string
  rating: number
  comment: string
  created_at: string
}

// Joined types used in components
export type ServiceWithSeller = Service & {
  seller: Profile
  category_info?: Category | null
}

export type OrderWithDetails = Order & {
  service: Service | null
  buyer: Profile
  seller: Profile
  review?: Review | null
}

export type ReviewWithBuyer = Review & {
  buyer: Pick<Profile, 'id' | 'name' | 'avatar_url'>
}

// Supabase Database type (minimal, enough for typed client)
export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: Profile
        Insert: Omit<Profile, 'id' | 'created_at'>
        Update: Partial<Omit<Profile, 'id' | 'user_id' | 'created_at'>>
      }
      services: {
        Row: Service
        Insert: Omit<Service, 'id' | 'created_at'>
        Update: Partial<Omit<Service, 'id' | 'created_at'>>
      }
      categories: {
        Row: Category
        Insert: Omit<Category, 'id'>
        Update: Partial<Omit<Category, 'id'>>
      }
      orders: {
        Row: Order
        Insert: Omit<Order, 'id' | 'created_at'>
        Update: Partial<Omit<Order, 'id' | 'created_at'>>
      }
      reviews: {
        Row: Review
        Insert: Omit<Review, 'id' | 'created_at'>
        Update: Partial<Omit<Review, 'id' | 'created_at'>>
      }
    }
  }
}
