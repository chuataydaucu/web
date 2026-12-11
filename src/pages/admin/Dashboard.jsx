import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  TrendingUp,
  ShoppingCart,
  BookOpen,
  Users,
  ArrowUpRight,
  ChevronRight,
  AlertTriangle,
} from 'lucide-react';
import { formatCurrency } from '../../utils/formatCurrency';
import { api } from '../../services/api';

const StatCard = ({ title, value, subText, icon: Icon, isHighlight }) => (
  <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex flex-col justify-between hover:shadow-xl hover:shadow-slate-200/50 transition-all duration-300">
    <div className="flex items-center justify-between mb-4">
      <div className={`p-3 rounded-2xl ${isHighlight ? 'bg-cam-50 text-cam-500' : 'bg-navy-50 text-navy-500'}`}>
        <Icon className="w-6 h-6" />
      </div>
      <div className={`flex items-center gap-1 text-xs font-bold ${isHighlight ? 'text-cam-600' : 'text-slate-400'}`}>
        <ArrowUpRight className="w-4 h-4" />
        {subText}
      </div>
    </div>
    <div>
      <h3 className="text-slate-500 text-sm font-medium mb-1">{title}</h3>
      <div className="flex items-baseline gap-2">
        <p className="text-2xl font-black text-navy-900 tracking-tight">{value}</p>
      </div>
    </div>
  </div>
);

const getStatusBadgeStyle = (status) => {
  switch (status) {
    case 'Đã hoàn thành':
      return 'bg-green-100 text-green-700';
    case 'Đang giao':
      return 'bg-blue-100 text-blue-700';
    case 'Đã hủy':
      return 'bg-red-100 text-red-700';
    default:
      return 'bg-amber-100 text-amber-700';
  }
};

