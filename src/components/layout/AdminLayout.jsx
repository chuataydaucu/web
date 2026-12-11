import { useState } from 'react';
import { Outlet, Link, useNavigate, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  BookOpen,
  LayoutDashboard,
  Package,
  FolderTree,
  Users,
  LogOut,
  ShoppingCart,
  Settings,
  Monitor,
  Menu,
  X,
  ExternalLink,
} from 'lucide-react';

const AdminLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isAdmin = user?.role === 'admin';
  const canAccessPortal = user && (user.role === 'admin' || user.role === 'staff');

  if (!canAccessPortal) {
    return <Navigate to="/login" replace />;
  }

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const allMenuItems = [
    { path: '/admin', icon: LayoutDashboard, label: 'Bảng điều khiển', adminOnly: false },
    { path: '/admin/products', icon: Package, label: 'Quản lý sản phẩm', adminOnly: false },
    { path: '/admin/categories', icon: FolderTree, label: 'Quản lý danh mục', adminOnly: false },
    { path: '/admin/orders', icon: ShoppingCart, label: 'Quản lý đơn hàng', adminOnly: false },
    { path: '/admin/users', icon: Users, label: 'Quản lý người dùng', adminOnly: true },
    { path: '/admin/interface', icon: Monitor, label: 'Quản lý giao diện', adminOnly: true },
    { path: '/admin/settings', icon: Settings, label: 'Cài đặt hệ thống', adminOnly: true },
  ];

  // Ẩn hoàn toàn các mục chỉ dành cho Admin đối với vai trò Staff
  const menuItems = allMenuItems.filter((item) => !item.adminOnly || isAdmin);

  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      {/* Thanh tiêu đề cố định */}
      <header className="fixed top-0 left-0 right-0 h-16 bg-white border-b border-slate-200 z-50 flex items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="lg:hidden p-2 text-navy-900 hover:bg-slate-100 rounded-xl transition-colors"
            aria-label="Mở menu quản trị"
          >
            {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <Link to="/admin" className="flex items-center gap-2 shrink-0">
            <div className="w-8 h-8 bg-navy-900 rounded-lg flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-cam-500" />
            </div>
            <div className="flex flex-col">
              <span className="font-headline font-bold text-lg leading-tight text-navy-900">
                TayfBook Quản Trị
              </span>
              <span className="text-[10px] text-slate-500 font-medium">Hệ thống điều hành</span>
            </div>
          </Link>
        </div>

        <div className="flex items-center gap-4 sm:gap-6">
          <Link
            to="/"
            className="hidden sm:flex items-center gap-2 text-xs font-bold text-slate-500 hover:text-cam-600 px-3 py-1.5 bg-slate-50 rounded-xl transition-colors"
          >
            <ExternalLink className="w-4 h-4" /> Xem cửa hàng
          </Link>

          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <div className="text-sm font-bold text-navy-900 leading-none">{user.username}</div>
              <div className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider mt-1">
                {isAdmin ? 'Quản trị viên' : 'Nhân viên bán hàng'}
              </div>
            </div>
            <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-slate-100 bg-cam-100 flex items-center justify-center">
              <img
                src={`https://ui-avatars.com/api/?name=${encodeURIComponent(
                  user.username
                )}&background=f59e0b&color=fff`}
                alt={user.username}
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </header>

      <div className="flex pt-16 min-h-screen">
        {/* Lớp phủ trên màn hình nhỏ */}
        {sidebarOpen && (
          <div
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 bg-navy-900/40 z-30 lg:hidden"
          />
        )}

        {/* Thanh điều hướng bên trái */}
        <aside
          className={`w-64 bg-navy-900 text-white flex flex-col fixed left-0 bottom-0 top-16 z-40 transition-transform duration-300 ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          }`}
        >
          <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto custom-scrollbar">
            {menuItems.map((item) => {
              const isActive =
                location.pathname === item.path ||
                (item.path !== '/admin' && location.pathname.startsWith(item.path));
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group ${
                    isActive
                      ? 'bg-cam-500 text-white shadow-lg shadow-cam-500/20'
                      : 'text-slate-400 hover:bg-navy-800 hover:text-white'
                  }`}
                >
                  <item.icon
                    className={`w-5 h-5 transition-colors ${
                      isActive ? 'text-white' : 'text-slate-500 group-hover:text-cam-400'
                    }`}
                  />
                  <span className="font-medium">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="p-4 space-y-4">
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-slate-400 hover:bg-red-500/10 hover:text-red-500 transition-all duration-200"
            >
              <LogOut className="w-5 h-5" />
              <span className="font-medium">Đăng xuất</span>
            </button>
          </div>
        </aside>

        {/* Nội dung chính */}
        <main className="flex-1 lg:ml-64 p-4 sm:p-8 overflow-y-auto bg-slate-50">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
