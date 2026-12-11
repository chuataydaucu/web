import { formatCurrency } from '../../utils/formatCurrency';
import { useCart } from '../../context/CartContext';
import { ShoppingCart, Heart } from 'lucide-react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useWishlist } from '../../context/WishlistContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const ProductCard = ({ product, compact = false }) => {
  const { addToCart } = useCart();
  const { addToast } = useToast();
  const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlist();
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const isFavorite = isInWishlist(product.id);
  const isOutOfStock = Number(product.stock ?? 0) <= 0;

  const handleWishlist = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      navigate('/login');
      return;
    }
    if (isFavorite) {
      removeFromWishlist(product.id);
    } else {
      addToWishlist(product);
    }
  };

  return (
    <div
      className={`bg-white rounded-[2rem] shadow-sm border border-slate-100 overflow-hidden hover:shadow-2xl hover:scale-[1.02] transition-all duration-500 flex flex-col h-full group relative ${
        compact ? 'max-w-sm w-full' : ''
      }`}
    >
      <Link
        to={`/product/${product.id}`}
        state={{ from: location.pathname }}
        className="absolute inset-0 z-10"
      ></Link>

      {/* Khung ảnh tỉ lệ bìa sách 3:4 dùng object-contain để không bị cắt mất chữ tiêu đề bìa */}
      <div className="relative aspect-[3/4] bg-slate-50 border-b border-slate-100 overflow-hidden p-3 flex items-center justify-center">
        <img
          src={product.image}
          alt={product.name}
          className="w-full h-full object-contain rounded-xl group-hover:scale-105 transition-transform duration-700"
        />

        {/* Chỉ hiển thị nhãn khi hết hàng hoặc đang giảm giá thay vì gắn cứng 'Mới Nhất' */}
        {isOutOfStock ? (
          <div className="absolute top-3 left-3 bg-red-600/95 backdrop-blur-md text-white text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-xl shadow-md z-20">
            Hết hàng
          </div>
        ) : product.discountPercentage > 0 ? (
          <div className="absolute top-3 left-3 bg-cam-500/95 backdrop-blur-md text-white text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-xl shadow-md z-20">
            -{product.discountPercentage}%
          </div>
        ) : null}

        <button
          onClick={handleWishlist}
          aria-label={isFavorite ? 'Xóa khỏi yêu thích' : 'Thêm vào yêu thích'}
          className={`absolute top-3 right-3 p-2 rounded-xl shadow-md z-20 transition-all duration-300 transform group-hover:scale-110 ${
            isFavorite
              ? 'bg-secondary text-white'
              : 'bg-white/90 backdrop-blur-md text-slate-400 hover:text-secondary'
          }`}
        >
          <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
        </button>
      </div>

      <div className={`${compact ? 'p-5' : 'p-6'} flex flex-col flex-grow relative z-20 pointer-events-none`}>
        <h3
          className={`${
            compact ? 'text-base' : 'text-lg'
          } font-headline font-black text-navy-900 mb-1 line-clamp-1 group-hover:text-cam-600 transition-colors uppercase tracking-tight`}
        >
          {product.name}
        </h3>

        <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-slate-400 mb-3">
          <span className="text-cam-500">Tác giả:</span>
          <span className="truncate max-w-[160px]">{product.author || 'Đang cập nhật'}</span>
        </div>

        {product.description && (
          <p
            className={`text-slate-500 leading-relaxed italic ${
              compact ? 'text-[11px] mb-4 line-clamp-1' : 'text-sm mb-6 line-clamp-2'
            } flex-grow`}
          >
            {product.description}
          </p>
        )}

        <div
          className={`flex items-center justify-between mt-auto ${
            compact ? 'pt-4' : 'pt-6'
          } border-t border-slate-50 pointer-events-auto`}
        >
          <div className="flex flex-col">
            <span className="text-[9px] font-black text-slate-400 uppercase tracking-tighter leading-none mb-1">
              Giá bán
            </span>
            <span className={`${compact ? 'text-lg' : 'text-xl'} text-cam-600 font-black leading-none`}>
              {formatCurrency(product.price)}
            </span>
          </div>
          <button
            disabled={isOutOfStock}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (!user) {
                addToast('Vui lòng đăng nhập để thực hiện hành động này', 'info');
                navigate('/login');
                return;
              }
              addToCart(product);
            }}
            className={`${
              compact ? 'w-10 h-10' : 'w-12 h-12'
            } bg-navy-900 text-white rounded-2xl hover:bg-cam-500 transition-all duration-300 flex items-center justify-center shadow-lg hover:shadow-cam-500/30 transform hover:-translate-y-1 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed`}
            title={isOutOfStock ? 'Sản phẩm đã hết hàng' : 'Thêm vào giỏ'}
          >
            <ShoppingCart className={`${compact ? 'w-4 h-4' : 'w-5 h-5'}`} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProductCard;
