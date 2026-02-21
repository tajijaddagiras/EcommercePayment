'use client';

import { useMemo, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Check, ArrowLeft, ShoppingCart, Package } from 'lucide-react';
import Link from 'next/link';
import { ProductCard } from '@/components/products/ProductCard';
import { Pagination } from '@/components/ui/Pagination';
import { useCart } from '@/contexts/CartContext';

interface Product {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  price: string;
  salePrice?: string | null;
  imageUrl?: string | null;
  images?: string[];
  stock: number;
  category?: {
    id: string;
    name: string;
    slug: string;
  } | null;
  brand?: string | null;
  rating?: number | null;
  reviewCount?: number;
  isFeatured?: boolean;
  salesCount?: number;
}

interface Category {
  id: string;
  name: string;
  slug: string;
}

interface ProductsPageClientProps {
  productsData: Product[];
  categories: Category[];
  initialCurrency?: string;
}

export default function ProductsPageClient({
  productsData,
  categories,
  initialCurrency,
}: ProductsPageClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { itemCount } = useCart();

  // Local state for client-side functionality
  const [isMobile, setIsMobile] = useState(false);

  // Filter & Search State
  const [selectedCategory, setSelectedCategory] = useState<string | null>(searchParams.get('categoryId'));
  const [searchQuery, setSearchQuery] = useState(searchParams.get('search') || '');
  const [sortOption, setSortOption] = useState(searchParams.get('sort') || 'newest');
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [currentPage, setCurrentPage] = useState(Number(searchParams.get('page')) || 1);
  const itemsPerPage = 12;

  // Sync state with URL only on initial load or browser back/forward
  useEffect(() => {
    setSelectedCategory(searchParams.get('categoryId'));
    setSearchQuery(searchParams.get('search') || '');
    setSortOption(searchParams.get('sort') || 'newest');
    setMinPrice(searchParams.get('minPrice') || '');
    setMaxPrice(searchParams.get('maxPrice') || '');
    setCurrentPage(Number(searchParams.get('page')) || 1);
  }, [searchParams]);

  // Update URL search params as a side effect
  useEffect(() => {
    const params = new URLSearchParams();
    if (selectedCategory) params.set('categoryId', selectedCategory);
    if (searchQuery) params.set('search', searchQuery);
    if (sortOption !== 'newest') params.set('sort', sortOption);
    if (minPrice) params.set('minPrice', minPrice);
    if (maxPrice) params.set('maxPrice', maxPrice);
    if (currentPage > 1) params.set('page', currentPage.toString());

    const queryString = params.toString();
    const url = `/products${queryString ? `?${queryString}` : ''}`;
    window.history.replaceState(null, '', url);
  }, [selectedCategory, searchQuery, sortOption, minPrice, maxPrice, currentPage]);

  // Check if mobile device
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 640);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Handlers
  const handleBack = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back();
    } else {
      router.push('/');
    }
  };

  const handleCategorySelect = (categoryId?: string) => {
    setSelectedCategory(categoryId || null);
    setCurrentPage(1);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Client-side filtering, sorting
  const filteredAndSortedProducts = useMemo(() => {
    let result = [...productsData];

    // Category filter
    if (selectedCategory) {
      result = result.filter(p => p.category?.id === selectedCategory);
    }

    // Search query filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      result = result.filter(p =>
        p.name.toLowerCase().includes(query) ||
        p.description?.toLowerCase().includes(query) ||
        p.category?.name.toLowerCase().includes(query) ||
        p.brand?.toLowerCase().includes(query)
      );
    }

    // Price range filter
    if (minPrice) {
      const min = parseFloat(minPrice);
      result = result.filter(p => parseFloat(p.price) >= min);
    }
    if (maxPrice) {
      const max = parseFloat(maxPrice);
      result = result.filter(p => parseFloat(p.price) <= max);
    }

    // Sorting
    if (sortOption === 'price_asc') {
      result.sort((a, b) => parseFloat(a.price) - parseFloat(b.price));
    } else if (sortOption === 'price_desc') {
      result.sort((a, b) => parseFloat(b.price) - parseFloat(a.price));
    } else {
      // default: newest (assumed to be order of productsData from prisma createdAt desc)
      // If we need absolute newest we'd need createdAt in Product type, but prisma returns it sorted already.
    }

    return result;
  }, [productsData, selectedCategory, searchQuery, sortOption, minPrice, maxPrice]);

  // Pagination logic
  const totalPages = Math.max(1, Math.ceil(filteredAndSortedProducts.length / itemsPerPage));
  const paginatedProducts = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredAndSortedProducts.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredAndSortedProducts, currentPage]);

  // Reset page when filters change
  useEffect(() => {
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(1);
    }
  }, [filteredAndSortedProducts.length, totalPages, currentPage]);

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="sticky top-0 z-40 bg-white shadow-sm">
        <div className="px-4 sm:px-6 border-b border-gray-200">
          <div className="max-w-[1440px] mx-auto">
            <div className="flex items-center justify-between h-14 sm:h-16">
              <button
                onClick={handleBack}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors flex-shrink-0 min-h-[44px] min-w-[44px] flex items-center justify-center"
                aria-label="Kembali"
              >
                <ArrowLeft className="w-5 h-5 text-gray-700" />
              </button>
              <h1 className="!text-base sm:!text-lg !font-semibold text-gray-900 flex-1 text-center">
                Categories
              </h1>
              <Link
                href="/cart"
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors relative min-h-[44px] min-w-[44px] flex items-center justify-center"
              >
                <ShoppingCart className="w-5 h-5 text-gray-700" />
                {itemCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold rounded-full h-5 w-5 flex items-center justify-center">
                    {itemCount > 99 ? '99+' : itemCount}
                  </span>
                )}
              </Link>
            </div>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="border-t border-gray-200 bg-white overflow-x-auto min-h-[52px] relative scrollbar-hide">
          <div className="inline-flex gap-6 sm:gap-8 py-3 min-h-[52px] items-center min-w-full px-4 sm:px-6">
            <span
              onClick={() => handleCategorySelect(undefined)}
              className={`flex-shrink-0 text-sm sm:text-base cursor-pointer whitespace-nowrap relative pb-1 select-none transition-colors ${!selectedCategory ? 'text-blue-600 font-semibold' : 'text-gray-700 hover:text-gray-900'
                }`}
            >
              All
              {!selectedCategory && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-red-500"></div>
              )}
            </span>
            {categories.map((category) => (
              <span
                key={category.id}
                onClick={() => handleCategorySelect(category.id)}
                className={`flex-shrink-0 text-sm sm:text-base cursor-pointer whitespace-nowrap relative pb-1 select-none transition-colors ${selectedCategory === category.id ? 'text-blue-600 font-semibold' : 'text-gray-700 hover:text-gray-900'
                  }`}
              >
                {category.name}
                {selectedCategory === category.id && (
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-red-500"></div>
                )}
              </span>
            ))}
          </div>
        </div>
      </header>

      <div className="px-1 sm:px-3 pt-4 pb-4 sm:pb-6 md:pb-8">
        <div className="max-w-[1440px] mx-auto">
          {/* Promotion Card */}
          <div className="bg-gradient-to-r from-red-50 to-red-100 border border-red-200 rounded-xl py-3 px-4 mb-6 sm:mb-8">
            <div className="flex items-center justify-center gap-6 sm:gap-8">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-black flex items-center justify-center">
                  <Check className="w-3 h-3 text-white" />
                </div>
                <span className="text-xs sm:text-sm text-red-700 italic">Baru Setiap Hari</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-black flex items-center justify-center">
                  <Check className="w-3 h-3 text-white" />
                </div>
                <span className="text-xs sm:text-sm text-red-700 italic">Gratis Ongkir</span>
              </div>
            </div>
          </div>

          {/* Search Info */}
          {searchQuery && filteredAndSortedProducts.length > 0 && (
            <div className="mb-4 text-sm text-gray-600 px-2">
              Menampilkan {filteredAndSortedProducts.length} dari {productsData.length} produk
            </div>
          )}

          {/* Product Grid */}
          <div className="relative">
            {filteredAndSortedProducts.length > 0 ? (
              <>
                <div className="mb-6 sm:mb-8 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2 sm:gap-3">
                  {paginatedProducts.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>

                {totalPages > 1 && (
                  <div className="mt-8">
                    <Pagination
                      currentPage={currentPage}
                      totalPages={totalPages}
                      onPageChange={handlePageChange}
                    />
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-16 bg-white rounded-xl border border-gray-200 shadow-sm">
                <Package className="w-16 h-16 mx-auto text-gray-300 mb-4" />
                <h2 className="text-xl font-semibold text-gray-900 mb-2">Produk tidak ditemukan</h2>
                <p className="text-gray-600 mb-8 max-w-xs mx-auto">
                  Maaf, kami tidak menemukan produk yang Anda cari. Coba ubah filter atau kata kunci pencarian Anda.
                </p>
                <button
                  onClick={() => {
                    setSelectedCategory(null);
                    setSearchQuery('');
                    setMinPrice('');
                    setMaxPrice('');
                    setCurrentPage(1);
                  }}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Reset Filter
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
