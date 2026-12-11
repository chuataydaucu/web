import { useEffect, useRef } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import ClientLayout from './components/layout/ClientLayout';
import Home from './pages/client/Home';
import Cart from './pages/client/Cart';
import Checkout from './pages/client/Checkout';
import Profile from './pages/client/Profile';
import Search from './pages/client/Search';
import Login from './pages/client/Login';
import Register from './pages/client/Register';
import AdminLayout from './components/layout/AdminLayout';
import Dashboard from './pages/admin/Dashboard';
import ProductManage from './pages/admin/ProductManage';
import CategoryManage from './pages/admin/CategoryManage';
import OrderManage from './pages/admin/OrderManage';
import UserManage from './pages/admin/UserManage';
import InterfaceManage from './pages/admin/InterfaceManage';
import SystemSettings from './pages/admin/SystemSettings';
import PolicyPage from './pages/client/PolicyPage';
import ProductDetail from './pages/client/ProductDetail';
import BookHot from './pages/client/BookHot';
import BookBlog from './pages/client/BookBlog';
import About from './pages/client/About';
import AllCategories from './pages/client/AllCategories';
import Wishlist from './pages/client/Wishlist';
import NotFound from './pages/client/NotFound';
import ScrollToTop from './components/utils/ScrollToTop';
import { useAuth } from './context/AuthContext';
import { useToast } from './context/ToastContext';

// Bảo vệ tuyến đường chỉ dành riêng cho Admin (chặn tuyệt đối Staff truy cập trực tiếp bằng URL)
const AdminOnlyRoute = ({ children }) => {
  const { user } = useAuth();
  const { addToast } = useToast();
  const isDenied = user && user.role !== 'admin';
  const notifiedRef = useRef(false);

  useEffect(() => {
    if (isDenied && !notifiedRef.current) {
      notifiedRef.current = true;
      addToast('Bạn không có quyền truy cập chức năng này (chỉ dành cho Quản trị viên)', 'error', 3500);
    }
  }, [isDenied, addToast]);

  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'admin') return <Navigate to="/admin" replace />;
  return children;
};

function App() {
  return (
    <Router>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<ClientLayout />}>
          <Route index element={<Home />} />
          <Route path="product/:id" element={<ProductDetail />} />
          <Route path="cart" element={<Cart />} />
          <Route path="checkout" element={<Checkout />} />
          <Route path="profile" element={<Profile />} />
          <Route path="search" element={<Search />} />
          <Route path="login" element={<Login />} />
          <Route path="register" element={<Register />} />
          <Route path="book-hot" element={<BookHot />} />
          <Route path="blog" element={<BookBlog />} />
          <Route path="about" element={<About />} />
          <Route path="all-categories" element={<AllCategories />} />
          <Route path="wishlist" element={<Wishlist />} />
          <Route path="policy/:type" element={<PolicyPage />} />
          <Route path="*" element={<NotFound />} />
        </Route>

        {/* Đường dẫn quản trị (Admin & Staff) */}
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="products" element={<ProductManage />} />
          <Route path="categories" element={<CategoryManage />} />
          <Route path="orders" element={<OrderManage />} />
          <Route
            path="users"
            element={
              <AdminOnlyRoute>
                <UserManage />
              </AdminOnlyRoute>
            }
          />
          <Route
            path="interface"
            element={
              <AdminOnlyRoute>
                <InterfaceManage />
              </AdminOnlyRoute>
            }
          />
          <Route
            path="settings"
            element={
              <AdminOnlyRoute>
                <SystemSettings />
              </AdminOnlyRoute>
            }
          />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
