'use client';

import { useEffect, useState, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Button } from '@/components/ui/Button';
import { Package, ChevronRight, ArrowLeft, Search } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useCurrency } from '@/hooks/useCurrency';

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
  variant: {
    id: string;
    productId: string;
    name: string;
    value: string;
    priceModifier: string;
    stockQuantity: number;
  } | null;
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
}

interface OrdersPageClientProps {
  ordersData: Order[];
  initialCurrency?: string;
}

export default function OrdersPageClient({
  ordersData,
  initialCurrency,
}: OrdersPageClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { formatPrice } = useCurrency(initialCurrency);

  // Local state for client-side filtering & pagination
  const [isMobile, setIsMobile] = useState(false);
  const [showSearchCard, setShowSearchCard] = useState(false);
  const [searchInputValue, setSearchInputValue] = useState('');

  // Filter & Pagination state
  const [statusFilter, setStatusFilter] = useState<string | null>(searchParams.get('status'));
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<string | null>(searchParams.get('paymentStatus'));
  const [searchQuery, setSearchQuery] = useState(searchParams.get('search') || '');
  const [currentPage, setCurrentPage] = useState(Number(searchParams.get('page')) || 1);
  const itemsPerPage = 10;

  // Sync state with URL only on initial load or browser back/forward
  useEffect(() => {
    setStatusFilter(searchParams.get('status'));
    setPaymentStatusFilter(searchParams.get('paymentStatus'));
    setSearchQuery(searchParams.get('search') || '');
    setCurrentPage(Number(searchParams.get('page')) || 1);
  }, [searchParams]);

  // Update URL search params as a side effect (optional, improves shareability)
  useEffect(() => {
    const params = new URLSearchParams();
    if (statusFilter) params.set('status', statusFilter);
    if (paymentStatusFilter) params.set('paymentStatus', paymentStatusFilter);
    if (searchQuery) params.set('search', searchQuery);
    if (currentPage > 1) params.set('page', currentPage.toString());

    // Use replace instead of push to avoid polluting history on every tab change if desired, 
    // but push is standard for tabs.
    const queryString = params.toString();
    const url = `/orders${queryString ? `?${queryString}` : ''}`;
    window.history.replaceState(null, '', url);
  }, [statusFilter, paymentStatusFilter, searchQuery, currentPage]);

  // Check if mobile device
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 640);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Sync search input with local state
  useEffect(() => {
    setSearchInputValue(searchQuery);
  }, [searchQuery]);

  // Client-side filtering logic
  const filteredOrders = useMemo(() => {
    return ordersData.filter((order) => {
      // Status filter
      if (statusFilter && order.status !== statusFilter) return false;

      // Payment status filter (e.g. for "Belum Bayar")
      if (paymentStatusFilter && order.paymentStatus !== paymentStatusFilter) return false;

      // Search query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesOrderNumber = order.orderNumber.toLowerCase().includes(query);
        const matchesProducts = order.items.some((item) =>
          item.productName.toLowerCase().includes(query)
        );
        if (!matchesOrderNumber && !matchesProducts) return false;
      }

      return true;
    });
  }, [ordersData, statusFilter, paymentStatusFilter, searchQuery]);

  // Pagination logic
  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / itemsPerPage));
  const paginatedOrders = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredOrders.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredOrders, currentPage]);

  // Ensure current page is valid when filters change
  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(1);
    }
  }, [filteredOrders, totalPages, currentPage]);

  // Handlers
  const handleBack = () => router.push('/dashboard');

  const handleSearchClick = () => {
    setShowSearchCard(true);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchQuery(searchInputValue.trim());
    setCurrentPage(1);
    setShowSearchCard(false);
  };

  const handleCancelSearch = () => {
    setShowSearchCard(false);
    setSearchInputValue('');
    setSearchQuery('');
    setCurrentPage(1);
  };

  const handleFilterClick = (status: string | null, paymentStatus: string | null) => {
    setStatusFilter(status);
    setPaymentStatusFilter(paymentStatus);
    setCurrentPage(1);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isFilterActive = (status: string | null, paymentStatus: string | null) => {
    return statusFilter === status && paymentStatusFilter === paymentStatus;
  };

  const filterButtons = [
    { label: 'Total Order', status: null, paymentStatus: null },
    { label: 'Belum Bayar', status: 'PENDING', paymentStatus: 'PENDING' },
    { label: 'Dikemas', status: 'PROCESSING', paymentStatus: null },
    { label: 'Dikirim', status: 'SHIPPED', paymentStatus: null },
    { label: 'Selesai', status: 'DELIVERED', paymentStatus: null },
    { label: 'Dibatalkan', status: 'CANCELLED', paymentStatus: null },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="sticky top-0 z-40 bg-white shadow-sm border-b border-gray-200">
        <div className="px-4 sm:px-6">
          <div className="max-w-[1440px] mx-auto">
            {showSearchCard ? (
              <div className="flex items-center h-14 sm:h-16 gap-3">
                <form onSubmit={handleSearchSubmit} className="flex-1 flex items-center gap-3">
                  <input
                    type="text"
                    value={searchInputValue}
                    onChange={(e) => setSearchInputValue(e.target.value)}
                    placeholder="Cari pesanan..."
                    autoFocus
                    className="flex-1 px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm sm:text-base text-gray-900 placeholder-gray-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                </form>
                <button
                  onClick={handleCancelSearch}
                  className="text-sm sm:text-base text-gray-700 hover:text-gray-900 font-medium px-2 py-1"
                >
                  Batalkan
                </button>
              </div>
            ) : (
              <div className="flex items-center h-14 sm:h-16">
                <button
                  onClick={handleBack}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors flex-shrink-0 min-h-[44px] min-w-[44px] flex items-center justify-center"
                >
                  <ArrowLeft className="w-5 h-5 text-gray-700" />
                </button>
                <h1 className="!text-base sm:!text-lg !font-semibold text-gray-900 ml-3">
                  Pesanan Saya
                </h1>
                <div className="flex-1"></div>
                <button
                  onClick={handleSearchClick}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors flex-shrink-0 min-h-[44px] min-w-[44px] flex items-center justify-center"
                >
                  <Search className="w-5 h-5 text-gray-700" />
                </button>
              </div>
            )}

            {!showSearchCard && (
              <div className="overflow-x-auto scrollbar-hide touch-pan-x -mx-4 sm:-mx-6 px-4 sm:px-6">
                <div className="inline-flex gap-4 sm:gap-6 md:gap-8 py-1.5 sm:py-2 md:py-2.5 items-center min-w-full">
                  {filterButtons.map((filter) => {
                    const isActive = isFilterActive(filter.status, filter.paymentStatus);
                    return (
                      <span
                        key={filter.label}
                        onClick={() => handleFilterClick(filter.status, filter.paymentStatus)}
                        className={`flex-shrink-0 text-xs sm:text-sm md:text-base cursor-pointer whitespace-nowrap relative pb-1 select-none transition-colors ${isActive ? 'text-blue-600 font-semibold' : 'text-gray-700 hover:text-gray-900'
                          }`}
                      >
                        {filter.label}
                        {isActive && (
                          <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-red-500"></div>
                        )}
                      </span>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="container mx-auto px-2 sm:px-3 md:px-4 pt-4 pb-4 sm:pb-6 md:pb-8">
        <div className="-mt-2">
          {searchQuery && filteredOrders.length > 0 && (
            <div className="mb-4 text-sm text-gray-600">
              Menampilkan {filteredOrders.length} dari {ordersData.length} pesanan
            </div>
          )}

          {filteredOrders.length === 0 && (
            <div className="text-center py-16">
              <Package className="w-16 h-16 mx-auto text-gray-300 mb-4" />
              {searchQuery ? (
                <>
                  <h2 className="text-xl font-semibold text-gray-900 mb-2">Tidak ada hasil</h2>
                  <p className="text-gray-600 mb-6">
                    Tidak ada pesanan yang cocok dengan "{searchQuery}"
                  </p>
                </>
              ) : (
                <>
                  <p className="text-gray-600 mb-4">Belum ada pesanan</p>
                  <Link href="/products">
                    <Button>Mulai Belanja</Button>
                  </Link>
                </>
              )}
            </div>
          )}

          {paginatedOrders.length > 0 && (
            <div className="w-full w-screen -ml-[calc((100vw-100%)/2)] mb-2 sm:mb-6 md:mb-8">
              <div className="max-w-7xl mx-auto pl-2 sm:pl-3 md:pl-4 pr-2">
                <div className="px-2 sm:px-2.5 md:px-3 pb-2 sm:pb-3 md:pb-4">
                  <div
                    className="orders-scroll-container space-y-4 -ml-2 sm:-ml-3 md:-ml-4 -mr-2"
                    style={{
                      maxHeight: isMobile ? '600px' : '680px',
                      overflowY: 'auto',
                      WebkitOverflowScrolling: 'touch',
                      scrollbarWidth: 'thin',
                      scrollbarColor: '#cbd5e1 #f1f5f9',
                    }}
                  >
                    {paginatedOrders.map((order) => (
                      <Link key={order.id} href={`/orders/${order.orderNumber}`}>
                        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 hover:shadow-lg transition cursor-pointer">
                          <div className="flex items-start justify-between mb-3">
                            <div>
                              <p className="font-semibold text-lg">{order.orderNumber}</p>
                              <p className="text-sm text-gray-500">
                                {new Date(order.createdAt).toLocaleDateString()}
                              </p>
                            </div>
                            <StatusBadge status={order.status} />
                          </div>

                          <div className="flex gap-2 mb-3">
                            {order.items.slice(0, 3).map((item) => {
                              const imageUrl = item.selectedImageUrl || item.product.images?.[0]?.imageUrl;
                              return imageUrl ? (
                                <div key={item.id} className="w-16 h-16 bg-gray-100 rounded">
                                  <Image
                                    src={imageUrl}
                                    alt={item.productName}
                                    width={64}
                                    height={64}
                                    className="w-full h-full object-cover rounded"
                                  />
                                </div>
                              ) : null;
                            })}
                            {order.items.length > 3 && (
                              <div className="w-16 h-16 bg-gray-100 rounded flex items-center justify-center text-sm text-gray-600">
                                +{order.items.length - 3}
                              </div>
                            )}
                          </div>

                          <div className="flex items-center justify-between">
                            <p className="text-lg font-bold">{formatPrice(order.total)}</p>
                            <ChevronRight className="w-5 h-5 text-gray-400" />
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex gap-1 sm:gap-2 justify-center mt-4 sm:mt-6">
              {[...Array(totalPages)].map((_, i) => {
                const pageNum = i + 1;
                return (
                  <button
                    key={pageNum}
                    onClick={() => handlePageChange(pageNum)}
                    className={`px-3 py-1.5 text-sm sm:text-base rounded transition-colors ${currentPage === pageNum ? 'bg-blue-500 text-white' : 'bg-gray-100 hover:bg-gray-200'
                      }`}
                  >
                    {pageNum}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
