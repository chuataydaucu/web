import { useState, useEffect, useMemo } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import ProductCard from '../../components/product/ProductCard';
import { Search as SearchIcon, ArrowLeft, X, Filter } from 'lucide-react';
import { formatCurrency } from '../../utils/formatCurrency';
import { api } from '../../services/api';

const Search = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const query = searchParams.get('q') || '';
  const categoryId = searchParams.get('category');
  const minPrice = searchParams.get('minPrice');
  const maxPrice = searchParams.get('maxPrice');

  const [allProducts, setAllProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [localQuery, setLocalQuery] = useState(query);

  useEffect(() => {
    Promise.all([api.getProducts(), api.getCategories()])
      .then(([prodData, catData]) => {
        setAllProducts(prodData);
        setCategories(catData);
      })
      .catch((err) => setError(err.message || 'Không thể tải dữ liệu tìm kiếm'))
      .finally(() => setLoading(false));
  }, []);

  const hasFilters = Boolean(query || categoryId || minPrice || maxPrice);

  // Lọc kết quả bằng useMemo (bao gồm tên sách, tác giả, mô tả và mã ISBN)
  const results = useMemo(() => {
    if (!hasFilters) return allProducts;
    const lowerQuery = query.toLowerCase();
    return allProducts.filter((p) => {
      const matchQuery =
        !query ||
        (p.name && p.name.toLowerCase().includes(lowerQuery)) ||
        (p.author && p.author.toLowerCase().includes(lowerQuery)) ||
        (p.isbn && p.isbn.toLowerCase().includes(lowerQuery)) ||
        (p.description && p.description.toLowerCase().includes(lowerQuery));

      const matchCategory =
        !categoryId || categoryId === 'all' || (p.categoryIds && p.categoryIds.includes(categoryId));

      const matchMinPrice = !minPrice || Number(p.price) >= Number(minPrice);
      const matchMaxPrice = !maxPrice || Number(p.price) <= Number(maxPrice);

      return matchQuery && matchCategory && matchMinPrice && matchMaxPrice;
    });
  }, [allProducts, query, categoryId, minPrice, maxPrice, hasFilters]);

  const handleLocalSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams(searchParams);
    if (localQuery.trim()) {
      params.set('q', localQuery.trim());
    } else {
      params.delete('q');
    }
    navigate(`/search?${params.toString()}`);
  };

  const getCategoryName = (id) => {
    const cat = categories.find((c) => c.id === id);
    return cat ? cat.name : 'Đang cập nhật';
  };

  return (
    <div className="py-8 px-4 sm:px-6 max-w-7xl mx-auto">
      <Link
        to="/"
        className="inline-flex items-center gap-2 text-slate-500 hover:text-cam-500 mb-8 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" /> Về trang chủ
      </Link>

      <div className="mb-8 border-b border-slate-200 pb-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <h1 className="text-3xl font-headline font-black text-navy-900 flex items-center gap-3">
            <SearchIcon className="w-8 h-8 text-cam-500" />
            Kết quả tìm kiếm
          </h1>
          <form onSubmit={handleLocalSearch} className="flex gap-2 w-full md:max-w-md">
            <input
              type="text"
              placeholder="Tìm tên sách, tác giả, ISBN..."
              value={localQuery}
              onChange={(e) => setLocalQuery(e.target.value)}
              className="flex-1 bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-bold text-navy-900 focus:border-cam-500 outline-none"
            />
            <button
              type="submit"
              className="px-5 py-2.5 bg-navy-900 text-white rounded-xl text-sm font-black hover:bg-cam-500 transition-colors"
            >
              Tìm
            </button>
          </form>
        </div>

        {hasFilters ? (
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-slate-600 font-medium mr-2 flex items-center gap-2">
              <Filter className="w-4 h-4" /> Bộ lọc đang áp dụng:
            </span>

            {query && (
              <span className="inline-flex items-center gap-2 px-3 py-1 bg-blue-50 text-blue-700 rounded-full border border-blue-200 text-sm font-medium">
                Từ khóa: &ldquo;{query}&rdquo;
                <Link
                  to={`/search?${new URLSearchParams(
                    Array.from(searchParams.entries()).filter(([k]) => k !== 'q')
                  ).toString()}`}
                  className="hover:text-blue-900"
                >
                  <X className="w-3.5 h-3.5" />
                </Link>
              </span>
            )}

            {categoryId && categoryId !== 'all' && categories.length > 0 && (
              <span className="inline-flex items-center gap-2 px-3 py-1 bg-purple-50 text-purple-700 rounded-full border border-purple-200 text-sm font-medium">
                Danh mục: {getCategoryName(categoryId)}
                <Link
                  to={`/search?${new URLSearchParams(
                    Array.from(searchParams.entries()).filter(([k]) => k !== 'category')
                  ).toString()}`}
                  className="hover:text-purple-900"
                >
                  <X className="w-3.5 h-3.5" />
                </Link>
              </span>
            )}

            {(minPrice || maxPrice) && (
              <span className="inline-flex items-center gap-2 px-3 py-1 bg-green-50 text-green-700 rounded-full border border-green-200 text-sm font-medium">
                Giá: {minPrice ? formatCurrency(Number(minPrice)) : '0đ'} -{' '}
                {maxPrice ? formatCurrency(Number(maxPrice)) : 'Trở lên'}
                <Link
                  to={`/search?${new URLSearchParams(
                    Array.from(searchParams.entries()).filter(([k]) => k !== 'minPrice' && k !== 'maxPrice')
                  ).toString()}`}
                  className="hover:text-green-900"
                >
                  <X className="w-3.5 h-3.5" />
                </Link>
              </span>
            )}

            <Link to="/search" className="text-sm text-red-500 hover:text-red-700 underline ml-2 font-medium">
              Xóa tất cả bộ lọc
            </Link>
          </div>
        ) : (
          <p className="text-slate-600">
            Hiển thị toàn bộ {results.length} đầu sách hiện có. Bạn có thể nhập từ khóa để lọc nhanh hơn.
          </p>
        )}
      </div>

      {loading ? (
        <div className="text-center py-20 text-slate-500">Đang tìm kiếm...</div>
      ) : error ? (
        <div className="text-center py-20 text-red-500">{error}</div>
      ) : results.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-xl border border-slate-200 shadow-sm">
          <SearchIcon className="w-16 h-16 mx-auto text-slate-300 mb-4" />
          <h2 className="text-xl font-bold text-navy-900 mb-2">Không tìm thấy kết quả</h2>
          <p className="text-slate-500">
            Rất tiếc, chúng tôi không tìm thấy cuốn sách nào khớp với điều kiện tìm kiếm của bạn.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {results.map((product) => (
            <div key={product.id} className="animate-fade-in-up">
              <ProductCard product={product} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Search;
