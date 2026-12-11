import { useState, useEffect, useRef, useMemo } from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import {
  ShoppingCart,
  Heart,
  User,
  LogOut,
  SlidersHorizontal,
  X,
  Search,
  Book,
  Wrench,
  Menu,
  Bell,
  CheckCheck,
  Package,
} from 'lucide-react';
import Breadcrumbs from '../ui/Breadcrumbs';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useWishlist } from '../../context/WishlistContext';
import { api } from '../../services/api';

// Thành phần bọc icon điều hướng được tách ra ngoài để tránh re-mount khi ClientLayout render lại
const NavIconWrapper = ({ children, isActive, badgeCount }) => (
  <div className="relative flex items-center justify-center">
    {isActive && (
      <div className="absolute inset-0 w-12 h-12 -m-3 bg-cam-100 rounded-full opacity-80 z-[-1]"></div>
    )}
    {children}
    {badgeCount > 0 && (
      <span className="absolute -top-2 -right-2 bg-secondary text-white text-[11px] font-bold rounded-full w-5 h-5 flex items-center justify-center shadow-sm">
        {badgeCount}
      </span>
    )}
  </div>
);

const ClientLayout = () => {
  const { cartCount } = useCart();
  const { user, logout } = useAuth();
  const { wishlist } = useWishlist();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchQuery, setSearchQuery] = useState('');
  const [allProducts, setAllProducts] = useState([]);
  const [isFocused, setIsFocused] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const searchRef = useRef(null);

  // Trạng thái bộ lọc nâng cao
  const [categories, setCategories] = useState([]);
  const [isAdvancedFilterOpen, setIsAdvancedFilterOpen] = useState(false);
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterMinPrice, setFilterMinPrice] = useState('');
  const [filterMaxPrice, setFilterMaxPrice] = useState('');
  const [siteSettings, setSiteSettings] = useState(null);
  const filterRef = useRef(null);

  // Trạng thái chuông thông báo đơn hàng của khách hàng
  const [notifications, setNotifications] = useState([]);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const notifRef = useRef(null);

  useEffect(() => {
    Promise.all([
      api.getProducts(),
      api.getCategories(),
      api.getSettings().catch(() => null),
    ])
      .then(([productsData, categoriesData, settingsData]) => {
        setAllProducts(productsData);
        setCategories(categoriesData);
        if (settingsData) setSiteSettings(settingsData);
      })
      .catch((err) => console.error('Không thể tải dữ liệu cho layout:', err));
  }, []);

  // Gợi ý tìm kiếm theo tên sách, tác giả và mã ISBN
  const suggestions = useMemo(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) return [];
    const lowerQ = trimmed.toLowerCase();
    return allProducts
      .filter(
        (p) =>
          (p.name && p.name.toLowerCase().includes(lowerQ)) ||
          (p.author && p.author.toLowerCase().includes(lowerQ)) ||
          (p.isbn && p.isbn.toLowerCase().includes(lowerQ))
      )
      .slice(0, 5);
  }, [searchQuery, allProducts]);

  // Tải & tự động đồng bộ thông báo đơn hàng của khách hàng mỗi 5 giây
  useEffect(() => {
    if (!user?.id) return;

    let active = true;
    const loadNotifications = () => {
      api
        .getNotifications(user.id)
        .then((data) => {
          if (active && Array.isArray(data)) {
            setNotifications(
              data.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
            );
          }
        })
        .catch(() => {});
    };

    loadNotifications();
    const intervalId = setInterval(loadNotifications, 5000);
    return () => {
      active = false;
      clearInterval(intervalId);
    };
  }, [user?.id]);

  // Đóng dropdown khi bấm ra ngoài
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        searchRef.current &&
        !searchRef.current.contains(event.target) &&
        !filterRef.current?.contains(event.target)
      ) {
        setIsFocused(false);
      }
      if (filterRef.current && !filterRef.current.contains(event.target)) {
        setIsAdvancedFilterOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setIsNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const visibleNotifications = user ? notifications : [];
  const unreadCount = visibleNotifications.filter((n) => !n.isRead).length;

  const handleNotificationClick = async (notif) => {
    setIsNotifOpen(false);
    if (!notif.isRead) {
      setNotifications((prev) =>
        prev.map((n) => (n.id === notif.id ? { ...n, isRead: true } : n))
      );
      api.patchNotification(notif.id, { isRead: true }).catch(() => {});
    }
    const targetUrl = notif.orderId
      ? `/profile?tab=orders&orderId=${encodeURIComponent(notif.orderId)}`
      : '/profile?tab=orders';
    navigate(targetUrl);
  };

  const handleMarkAllRead = async () => {
    const unread = visibleNotifications.filter((n) => !n.isRead);
    if (unread.length === 0) return;
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    await Promise.all(
      unread.map((n) => api.patchNotification(n.id, { isRead: true }).catch(() => {}))
    );
  };

  const handleLogout = () => {
    logout();
    setIsMobileMenuOpen(false);
    navigate('/');
  };

  const handleSearch = (e) => {
    if (e) e.preventDefault();
    setIsFocused(false);
    setIsAdvancedFilterOpen(false);
    setIsMobileMenuOpen(false);

    const params = new URLSearchParams();
    if (searchQuery.trim()) params.append('q', searchQuery.trim());
    if (filterCategory !== 'all') params.append('category', filterCategory);
    if (filterMinPrice) params.append('minPrice', filterMinPrice);
    if (filterMaxPrice) params.append('maxPrice', filterMaxPrice);

    navigate(`/search?${params.toString()}`);
  };

  const isCartActive = location.pathname === '/cart';
  const isWishlistActive = location.pathname === '/wishlist';
  const isProfileActive =
    location.pathname === '/profile' ||
    location.pathname === '/login' ||
    location.pathname === '/register';

  // Màn hình bảo trì cho khách hàng (Admin vẫn được truy cập bình thường)
  if (siteSettings?.maintenanceMode && user?.role !== 'admin') {
    return (
      <div className="min-h-screen bg-navy-900 text-white flex items-center justify-center p-6">
        <div className="max-w-lg w-full bg-white/5 border border-white/10 rounded-[2.5rem] p-10 text-center backdrop-blur-md shadow-2xl space-y-6">
          <div className="w-20 h-20 bg-cam-500/20 text-cam-400 rounded-3xl flex items-center justify-center mx-auto">
            <Wrench className="w-10 h-10" />
          </div>
          <h1 className="text-3xl font-black tracking-tight">Hệ thống đang bảo trì</h1>
          <p className="text-slate-300 text-base leading-relaxed">
            {siteSettings.maintenanceMessage ||
              'Hệ thống đang được bảo trì để nâng cấp trải nghiệm. Vui lòng quay lại sau.'}
          </p>
          {siteSettings.maintenanceTime && (
            <div className="inline-block bg-cam-500/20 border border-cam-500/30 text-cam-300 px-5 py-2.5 rounded-2xl text-sm font-bold">
              Thời gian dự kiến: {siteSettings.maintenanceTime}
            </div>
          )}
        </div>
      </div>
    );
  }

  const siteName = siteSettings?.siteName || 'TayfBook';
  const siteTagline = siteSettings?.siteTagline || 'Modern Academic';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 font-sans">
      <header className="bg-white fixed top-0 left-0 right-0 z-50 py-4 border-b border-slate-200 shadow-sm">
        <div className="container mx-auto px-4 sm:px-6 flex items-center justify-between gap-4 sm:gap-8">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3 shrink-0 group">
            <div className="w-10 h-10 bg-navy-900 rounded-xl flex items-center justify-center group-hover:bg-cam-500 transition-colors duration-300 shadow-lg shadow-navy-900/10">
              <Book className="w-6 h-6 text-cam-500 group-hover:text-white transition-colors" aria-hidden="true" />
            </div>
            <div className="flex flex-col">
              <span className="font-headline font-extrabold text-2xl tracking-tighter text-navy-900 leading-tight">
                {siteName}
              </span>
              <span className="text-xs text-slate-500 font-bold uppercase tracking-widest leading-none">
                {siteTagline}
              </span>
            </div>
          </Link>

          {/* Thanh tìm kiếm & Bộ lọc nâng cao (Desktop/Tablet) */}
          <div ref={filterRef} className="hidden md:flex flex-1 max-w-2xl relative">
            <form onSubmit={handleSearch} className="w-full flex relative items-center">
              <Search className="w-4 h-4 text-neutral absolute left-4" />
              <input
                ref={searchRef}
                type="text"
                placeholder="Tìm tên sách, tác giả, ISBN..."
                className="w-full bg-slate-100 text-primary border border-transparent rounded-full py-2.5 pl-10 pr-10 focus:outline-none focus:ring-1 focus:ring-secondary focus:bg-white placeholder-neutral text-sm transition-colors"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setIsFocused(true)}
              />
              <button
                type="button"
                onClick={() => setIsAdvancedFilterOpen(!isAdvancedFilterOpen)}
                className={`absolute right-4 text-neutral hover:text-secondary transition-colors ${
                  isAdvancedFilterOpen ? 'text-secondary' : ''
                }`}
                title="Lọc nâng cao"
              >
                <SlidersHorizontal className="w-4 h-4" />
              </button>
            </form>

            {/* Dropdown Bộ lọc nâng cao */}
            {isAdvancedFilterOpen && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-xl shadow-xl border border-slate-200 p-6 z-50 text-slate-800">
                <div className="flex justify-between items-center mb-4 pb-3 border-b border-slate-100">
                  <h3 className="font-bold text-primary text-lg flex items-center gap-2">
                    <SlidersHorizontal className="w-5 h-5 text-secondary" />
                    Bộ Lọc Nâng Cao
                  </h3>
                  <button
                    type="button"
                    onClick={() => setIsAdvancedFilterOpen(false)}
                    className="text-neutral hover:text-red-500"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="space-y-5">
                  <div>
                    <label className="block text-sm font-semibold text-primary mb-2">Danh mục sách</label>
                    <select
                      value={filterCategory}
                      onChange={(e) => setFilterCategory(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-1 focus:ring-secondary bg-slate-50"
                    >
                      <option value="all">Tất cả danh mục</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-primary mb-2">Khoảng giá (VNĐ)</label>
                    <div className="flex items-center gap-3">
                      <input
                        type="number"
                        min="0"
                        placeholder="Từ..."
                        value={filterMinPrice}
                        onChange={(e) => setFilterMinPrice(e.target.value)}
                        className="w-1/2 border border-slate-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-1 focus:ring-secondary bg-slate-50"
                      />
                      <span className="text-neutral font-medium">-</span>
                      <input
                        type="number"
                        min="0"
                        placeholder="Đến..."
                        value={filterMaxPrice}
                        onChange={(e) => setFilterMaxPrice(e.target.value)}
                        className="w-1/2 border border-slate-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-1 focus:ring-secondary bg-slate-50"
                      />
                    </div>
                  </div>

                  <div className="pt-4 flex gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setFilterCategory('all');
                        setFilterMinPrice('');
                        setFilterMaxPrice('');
                      }}
                      className="flex-1 py-2.5 border border-slate-300 rounded-lg text-neutral font-medium hover:bg-slate-50 transition-colors"
                    >
                      Xóa bộ lọc
                    </button>
                    <button
                      type="button"
                      onClick={handleSearch}
                      className="flex-1 py-2.5 bg-primary text-white rounded-lg font-medium hover:bg-primary-hover transition-colors shadow-sm"
                    >
                      Áp dụng lọc
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Danh sách gợi ý tìm kiếm */}
            {isFocused && searchQuery.trim() && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-lg shadow-xl border border-slate-200 overflow-hidden z-50 text-slate-800">
                {suggestions.length > 0 ? (
                  <ul className="divide-y divide-slate-100">
                    {suggestions.map((product) => (
                      <li key={product.id}>
                        <Link
                          to={`/product/${product.id}`}
                          onClick={() => {
                            setIsFocused(false);
                            setSearchQuery('');
                          }}
                          className="flex items-center gap-3 p-3 hover:bg-slate-50 transition-colors"
                        >
                          <img src={product.image} alt="" className="w-10 h-14 object-cover rounded shadow-sm" />
                          <div className="flex flex-col">
                            <span className="font-semibold text-sm text-primary line-clamp-1">{product.name}</span>
                            <span className="text-xs text-secondary">{product.author || 'Đang cập nhật'}</span>
                          </div>
                        </Link>
                      </li>
                    ))}
                    <li>
                      <button
                        type="button"
                        onClick={handleSearch}
                        className="w-full text-center p-3 text-sm font-medium text-neutral hover:text-primary hover:bg-slate-50 bg-slate-50/50"
                      >
                        Xem tất cả kết quả cho &ldquo;{searchQuery}&rdquo;
                      </button>
                    </li>
                  </ul>
                ) : (
                  <div className="p-4 text-center text-sm text-neutral">Không tìm thấy sách phù hợp</div>
                )}
              </div>
            )}
          </div>

          {/* Điều hướng bên phải */}
          <div className="flex items-center gap-4 sm:gap-8 shrink-0">
            <nav className="hidden lg:flex items-center gap-8 font-black text-[11px] uppercase tracking-[0.2em] text-slate-400">
              <Link
                to="/"
                className={`transition-all ${
                  location.pathname === '/'
                    ? 'text-navy-900 border-b-2 border-cam-500 pb-1'
                    : 'hover:text-cam-500'
                }`}
              >
                Trang Chủ
              </Link>
              <Link
                to="/book-hot"
                className={`transition-all ${
                  location.pathname === '/book-hot'
                    ? 'text-navy-900 border-b-2 border-cam-500 pb-1'
                    : 'hover:text-cam-500'
                }`}
              >
                Sách Hot
              </Link>
              <Link
                to="/blog"
                className={`transition-all ${
                  location.pathname === '/blog'
                    ? 'text-navy-900 border-b-2 border-cam-500 pb-1'
                    : 'hover:text-cam-500'
                }`}
              >
                Blog Sách
              </Link>
            </nav>

            <div className="flex items-center gap-4 sm:gap-6">
              <Link to="/wishlist" aria-label="Danh sách yêu thích">
                <NavIconWrapper isActive={isWishlistActive} badgeCount={wishlist.length}>
                  <Heart
                    className={`w-5 h-5 transition-colors ${
                      isWishlistActive ? 'text-secondary fill-current' : 'text-slate-400 hover:text-secondary'
                    }`}
                  />
                </NavIconWrapper>
              </Link>

              <Link to="/cart" aria-label="Giỏ hàng">
                <NavIconWrapper isActive={isCartActive} badgeCount={cartCount}>
                  <ShoppingCart
                    className={`w-5 h-5 transition-colors ${
                      isCartActive ? 'text-secondary fill-current' : 'text-slate-400 hover:text-secondary'
                    }`}
                  />
                </NavIconWrapper>
              </Link>

              {/* Quả chuông thông báo đơn hàng cho khách hàng đã đăng nhập */}
              {user && (
                <div ref={notifRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setIsNotifOpen((prev) => !prev)}
                    aria-label="Thông báo đơn hàng"
                    title="Thông báo đơn hàng"
                    className="flex items-center justify-center focus:outline-none"
                  >
                    <NavIconWrapper isActive={isNotifOpen} badgeCount={unreadCount}>
                      <Bell
                        className={`w-5 h-5 transition-colors ${
                          isNotifOpen ? 'text-secondary fill-current' : 'text-slate-400 hover:text-secondary'
                        }`}
                      />
                    </NavIconWrapper>
                  </button>

                  {isNotifOpen && (
                    <div className="absolute right-0 top-full mt-4 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden z-50 animate-fade-in">
                      <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
                        <div className="flex items-center gap-2">
                          <Bell className="w-4 h-4 text-cam-500" />
                          <h4 className="text-sm font-black text-navy-900">Thông báo đơn hàng</h4>
                          {unreadCount > 0 && (
                            <span className="px-2 py-0.5 bg-cam-100 text-cam-700 text-[10px] font-black rounded-full">
                              {unreadCount} mới
                            </span>
                          )}
                        </div>
                        {unreadCount > 0 && (
                          <button
                            type="button"
                            onClick={handleMarkAllRead}
                            className="text-[11px] font-bold text-cam-600 hover:text-cam-700 flex items-center gap-1"
                          >
                            <CheckCheck className="w-3.5 h-3.5" /> Đã đọc hết
                          </button>
                        )}
                      </div>

                      <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                        {visibleNotifications.length === 0 ? (
                          <div className="p-8 text-center text-slate-400">
                            <Package className="w-8 h-8 mx-auto mb-2 opacity-40" />
                            <p className="text-xs font-bold">Chưa có thông báo đơn hàng nào</p>
                          </div>
                        ) : (
                          visibleNotifications.map((notif) => (
                            <button
                              key={notif.id}
                              type="button"
                              onClick={() => handleNotificationClick(notif)}
                              className={`w-full text-left px-5 py-4 hover:bg-slate-50 transition-colors flex gap-3 items-start ${
                                !notif.isRead ? 'bg-cam-50/40' : 'bg-white'
                              }`}
                            >
                              <div
                                className={`w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ${
                                  notif.type === 'order_cancelled'
                                    ? 'bg-red-500'
                                    : !notif.isRead
                                    ? 'bg-cam-500'
                                    : 'bg-slate-200'
                                }`}
                              />
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-black text-navy-900 leading-snug mb-1">
                                  {notif.title}
                                </p>
                                <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                                  {notif.message}
                                </p>
                                <p className="text-[10px] text-slate-400 font-bold mt-1.5">
                                  {notif.createdAt
                                    ? new Date(notif.createdAt).toLocaleString('vi-VN')
                                    : ''}
                                </p>
                              </div>
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {user ? (
                <div className="flex items-center gap-4 sm:gap-6">
                  <Link
                    to={user.role === 'admin' || user.role === 'staff' ? '/admin' : '/profile'}
                    aria-label="Tài khoản"
                  >
                    <NavIconWrapper isActive={location.pathname === '/profile' || location.pathname === '/admin'}>
                      <div
                        className={`w-7 h-7 rounded-full overflow-hidden border-2 transition-all ${
                          location.pathname === '/profile' ? 'border-secondary' : 'border-slate-200'
                        }`}
                      >
                        <img
                          src={`https://ui-avatars.com/api/?name=${encodeURIComponent(
                            user.username
                          )}&background=f59e0b&color=fff`}
                          alt={user.username}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    </NavIconWrapper>
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="hidden sm:block text-slate-400 hover:text-red-500 transition-colors"
                    title="Đăng xuất"
                  >
                    <LogOut className="w-5 h-5" />
                  </button>
                </div>
              ) : (
                <Link to="/login" aria-label="Đăng nhập">
                  <NavIconWrapper isActive={isProfileActive}>
                    <User
                      className={`w-6 h-6 transition-colors ${
                        isProfileActive ? 'text-secondary' : 'text-slate-400 hover:text-secondary'
                      }`}
                    />
                  </NavIconWrapper>
                </Link>
              )}

              {/* Nút mở menu di động */}
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="lg:hidden p-2 text-navy-900 hover:bg-slate-100 rounded-xl transition-colors"
                aria-label="Mở menu điều hướng"
              >
                {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Menu điều hướng & tìm kiếm trên thiết bị di động */}
        {isMobileMenuOpen && (
          <div className="lg:hidden bg-white border-t border-slate-100 px-6 py-5 space-y-4 shadow-lg">
            <form onSubmit={handleSearch} className="md:hidden relative flex items-center">
              <Search className="w-4 h-4 text-neutral absolute left-4" />
              <input
                type="text"
                placeholder="Tìm tên sách, tác giả, ISBN..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-100 text-primary rounded-full py-2.5 pl-10 pr-4 text-sm outline-none focus:ring-1 focus:ring-secondary"
              />
            </form>
            <nav className="flex flex-col gap-3 font-black text-xs uppercase tracking-widest text-slate-500">
              <Link to="/" onClick={() => setIsMobileMenuOpen(false)} className="py-2 hover:text-cam-500">
                Trang Chủ
              </Link>
              <Link to="/all-categories" onClick={() => setIsMobileMenuOpen(false)} className="py-2 hover:text-cam-500">
                Danh Mục Sách
              </Link>
              <Link to="/book-hot" onClick={() => setIsMobileMenuOpen(false)} className="py-2 hover:text-cam-500">
                Sách Hot
              </Link>
              <Link to="/blog" onClick={() => setIsMobileMenuOpen(false)} className="py-2 hover:text-cam-500">
                Blog Sách
              </Link>
              <Link to="/about" onClick={() => setIsMobileMenuOpen(false)} className="py-2 hover:text-cam-500">
                Về Chúng Tôi
              </Link>
              {user && (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="py-2 text-left text-red-500 hover:text-red-600 flex items-center gap-2"
                >
                  <LogOut className="w-4 h-4" /> Đăng xuất
                </button>
              )}
            </nav>
          </div>
        )}
      </header>

      <main className="flex-grow bg-slate-50 pt-[88px]">
        <Breadcrumbs />
        <Outlet />
      </main>

      {/* Chân trang */}
      <footer className="bg-white py-20 border-t border-slate-100 text-sm">
        <div className="container mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-16">
            {/* Cột 1: Logo & Thông tin liên hệ */}
            <div className="flex flex-col gap-5">
              <Link to="/" className="flex items-center gap-4 group">
                <div className="w-12 h-12 bg-navy-900 rounded-2xl flex items-center justify-center group-hover:bg-cam-500 transition-all duration-300 shadow-xl">
                  <Book className="w-7 h-7 text-cam-500 group-hover:text-white transition-colors" />
                </div>
                <div className="flex flex-col">
                  <span className="font-headline font-black text-3xl tracking-tighter text-navy-900 leading-none">
                    {siteName}
                  </span>
                  <span className="text-xs text-slate-400 font-black uppercase tracking-[0.2em] mt-1">
                    {siteTagline}
                  </span>
                </div>
              </Link>
              <p className="text-slate-500 leading-relaxed max-w-xs font-medium">
                {siteSettings?.siteDescription ||
                  'Trải nghiệm đọc sách tinh tế cho người Việt. Nâng tầm trí thức Việt.'}
              </p>
              <div className="text-xs text-slate-400 space-y-1 font-medium">
                {siteSettings?.contactEmail && <p>Email: {siteSettings.contactEmail}</p>}
                {siteSettings?.contactPhone && <p>Hotline: {siteSettings.contactPhone}</p>}
                {siteSettings?.contactAddress && <p>Địa chỉ: {siteSettings.contactAddress}</p>}
              </div>
            </div>

            {/* Cột 2: Sản phẩm */}
            <div>
              <h4 className="font-black text-navy-900 uppercase tracking-[0.2em] text-[13px] mb-8">Sản phẩm</h4>
              <ul className="space-y-4 text-slate-500 font-bold text-[15px]">
                {categories.slice(0, 3).map((cat) => (
                  <li key={cat.id}>
                    <Link to={`/all-categories#cat-${cat.id}`} className="hover:text-cam-600 transition-colors">
                      {cat.name}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link to="/book-hot" className="hover:text-cam-600 transition-colors">
                    Sách bán chạy
                  </Link>
                </li>
              </ul>
            </div>

            {/* Cột 3: Hỗ trợ */}
            <div>
              <h4 className="font-black text-navy-900 uppercase tracking-[0.2em] text-[13px] mb-8">Hỗ trợ</h4>
              <ul className="space-y-4 text-slate-500 font-bold text-[15px]">
                <li>
                  <Link to="/about" className="hover:text-cam-600 transition-colors">
                    Về chúng tôi &amp; Liên hệ
                  </Link>
                </li>
                <li>
                  <Link to="/blog" className="hover:text-cam-600 transition-colors">
                    Blog Sách
                  </Link>
                </li>
                <li>
                  <Link to="/policy/warranty" className="hover:text-cam-600 transition-colors">
                    Chính sách bảo hành
                  </Link>
                </li>
                <li>
                  <Link to={user ? '/profile' : '/login'} className="hover:text-cam-600 transition-colors">
                    Tra cứu đơn hàng
                  </Link>
                </li>
              </ul>
            </div>

            {/* Cột 4: Pháp lý */}
            <div>
              <h4 className="font-black text-navy-900 uppercase tracking-[0.2em] text-[13px] mb-8">Pháp lý</h4>
              <ul className="space-y-4 text-slate-500 font-bold text-[15px]">
                <li>
                  <Link to="/policy/return" className="hover:text-cam-600 transition-colors">
                    Chính sách đổi trả
                  </Link>
                </li>
                <li>
                  <Link to="/policy/warranty" className="hover:text-cam-600 transition-colors">
                    Chính sách bảo hành
                  </Link>
                </li>
                <li>
                  <Link to="/policy/terms" className="hover:text-cam-600 transition-colors">
                    Điều khoản sử dụng
                  </Link>
                </li>
                <li>
                  <Link to="/all-categories" className="hover:text-cam-600 transition-colors">
                    Tất cả danh mục
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-8 border-t border-slate-100 flex flex-col items-center gap-4">
            <p className="text-xs font-black text-slate-300 uppercase tracking-[0.3em]">
              Hệ thống quản lý sách {siteName} v2.0 - Phục vụ 24/7
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default ClientLayout;
