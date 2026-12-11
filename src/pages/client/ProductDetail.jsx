import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useWishlist } from '../../context/WishlistContext';
import { formatCurrency } from '../../utils/formatCurrency';
import { api } from '../../services/api';
import Modal from '../../components/ui/Modal';
import {
  ShoppingCart,
  Star,
  ChevronRight,
  Minus,
  Plus,
  Truck,
  RotateCcw,
  ChevronLeft,
  Trash2,
  CheckCircle2,
  XCircle,
  Heart,
} from 'lucide-react';

const ProductDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { addToast } = useToast();
  const { user } = useAuth();
  const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlist();

  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [relatedProducts, setRelatedProducts] = useState([]);

  // Trạng thái Tab & Thư viện ảnh
  const [activeTab, setActiveTab] = useState('description');
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  // Trạng thái Đánh giá
  const [reviews, setReviews] = useState([]);
  const [userReview, setUserReview] = useState({ rating: 5, comment: '' });
  const [hasPurchased, setHasPurchased] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewToDelete, setReviewToDelete] = useState(null);

  useEffect(() => {
    let isMounted = true;
    const fetchAllData = async () => {
      setLoading(true);
      setActiveImageIndex(0);
      setQuantity(1);
      setActiveTab('description');

      try {
        const [pData, allData, revData] = await Promise.all([
          api.getProductById(id),
          api.getProducts(),
          api.getReviews(id),
        ]);

        if (!isMounted) return;

        setProduct(pData);
        setReviews(revData.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));

        // Tìm sách cùng thể loại hoặc cùng tác giả
        const related = allData
          .filter(
            (p) =>
              p.id !== pData.id &&
              (p.categoryIds?.some((cid) => pData.categoryIds?.includes(cid)) ||
                (p.author && p.author === pData.author))
          )
          .slice(0, 5);
        setRelatedProducts(related);

        // Kiểm tra người dùng đã mua và hoàn thành đơn hàng chưa
        if (user) {
          const orders = await api.getOrders(`userId=${user.id}`);
          const purchased = orders.some(
            (order) =>
              order.items.some((item) => String(item.id) === String(id)) &&
              order.status?.toLowerCase() === 'đã hoàn thành'
          );
          if (isMounted) setHasPurchased(purchased);
        } else {
          setHasPurchased(false);
        }
      } catch (err) {
        console.error('Lỗi khi tải dữ liệu sản phẩm:', err);
        if (isMounted) navigate('/');
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    fetchAllData();
    window.scrollTo(0, 0);
    return () => {
      isMounted = false;
    };
  }, [id, navigate, user]);

  const stock = Number(product?.stock ?? 0);
  const isOutOfStock = stock <= 0;
  const isFavorite = product ? isInWishlist(product.id) : false;

  const handleAddToCart = () => {
    if (!user) {
      addToast('Vui lòng đăng nhập để thêm vào giỏ hàng', 'info');
      navigate('/login');
      return;
    }
    if (isOutOfStock) {
      addToast('Sản phẩm hiện đã hết hàng', 'error');
      return;
    }
    addToCart({ ...product, quantity });
  };

  const handleToggleWishlist = () => {
    if (!user) {
      addToast('Vui lòng đăng nhập để lưu sản phẩm yêu thích', 'info');
      navigate('/login');
      return;
    }
    if (isFavorite) {
      removeFromWishlist(product.id);
    } else {
      addToWishlist(product);
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!user || !hasPurchased) return;

    setSubmittingReview(true);
    const newReview = {
      productId: id,
      userId: user.id,
      username: user.username,
      rating: userReview.rating,
      comment: userReview.comment.trim(),
      createdAt: new Date().toISOString(),
    };

    try {
      const savedReview = await api.createReview(newReview);
      setReviews([savedReview, ...reviews]);
      setUserReview({ rating: 5, comment: '' });
      addToast('Cảm ơn bạn đã gửi đánh giá!', 'success');
    } catch {
      addToast('Lỗi khi gửi đánh giá. Vui lòng thử lại.', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  const confirmDeleteReview = async () => {
    if (!reviewToDelete) return;
    try {
      await api.deleteReview(reviewToDelete.id);
      setReviews((prev) => prev.filter((r) => r.id !== reviewToDelete.id));
      addToast('Đã xóa đánh giá thành công', 'info');
    } catch {
      addToast('Lỗi khi xóa đánh giá', 'error');
    } finally {
      setReviewToDelete(null);
    }
  };

  if (loading) {
    return (
      <div className="py-32 flex flex-col items-center justify-center">
        <div className="w-12 h-12 border-4 border-cam-500 border-t-transparent rounded-full animate-spin mb-4"></div>
        <p className="text-slate-400 font-medium">Đang tải thông tin sách...</p>
      </div>
    );
  }

  if (!product) return null;

  const productImages = product.images && product.images.length > 0 ? product.images : [product.image];
  const safeImageIndex = Math.min(activeImageIndex, productImages.length - 1);
  const avgRating =
    reviews.length > 0
      ? Math.round(reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length)
      : 0;

  return (
    <div className="min-h-screen pb-20 animate-fade-in bg-white">
      <div className="max-w-[1400px] mx-auto px-6">
        <div className="flex flex-col lg:flex-row gap-16">
          {/* Bên trái: Thư viện ảnh */}
          <div className="lg:w-[35%]">
            <div className="relative group">
              <div className="aspect-square bg-slate-50 rounded-3xl overflow-hidden border border-slate-100 flex items-center justify-center p-4 lg:p-6 transition-all duration-500">
                <img
                  src={productImages[safeImageIndex]}
                  alt={product.name}
                  className="w-full h-full object-contain drop-shadow-xl animate-fade-in"
                />
              </div>

              {productImages.length > 1 && (
                <>
                  <button
                    onClick={() =>
                      setActiveImageIndex((prev) => (prev === 0 ? productImages.length - 1 : prev - 1))
                    }
                    aria-label="Ảnh trước"
                    className="absolute left-4 top-1/2 -translate-y-1/2 w-8 h-8 bg-white/90 backdrop-blur-md rounded-full shadow-lg flex items-center justify-center text-navy-900 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() =>
                      setActiveImageIndex((prev) => (prev === productImages.length - 1 ? 0 : prev + 1))
                    }
                    aria-label="Ảnh tiếp theo"
                    className="absolute right-4 top-1/2 -translate-y-1/2 w-8 h-8 bg-white/90 backdrop-blur-md rounded-full shadow-lg flex items-center justify-center text-navy-900 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            {/* Ảnh thu nhỏ */}
            <div className="mt-4">
              <div className="flex flex-wrap gap-3 pb-2 justify-center">
                {productImages.map((img, idx) => (
                  <div key={idx} className="relative group/thumb">
                    <button
                      onClick={() => setActiveImageIndex(idx)}
                      className={`shrink-0 w-14 h-14 rounded-xl border-2 overflow-hidden transition-all ${
                        safeImageIndex === idx
                          ? 'border-cam-500 scale-105'
                          : 'border-slate-100 grayscale hover:grayscale-0'
                      }`}
                    >
                      <img src={img} className="w-full h-full object-cover" alt={`Ảnh nhỏ ${idx + 1}`} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Bên phải: Thông tin sản phẩm */}
          <div className="lg:w-[65%] flex flex-col">
            <div className="flex flex-col gap-2 mb-6">
              <h1 className="text-4xl font-bold text-navy-900 leading-tight">{product.name}</h1>

              <div className="flex items-center flex-wrap gap-4 text-sm">
                <p className="flex items-center gap-2">
                  <span className="text-slate-400 font-medium">Tác giả: </span>
                  <span className="text-cam-600 font-bold uppercase tracking-wider">
                    {product.author || 'Đang cập nhật'}
                  </span>
                </p>
                <div className="h-4 w-[1px] bg-slate-200 hidden sm:block"></div>
                <div className="flex items-center gap-2">
                  <div className="flex text-cam-400">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className={`w-4 h-4 ${i < avgRating ? 'fill-current' : ''}`} />
                    ))}
                  </div>
                  <span className="text-xs font-bold text-slate-400">({reviews.length} đánh giá)</span>
                </div>
              </div>
            </div>

            {/* Khu vực giá & tồn kho */}
            <div className="bg-slate-50 rounded-[2rem] p-8 mb-8 border border-slate-100 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-cam-500/5 rounded-full -mr-16 -mt-16"></div>
              <div className="relative z-10">
                <div className="flex items-baseline gap-4 mb-3">
                  <span className="text-5xl font-black text-cam-600 tracking-tighter">
                    {formatCurrency(product.price)}
                  </span>
                  <div className="flex flex-col">
                    {product.oldPrice > 0 && (
                      <span className="text-slate-300 line-through text-lg font-bold">
                        {formatCurrency(product.oldPrice)}
                      </span>
                    )}

                    {product.discountPercentage > 0 && (
                      <span className="text-cam-500 text-sm font-black uppercase">
                        {`-${product.discountPercentage}% GIẢM GIÁ`}
                      </span>
                    )}
                  </div>
                </div>
                {isOutOfStock ? (
                  <div className="flex items-center gap-2 text-red-600 text-sm font-bold bg-red-50 w-fit px-3 py-1 rounded-full">
                    <XCircle className="w-4 h-4" />
                    Tạm hết hàng
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-green-600 text-sm font-bold bg-green-50 w-fit px-3 py-1 rounded-full">
                    <CheckCircle2 className="w-4 h-4" />
                    Còn {stock} cuốn — Sẵn sàng giao hàng
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-end gap-4 mb-10">
              <div className="flex flex-col gap-3">
                <p className="text-xs font-black text-navy-900 uppercase tracking-[0.2em]">Số lượng</p>
                <div className="flex items-center bg-slate-50 border border-slate-100 rounded-2xl w-fit p-1">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={isOutOfStock || quantity <= 1}
                    className="w-10 h-10 flex items-center justify-center text-slate-500 hover:bg-white hover:text-cam-600 rounded-xl transition-all disabled:opacity-40"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <input
                    type="text"
                    value={isOutOfStock ? 0 : quantity}
                    readOnly
                    className="w-10 text-center font-black text-navy-900 bg-transparent text-base"
                  />
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(stock, q + 1))}
                    disabled={isOutOfStock || quantity >= stock}
                    className="w-10 h-10 flex items-center justify-center text-slate-500 hover:bg-white hover:text-cam-600 rounded-xl transition-all disabled:opacity-40"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex-1 min-w-[200px]">
                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={isOutOfStock}
                  className="w-full bg-navy-900 hover:bg-cam-600 text-white py-4 rounded-2xl font-black text-sm uppercase tracking-widest flex items-center justify-center gap-3 transition-all shadow-xl shadow-navy-900/10 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ShoppingCart className="w-5 h-5" />
                  {isOutOfStock ? 'Đã hết hàng' : 'Thêm vào túi sách'}
                </button>
              </div>

              <button
                type="button"
                onClick={handleToggleWishlist}
                title={isFavorite ? 'Xóa khỏi yêu thích' : 'Thêm vào yêu thích'}
                className={`p-4 rounded-2xl border-2 transition-all ${
                  isFavorite
                    ? 'bg-cam-500 border-cam-500 text-white shadow-lg shadow-cam-500/20'
                    : 'bg-white border-slate-200 text-slate-400 hover:border-cam-500 hover:text-cam-500'
                }`}
              >
                <Heart className={`w-5 h-5 ${isFavorite ? 'fill-current' : ''}`} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 border-t border-slate-100 pt-8">
              <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-2xl">
                <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-sm">
                  <Truck className="w-5 h-5 text-cam-600" />
                </div>
                <div>
                  <p className="text-xs font-black text-navy-900 uppercase">Giao hàng</p>
                  <p className="text-[11px] text-slate-500 font-bold uppercase">Miễn phí &gt; 300k</p>
                </div>
              </div>
              <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-2xl">
                <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-sm">
                  <RotateCcw className="w-5 h-5 text-cam-600" />
                </div>
                <div>
                  <p className="text-xs font-black text-navy-900 uppercase">Đổi trả</p>
                  <p className="text-[11px] text-slate-500 font-bold uppercase">Trong 7 ngày</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Các Tab Mô tả / Thông số / Đánh giá */}
        <div className="mt-24">
          <div className="flex flex-wrap justify-center gap-1 lg:gap-8 bg-slate-50 p-1.5 rounded-2xl mb-12 w-fit mx-auto">
            {[
              { id: 'description', label: 'Mô tả nội dung' },
              { id: 'details', label: 'Thông số kỹ thuật' },
              { id: 'reviews', label: `Đánh giá (${reviews.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-6 sm:px-8 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
                  activeTab === tab.id ? 'bg-navy-900 text-white shadow-lg' : 'text-slate-400 hover:text-navy-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="max-w-4xl mx-auto animate-fade-in">
            {activeTab === 'description' && (
              <div className="relative group">
                <div className="space-y-6 text-slate-600 leading-relaxed font-medium text-lg italic border-l-4 border-cam-500 pl-8">
                  {(product.description || 'Đang cập nhật mô tả sản phẩm.')
                    .split('\n')
                    .map((para, i) => (
                      <p key={i}>{para}</p>
                    ))}
                </div>
              </div>
            )}

            {activeTab === 'details' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-50 rounded-3xl p-10 border border-slate-100">
                {[
                  { label: 'Mã hàng (ISBN)', key: 'isbn' },
                  { label: 'Nhà xuất bản', key: 'publisher' },
                  { label: 'Năm xuất bản', key: 'publishedYear' },
                  { label: 'Trọng lượng', key: 'weight' },
                  { label: 'Kích thước', key: 'dimensions' },
                ].map((spec) => (
                  <div key={spec.key} className="flex flex-col gap-1 border-b border-white pb-4">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                      {spec.label}
                    </span>
                    <span className="text-sm font-bold text-navy-900 uppercase">
                      {product[spec.key] || 'Chưa cập nhật'}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'reviews' && (
              <div className="space-y-12">
                {user && hasPurchased && (
                  <div className="bg-slate-50 rounded-3xl p-8 border border-slate-100">
                    <h3 className="text-xl font-bold text-navy-900 mb-6">Viết đánh giá của bạn</h3>
                    <form onSubmit={handleSubmitReview} className="space-y-4">
                      <div className="flex gap-2">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setUserReview({ ...userReview, rating: star })}
                            className={`w-8 h-8 ${star <= userReview.rating ? 'text-cam-500' : 'text-slate-300'}`}
                          >
                            <Star className={`w-full h-full ${star <= userReview.rating ? 'fill-current' : ''}`} />
                          </button>
                        ))}
                      </div>
                      <textarea
                        className="w-full bg-white border border-slate-200 rounded-2xl p-4 text-sm focus:border-cam-500 outline-none transition-all"
                        placeholder="Chia sẻ trải nghiệm của bạn về cuốn sách..."
                        rows="4"
                        required
                        value={userReview.comment}
                        onChange={(e) => setUserReview({ ...userReview, comment: e.target.value })}
                      />
                      <button
                        type="submit"
                        disabled={submittingReview}
                        className="bg-navy-900 text-white px-8 py-3 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-cam-600 transition-all disabled:opacity-50"
                      >
                        {submittingReview ? 'Đang gửi...' : 'Gửi đánh giá'}
                      </button>
                    </form>
                  </div>
                )}

                {user && !hasPurchased && user.role !== 'admin' && (
                  <div className="p-6 bg-cam-50 rounded-2xl border border-cam-200 flex items-center gap-4 text-cam-700">
                    <Star className="w-6 h-6 fill-current" />
                    <p className="font-bold">Bạn cần hoàn thành mua sản phẩm này để có thể đánh giá.</p>
                  </div>
                )}

                <div className="space-y-6">
                  {reviews.length === 0 ? (
                    <div className="text-center py-10 text-slate-400 italic">
                      Chưa có đánh giá nào cho sản phẩm này.
                    </div>
                  ) : (
                    reviews.map((review) => (
                      <div key={review.id} className="bg-white border-b border-slate-100 pb-8 group">
                        <div className="flex justify-between items-start mb-4">
                          <div className="flex items-center gap-4">
                            <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center text-navy-900 font-bold uppercase">
                              {review.username.slice(0, 2)}
                            </div>
                            <div>
                              <p className="font-bold text-navy-900">{review.username}</p>
                              <div className="flex text-cam-400 scale-75 origin-left">
                                {[...Array(5)].map((_, i) => (
                                  <Star key={i} className={`w-4 h-4 ${i < review.rating ? 'fill-current' : ''}`} />
                                ))}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-4">
                            <span className="text-xs text-slate-400 font-medium">
                              {new Date(review.createdAt).toLocaleDateString('vi-VN')}
                            </span>
                            {user?.role === 'admin' && (
                              <button
                                onClick={() => setReviewToDelete(review)}
                                className="text-slate-300 hover:text-red-500 transition-colors p-2"
                                title="Xóa đánh giá"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                        <p className="text-slate-600 leading-relaxed pl-16 italic font-medium">
                          &ldquo;{review.comment}&rdquo;
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Sách liên quan */}
        {relatedProducts.length > 0 && (
          <div className="mt-32">
            <div className="flex items-center justify-between mb-12">
              <div className="flex flex-col gap-2">
                <span className="text-cam-500 text-xs font-black uppercase tracking-[0.3em]">Cùng bộ sưu tập</span>
                <h2 className="text-3xl font-black text-navy-900 uppercase">Khám phá thêm</h2>
              </div>
              <Link
                to="/all-categories"
                className="group flex items-center gap-3 text-xs font-black uppercase tracking-widest text-navy-900"
              >
                Xem tất cả{' '}
                <div className="w-8 h-8 bg-slate-100 rounded-full flex items-center justify-center group-hover:bg-navy-900 group-hover:text-white transition-all">
                  <ChevronRight className="w-4 h-4" />
                </div>
              </Link>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-8">
              {relatedProducts.map((p) => (
                <Link
                  key={p.id}
                  to={`/product/${p.id}`}
                  className="group flex flex-col h-full bg-white rounded-3xl border border-slate-50 hover:border-cam-500/20 hover:shadow-2xl transition-all duration-500 overflow-hidden"
                >
                  <div className="aspect-[3/4] bg-slate-50 overflow-hidden relative">
                    <img
                      src={p.image}
                      alt={p.name}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                    />
                    <div className="absolute inset-0 bg-navy-900/0 group-hover:bg-navy-900/10 transition-all"></div>
                  </div>
                  <div className="p-6 flex flex-col flex-grow">
                    <h4 className="font-bold text-navy-900 mb-1 group-hover:text-cam-600 transition-colors line-clamp-1">
                      {p.name}
                    </h4>
                    <p className="text-[10px] font-black text-slate-400 mb-4 uppercase tracking-widest">
                      {p.author || 'Đang cập nhật'}
                    </p>
                    <p className="text-sm font-black text-cam-600 mt-auto">{formatCurrency(p.price)}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Modal xác nhận xóa đánh giá */}
      <Modal
        isOpen={Boolean(reviewToDelete)}
        onClose={() => setReviewToDelete(null)}
        title="Xác nhận xóa đánh giá"
      >
        <div className="text-center p-4">
          <p className="text-slate-600 font-medium mb-6">
            Bạn có chắc chắn muốn xóa đánh giá của <strong className="text-navy-900">{reviewToDelete?.username}</strong>?
          </p>
          <div className="flex justify-center gap-3">
            <button
              onClick={() => setReviewToDelete(null)}
              className="px-6 py-3 text-sm font-bold text-slate-500 hover:text-navy-900"
            >
              Hủy
            </button>
            <button
              onClick={confirmDeleteReview}
              className="px-8 py-3 bg-red-600 text-white rounded-2xl font-black hover:bg-red-700 transition-all"
            >
              Đồng ý xóa
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default ProductDetail;
