export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          email: string
          full_name: string | null
          role: 'owner' | 'admin'
          created_at: string
        }
        Insert: {
          id: string
          email: string
          full_name?: string | null
          role?: 'owner' | 'admin'
          created_at?: string
        }
        Update: {
          email?: string
          full_name?: string | null
          role?: 'owner' | 'admin'
        }
        Relationships: []
      }
      subscription_plans: {
        Row: {
          id: string
          name: string
          price_mad: number
          max_reservations_per_month: number
          max_menu_items: number
          features: Json
          is_active: boolean
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          price_mad: number
          max_reservations_per_month: number
          max_menu_items: number
          features?: Json
          is_active?: boolean
          created_at?: string
        }
        Update: {
          name?: string
          price_mad?: number
          max_reservations_per_month?: number
          max_menu_items?: number
          features?: Json
          is_active?: boolean
        }
        Relationships: []
      }
      restaurants: {
        Row: {
          id: string
          owner_id: string
          name: string
          slug: string
          description: string | null
          phone: string | null
          whatsapp: string | null
          address: string | null
          city: string
          image_url: string | null
          cover_url: string | null
          cuisine_tags: string[]
          avg_price_mad: number | null
          rating: number
          reviews_count: number
          is_active: boolean
          is_verified: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          owner_id: string
          name: string
          slug: string
          description?: string | null
          phone?: string | null
          whatsapp?: string | null
          address?: string | null
          city?: string
          image_url?: string | null
          cover_url?: string | null
          cuisine_tags?: string[]
          avg_price_mad?: number | null
          rating?: number
          reviews_count?: number
          is_active?: boolean
          is_verified?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          name?: string
          slug?: string
          description?: string | null
          phone?: string | null
          whatsapp?: string | null
          address?: string | null
          city?: string
          image_url?: string | null
          cover_url?: string | null
          cuisine_tags?: string[]
          avg_price_mad?: number | null
          rating?: number
          reviews_count?: number
          is_active?: boolean
          is_verified?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          id: string
          restaurant_id: string
          plan_id: string
          status: 'trial' | 'active' | 'past_due' | 'cancelled'
          trial_ends_at: string | null
          current_period_start: string | null
          current_period_end: string | null
          stripe_subscription_id: string | null
          stripe_customer_id: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          restaurant_id: string
          plan_id: string
          status?: 'trial' | 'active' | 'past_due' | 'cancelled'
          trial_ends_at?: string | null
          current_period_start?: string | null
          current_period_end?: string | null
          stripe_subscription_id?: string | null
          stripe_customer_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          plan_id?: string
          status?: 'trial' | 'active' | 'past_due' | 'cancelled'
          trial_ends_at?: string | null
          current_period_start?: string | null
          current_period_end?: string | null
          stripe_subscription_id?: string | null
          stripe_customer_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      time_slots: {
        Row: {
          id: string
          restaurant_id: string
          day_of_week: number
          start_time: string
          end_time: string
          capacity: number
          is_active: boolean
          created_at: string
        }
        Insert: {
          id?: string
          restaurant_id: string
          day_of_week: number
          start_time: string
          end_time: string
          capacity?: number
          is_active?: boolean
          created_at?: string
        }
        Update: {
          day_of_week?: number
          start_time?: string
          end_time?: string
          capacity?: number
          is_active?: boolean
        }
        Relationships: []
      }
      reservations: {
        Row: {
          id: string
          restaurant_id: string
          time_slot_id: string
          reservation_date: string
          customer_name: string
          customer_phone: string
          customer_email: string | null
          party_size: number
          status: 'pending' | 'confirmed' | 'cancelled' | 'no_show' | 'completed'
          notes: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          restaurant_id: string
          time_slot_id: string
          reservation_date: string
          customer_name: string
          customer_phone: string
          customer_email?: string | null
          party_size?: number
          status?: 'pending' | 'confirmed' | 'cancelled' | 'no_show' | 'completed'
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          reservation_date?: string
          customer_name?: string
          customer_phone?: string
          customer_email?: string | null
          party_size?: number
          status?: 'pending' | 'confirmed' | 'cancelled' | 'no_show' | 'completed'
          notes?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      menu_items: {
        Row: {
          id: string
          restaurant_id: string
          name: string
          description: string | null
          price: number
          image_url: string | null
          category: string
          is_available: boolean
          sort_order: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          restaurant_id: string
          name: string
          description?: string | null
          price: number
          image_url?: string | null
          category?: string
          is_available?: boolean
          sort_order?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          name?: string
          description?: string | null
          price?: number
          image_url?: string | null
          category?: string
          is_available?: boolean
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      orders: {
        Row: {
          id: string
          restaurant_id: string
          reservation_id: string | null
          customer_name: string
          customer_phone: string
          items: Json
          total_price: number
          status: 'pending' | 'preparing' | 'ready' | 'delivered' | 'cancelled'
          notes: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          restaurant_id: string
          reservation_id?: string | null
          customer_name: string
          customer_phone: string
          items: Json
          total_price: number
          status?: 'pending' | 'preparing' | 'ready' | 'delivered' | 'cancelled'
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          customer_name?: string
          customer_phone?: string
          items?: Json
          total_price?: number
          status?: 'pending' | 'preparing' | 'ready' | 'delivered' | 'cancelled'
          notes?: string | null
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      slot_availability: {
        Row: {
          time_slot_id: string
          restaurant_id: string
          day_of_week: number
          start_time: string
          end_time: string
          capacity: number
          is_active: boolean
          reservation_date: string
          reserved_count: number
          available_spots: number
        }
        Relationships: []
      }
    }
    Functions: Record<string, never>
  }
}

// Raccourcis pratiques
export type Profile = Database['public']['Tables']['profiles']['Row']
export type Restaurant = Database['public']['Tables']['restaurants']['Row']
export type SubscriptionPlan = Database['public']['Tables']['subscription_plans']['Row']
export type Subscription = Database['public']['Tables']['subscriptions']['Row']
export type TimeSlot = Database['public']['Tables']['time_slots']['Row']
export type Reservation = Database['public']['Tables']['reservations']['Row']
export type MenuItem = Database['public']['Tables']['menu_items']['Row']
export type Order = Database['public']['Tables']['orders']['Row']
export type SlotAvailability = Database['public']['Views']['slot_availability']['Row']

export type ReservationStatus = Reservation['status']
export type OrderStatus = Order['status']
export type SubscriptionStatus = Subscription['status']
