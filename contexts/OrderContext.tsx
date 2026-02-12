'use client';

/**
 * Order Context
 * Global state management for orders
 */

import React, { createContext, useContext, useState, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useNotification } from './NotificationContext';

// Types
interface OrderItem {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  price: string;
  total: string;
  selectedColor?: string | null;
  selectedSize?: string | null;
  selectedImageUrl?: string | null;
  product: {
    id: string;
    name: string;
    slug: string;
    images: Array<{
      imageUrl: string;
      altText: string | null;
    }>;
  };
  variant: any;
}

interface ShippingAddress {
  id: string;
  fullName: string;
  phone: string;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  status: 'PENDING' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED' | 'REFUNDED';
  paymentStatus: 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';
  paymentMethod: string | null;
  currency: string;
  subtotal: string;
  tax: string;
  shippingCost: string;
  serviceFee?: string;
  paymentFee?: string;
  discount: string;
  total: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  paymentChannel?: string | null;
  paidAt?: string | null;
  items: OrderItem[];
  shippingAddress: ShippingAddress[];
  paymentTransactions?: PaymentTransaction[];
}

interface PaymentTransaction {
  id: string;
  provider: string;
  paymentType: string;
  channel?: string | null;
  amount: string;
  status: Order['paymentStatus'];
  transactionId?: string | null;
  vaNumber?: string | null;
  vaBank?: string | null;
  qrString?: string | null;
  qrImageUrl?: string | null;
  paymentUrl?: string | null;
  instructions?: string | null;
  expiresAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

interface OrderContextType {
  orders: Order[];
  currentOrder: Order | null;
  loading: boolean;
  pagination: Pagination | null;
  fetchOrders: (page?: number, status?: string, paymentStatus?: string, showLoading?: boolean) => Promise<void>;
  fetchOrderDetail: (orderNumber: string, showLoading?: boolean) => Promise<void>;
  cancelOrder: (orderNumber: string) => Promise<boolean>;
}

const OrderContext = createContext<OrderContextType | undefined>(undefined);

export function OrderProvider({ children }: { children: React.ReactNode }) {
  const { status } = useSession();
  const { showSuccess, showError } = useNotification();
  const [orders, setOrders] = useState<Order[]>([]);
  const [currentOrder, setCurrentOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [isInitialLoad, setIsInitialLoad] = useState(true);

  // Fetch orders list
  const fetchOrders = useCallback(async (page = 1, statusFilter?: string, paymentStatusFilter?: string, showLoading = false) => {
    if (status !== 'authenticated') {
      setOrders([]);
      return;
    }

    try {
      // Only show loading on initial load or when explicitly requested
      if (isInitialLoad || showLoading) {
        setLoading(true);
      }

      const params = new URLSearchParams({
        page: page.toString(),
        limit: '10',
      });

      if (statusFilter) {
        params.append('status', statusFilter);
      }

      if (paymentStatusFilter) {
        params.append('paymentStatus', paymentStatusFilter);
      }

      const response = await fetch(`/api/orders?${params.toString()}`);
      const data = await response.json();

      if (data.success) {
        setOrders(data.data || []);
        setPagination(data.pagination || null);
        setIsInitialLoad(false);
      } else {
        showError('Gagal memuat pesanan', data.error || 'Failed to fetch orders');
      }
    } catch (error) {
      console.error('Error fetching orders:', error);
      showError('Gagal memuat pesanan', 'Terjadi kesalahan saat mengambil daftar pesanan.');
    } finally {
      setLoading(false);
    }
  }, [status, isInitialLoad, showError]);

  // Fetch single order detail
  const fetchOrderDetail = useCallback(async (orderNumber: string, showLoading = true) => {
    if (status !== 'authenticated') {
      return;
    }

    try {
      if (showLoading) {
        setLoading(true);
      }
      const response = await fetch(`/api/orders/${orderNumber}`);
      const data = await response.json();

      if (data.success) {
        setCurrentOrder(data.data);
      } else {
        showError('Gagal memuat detail pesanan', data.error || 'Failed to fetch order details');
      }
    } catch (error) {
      console.error('Error fetching order detail:', error);
      showError('Gagal memuat detail pesanan', 'Terjadi kesalahan saat mengambil detail pesanan.');
    } finally {
      if (showLoading) {
        setLoading(false);
      }
    }
  }, [status, showError]);

  // Cancel order
  const cancelOrder = useCallback(async (orderNumber: string): Promise<boolean> => {
    try {
      setLoading(true);
      const response = await fetch(`/api/orders/${orderNumber}/cancel`, {
        method: 'PUT',
      });

      const data = await response.json();

      if (data.success) {
        showSuccess('Pesanan dibatalkan', 'Pesanan berhasil dibatalkan.');
        // Refresh order detail if it's the current order
        if (currentOrder?.orderNumber === orderNumber) {
          await fetchOrderDetail(orderNumber);
        }
        return true;
      } else {
        showError('Gagal membatalkan pesanan', data.error || 'Failed to cancel order');
        return false;
      }
    } catch (error) {
      console.error('Error cancelling order:', error);
      showError('Gagal membatalkan pesanan', 'Terjadi kesalahan saat membatalkan pesanan.');
      return false;
    } finally {
      setLoading(false);
    }
  }, [currentOrder, fetchOrderDetail, showError, showSuccess]);

  return (
    <OrderContext.Provider
      value={{
        orders,
        currentOrder,
        loading,
        pagination,
        fetchOrders,
        fetchOrderDetail,
        cancelOrder,
      }}
    >
      {children}
    </OrderContext.Provider>
  );
}

// Hook to use order context
export function useOrder() {
  const context = useContext(OrderContext);
  if (context === undefined) {
    throw new Error('useOrder must be used within an OrderProvider');
  }
  return context;
}