const Dashboard = () => {
  const [stats, setStats] = useState({
    revenue: 0,
    completedOrders: 0,
    totalOrders: 0,
    pendingOrders: 0,
    totalBooks: 0,
    lowStockBooks: 0,
    totalUsers: 0,
  });
  const [topBookName, setTopBookName] = useState('Chưa có dữ liệu');
  const [chartData, setChartData] = useState([]);
  const [recentOrders, setRecentOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [orders, products, users] = await Promise.all([
          api.getOrders(),
          api.getProducts(),
          api.getUsers(),
        ]);

        // Lọc đúng trạng thái 'Đã hoàn thành' (không phân biệt hoa/thường)
        const completedOrders = orders.filter(
          (o) => o.status?.toLowerCase() === 'đã hoàn thành'
        );
        const pendingOrders = orders.filter((o) => !o.status || o.status === 'Chờ xử lý');
        const totalRevenue = completedOrders.reduce(
          (sum, o) => sum + Number(o.totalAmount || o.total || 0),
          0
        );

        // Tính sách bán chạy nhất từ các đơn hàng hoàn thành
        const bookSales = {};
        completedOrders.forEach((order) => {
          (order.items || []).forEach((item) => {
            bookSales[item.name] = (bookSales[item.name] || 0) + Number(item.quantity || 1);
          });
        });
        const sortedSales = Object.entries(bookSales).sort((a, b) => b[1] - a[1]);
        if (sortedSales.length > 0) {
          setTopBookName(`${sortedSales[0][0]} (${sortedSales[0][1]} cuốn)`);
        }

        setStats({
          revenue: totalRevenue,
          completedOrders: completedOrders.length,
          totalOrders: orders.length,
          pendingOrders: pendingOrders.length,
          totalBooks: products.length,
          lowStockBooks: products.filter((p) => Number(p.stock || 0) < 10).length,
          totalUsers: users.length,
        });

        // Xây dựng biểu đồ doanh thu 7 ngày gần nhất từ dữ liệu thật
        const days = [];
        for (let i = 6; i >= 0; i--) {
          const d = new Date();
          d.setDate(d.getDate() - i);
          const label = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
          const dayRevenue = completedOrders
            .filter((o) => o.createdAt && new Date(o.createdAt).toDateString() === d.toDateString())
            .reduce((sum, o) => sum + Number(o.totalAmount || o.total || 0), 0);
          days.push({ label, revenue: dayRevenue });
        }
        const maxRev = Math.max(...days.map((d) => d.revenue), 1);
        setChartData(days.map((d) => ({ ...d, height: Math.round((d.revenue / maxRev) * 100) })));

        const sortedOrders = [...orders]
          .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
          .slice(0, 5);
        setRecentOrders(sortedOrders);
      } catch (error) {
        console.error('Lỗi tải dữ liệu Dashboard:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="py-32 flex flex-col items-center justify-center">
        <div className="w-10 h-10 border-4 border-cam-500 border-t-transparent rounded-full animate-spin mb-4"></div>
        <p className="text-slate-400 font-bold text-sm">Đang tổng hợp số liệu...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in-up">
      {/* Tiêu đề chào mừng */}
      <div>
        <h1 className="text-4xl font-black text-navy-900 tracking-tight mb-2">Bảng điều khiển quản trị</h1>
        <p className="text-slate-500 font-medium">Tổng hợp số liệu vận hành thực tế của hệ thống TayfBook.</p>
      </div>

      {/* Thẻ thống kê */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Tổng doanh thu"
          value={formatCurrency(stats.revenue)}
          subText="Đơn hoàn thành"
          icon={TrendingUp}
          isHighlight={true}
        />
        <StatCard
          title="Đơn hàng thành công"
          value={`${stats.completedOrders}/${stats.totalOrders}`}
          subText={`${stats.pendingOrders} chờ xử lý`}
          icon={ShoppingCart}
          isHighlight={true}
        />
        <StatCard
          title="Tổng số sách"
          value={stats.totalBooks.toLocaleString('vi-VN')}
          subText={`${stats.lowStockBooks} sắp hết hàng`}
          icon={BookOpen}
          isHighlight={false}
        />
        <StatCard
          title="Tổng người dùng"
          value={stats.totalUsers.toLocaleString('vi-VN')}
          subText="Tài khoản hệ thống"
          icon={Users}
          isHighlight={false}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Biểu đồ doanh thu 7 ngày */}
        <div className="lg:col-span-2 bg-white rounded-[2.5rem] border border-slate-100 p-8 shadow-sm">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-xl font-black text-navy-900 tracking-tight">Biểu đồ doanh thu</h2>
              <p className="text-sm text-slate-500 font-medium mt-1">
                Doanh thu đơn hàng đã hoàn thành trong 7 ngày gần nhất
              </p>
            </div>
            <span className="bg-slate-50 rounded-xl px-4 py-2 text-sm font-bold text-navy-900">
              7 ngày gần nhất
            </span>
          </div>

          <div className="h-64 flex items-end justify-between gap-4 px-4 relative mt-12">
            {chartData.map((item, i) => (
              <div
                key={i}
                className="flex-1 flex flex-col items-center gap-4 group h-full justify-end"
                title={`${item.label}: ${formatCurrency(item.revenue)}`}
              >
                <div className="w-full bg-slate-50 rounded-2xl relative overflow-hidden flex items-end transition-all duration-500 group-hover:bg-slate-100 h-full">
                  <div
                    className="w-full bg-cam-500 rounded-2xl transition-all duration-1000 ease-out shadow-lg shadow-cam-500/20"
                    style={{ height: `${Math.max(item.height, item.revenue > 0 ? 8 : 0)}%` }}
                  ></div>
                </div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Thống kê nhanh từ dữ liệu thật */}
        <div className="bg-navy-900 rounded-[2.5rem] p-8 text-white relative overflow-hidden flex flex-col">
          <div className="relative z-10">
            <h2 className="text-xl font-black tracking-tight mb-6">Thống kê nhanh</h2>
            <p className="text-slate-400 text-sm font-medium mb-8 leading-relaxed">
              Tóm tắt tình hình kho hàng và đơn đặt sách hiện tại.
            </p>

            <div className="space-y-6">
              <div className="flex gap-4">
                <div className="w-2 h-2 rounded-full bg-cam-500 mt-2 shrink-0 shadow-lg shadow-cam-500/50"></div>
                <div>
                  <h4 className="font-bold text-sm mb-1">Sách bán chạy nhất</h4>
                  <p className="text-xs text-slate-400">{topBookName}</p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="w-2 h-2 rounded-full bg-blue-500 mt-2 shrink-0 shadow-lg shadow-blue-500/50"></div>
                <div>
                  <h4 className="font-bold text-sm mb-1">Đơn hàng chờ xử lý</h4>
                  <p className="text-xs text-slate-400">{stats.pendingOrders} đơn cần xác nhận</p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="w-2 h-2 rounded-full bg-amber-400 mt-2 shrink-0"></div>
                <div>
                  <h4 className="font-bold text-sm mb-1">Cảnh báo tồn kho thấp (&lt; 10)</h4>
                  <p className="text-xs text-slate-400">{stats.lowStockBooks} đầu sách cần nhập thêm</p>
                </div>
              </div>
            </div>

            {stats.lowStockBooks > 0 && (
              <div className="mt-10 pt-6 border-t border-navy-800 flex items-center gap-3 text-cam-400 text-xs font-bold">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>Kiểm tra mục Quản lý sản phẩm để bổ sung kho kịp thời.</span>
              </div>
            )}
          </div>

          <div className="absolute -bottom-20 -right-20 w-64 h-64 bg-cam-500/10 rounded-full blur-3xl"></div>
        </div>
      </div>

      {/* Bảng 5 đơn hàng gần nhất từ dữ liệu thật */}
      <div className="bg-white rounded-[2.5rem] border border-slate-100 overflow-hidden shadow-sm">
        <div className="px-8 py-6 border-b border-slate-50 flex justify-between items-center bg-white">
          <h2 className="text-xl font-black text-navy-900 tracking-tight">5 đơn hàng gần nhất</h2>
          <Link
            to="/admin/orders"
            className="flex items-center gap-2 text-sm font-bold text-cam-600 hover:text-cam-700 transition-colors"
          >
            Xem tất cả <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">
                <th className="px-8 py-5">Mã đơn hàng</th>
                <th className="px-8 py-5">Khách hàng</th>
                <th className="px-8 py-5">Ngày đặt</th>
                <th className="px-8 py-5">Tổng tiền</th>
                <th className="px-8 py-5">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {recentOrders.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-8 py-12 text-center text-slate-400 font-medium">
                    Chưa có đơn hàng nào trong hệ thống.
                  </td>
                </tr>
              ) : (
                recentOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50/50 transition-colors group">
                    <td className="px-8 py-5 font-bold text-navy-900 text-sm">
                      #ORD-{String(order.id).slice(-6).toUpperCase()}
                    </td>
                    <td className="px-8 py-5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-[10px] font-bold text-slate-600 border border-white shadow-sm uppercase">
                          {(order.customerName || 'KH').slice(0, 2)}
                        </div>
                        <span className="text-sm font-bold text-slate-700">
                          {order.customerName || 'Khách hàng'}
                        </span>
                      </div>
                    </td>
                    <td className="px-8 py-5 text-sm font-medium text-slate-500">
                      {order.createdAt ? new Date(order.createdAt).toLocaleDateString('vi-VN') : '—'}
                    </td>
                    <td className="px-8 py-5 text-sm font-black text-navy-900">
                      {formatCurrency(order.total || 0)}
                    </td>
                    <td className="px-8 py-5">
                      <span
                        className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider ${getStatusBadgeStyle(
                          order.status
                        )}`}
                      >
                        {order.status || 'Chờ xử lý'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
