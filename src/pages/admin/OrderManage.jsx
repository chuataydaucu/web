import { useState, useEffect, useMemo } from 'react';
import {
  Search,
  ShoppingCart,
  DollarSign,
  Truck,
  XCircle,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Eye,
  MapPin,
  Phone,
  Mail,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { formatCurrency } from '../../utils/formatCurrency';
import { api } from '../../services/api';
import {
  ORDER_STATUSES,
  canTransitionOrderStatus as canTransitionStatus,
} from '../../services/business/orderRules';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import Modal from '../../components/ui/Modal';

const CANCEL_PRESET_REASONS = [
  'Khách hàng yêu cầu hủy đơn',
  'Không liên hệ được với khách hàng',
  'Sản phẩm tạm hết hàng trong kho',
  'Chưa nhận được thanh toán chuyển khoản',
  'Sai thông tin địa chỉ nhận hàng',
  'Lý do khác',
];

const getStatusStyle = (status) => {
  switch (status) {
    case 'Đã hoàn thành':
      return 'bg-green-100 text-green-700';
    case 'Đã xác nhận':
      return 'bg-emerald-100 text-emerald-700';
    case 'Đang giao':
      return 'bg-blue-100 text-blue-700';
    case 'Đã hủy':
      return 'bg-red-100 text-red-700';
    case 'Chờ xác nhận thanh toán':
      return 'bg-orange-100 text-orange-700';
    default:
      return 'bg-amber-100 text-amber-700';
  }
};

const OrderManage = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);

  // Modal xác nhận đổi trạng thái thông thường
  const [pendingStatusChange, setPendingStatusChange] = useState(null); // { order, nextStatus }

  // Modal hủy đơn hàng kèm lý do mẫu / tùy chỉnh
  const [cancelTargetOrder, setCancelTargetOrder] = useState(null);
  const [selectedPresetReason, setSelectedPresetReason] = useState('');
  const [customCancelReason, setCustomCancelReason] = useState('');
  const [cancelError, setCancelError] = useState('');

  const { addToast } = useToast();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const itemsPerPage = 8;

  useEffect(() => {
    let active = true;
    const loadOrders = () => {
      api
        .getOrders()
        .then((data) => {
          if (active) {
            setOrders(data.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
          }
        })
        .catch((err) => {
          console.error('Lỗi tải đơn hàng:', err);
          if (active) addToast('Không thể tải danh sách đơn hàng', 'error');
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    };

    loadOrders();
    const intervalId = setInterval(loadOrders, 5000);
    return () => {
      active = false;
      clearInterval(intervalId);
    };
  }, [addToast]);

  // Mở hộp thoại xác nhận hoặc hộp thoại nhập lý do hủy trước khi đổi trạng thái
  const requestStatusChange = (order, newStatus) => {
    const currentStatus = order.status || 'Chờ xử lý';
    if (currentStatus === newStatus) return;

    if (!canTransitionStatus(currentStatus, newStatus, isAdmin)) {
      addToast(
        'Nhân viên bán hàng chỉ được chuyển đơn hàng sang trạng thái kế tiếp hoặc hủy trước khi hoàn thành.',
        'error',
        3500
      );
      return;
    }

    if (newStatus === 'Đã hủy') {
      setCancelTargetOrder(order);
      setSelectedPresetReason('');
      setCustomCancelReason('');
      setCancelError('');
      return;
    }

    setPendingStatusChange({ order, nextStatus: newStatus });
  };

  // Thực thi cập nhật trạng thái đơn hàng + gửi thông báo tới khách hàng
  const executeStatusChange = async (order, newStatus, cancelReason = '') => {
    setUpdatingId(order.id);
    const isConfirmed = ['Đã xác nhận', 'Đang giao', 'Đã hoàn thành'].includes(newStatus);
    const patchPayload = {
      status: newStatus,
      ...(isConfirmed ? { paymentConfirmed: true } : {}),
      ...(newStatus === 'Đã hủy'
        ? { cancelReason, cancelledBy: user?.username || 'Hệ thống' }
        : {}),
    };

    try {
      await api.patchOrder(order.id, patchPayload);

      // Hoàn tồn kho nếu chuyển sang 'Đã hủy'
      if (order.status !== 'Đã hủy' && newStatus === 'Đã hủy' && order.items?.length) {
        const latestProducts = await api.getProducts();
        await Promise.all(
          order.items.map(async (item) => {
            const prod = latestProducts.find((p) => String(p.id) === String(item.id));
            if (prod) {
              await api.patchProduct(prod.id, {
                stock: Number(prod.stock || 0) + Number(item.quantity || 0),
              });
            }
          })
        );
      }

      // Gửi thông báo về tài khoản người mua hàng
      if (order.userId) {
        const orderCode = `#ORD-${String(order.id).slice(-6).toUpperCase()}`;
        const isCancelled = newStatus === 'Đã hủy';
        await api
          .createNotification({
            userId: order.userId,
            orderId: order.id,
            title: isCancelled
              ? `Đơn hàng ${orderCode} đã bị hủy`
              : `Cập nhật đơn hàng ${orderCode}`,
            message: isCancelled
              ? `Đơn hàng ${orderCode} của bạn đã bị hủy bởi cửa hàng. Lý do: ${cancelReason}`
              : `Đơn hàng ${orderCode} của bạn đã chuyển sang trạng thái: ${newStatus}.`,
            type: isCancelled ? 'order_cancelled' : 'order_updated',
            isRead: false,
            createdAt: new Date().toISOString(),
          })
          .catch(() => {});
      }

      setOrders((prev) =>
        prev.map((o) => (o.id === order.id ? { ...o, ...patchPayload } : o))
      );
      if (selectedOrder?.id === order.id) {
        setSelectedOrder((prev) => (prev ? { ...prev, ...patchPayload } : null));
      }
      addToast(
        `Đã chuyển đơn #${String(order.id).slice(-6).toUpperCase()} sang "${newStatus}"`,
        'success'
      );
    } catch (err) {
      console.error('Lỗi cập nhật trạng thái đơn hàng:', err);
      addToast('Lỗi khi cập nhật trạng thái đơn hàng', 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleConfirmNormalChange = async () => {
    if (!pendingStatusChange) return;
    const { order, nextStatus } = pendingStatusChange;
    setPendingStatusChange(null);
    await executeStatusChange(order, nextStatus);
  };

  const handleConfirmCancelOrder = async (e) => {
    e.preventDefault();
    if (!cancelTargetOrder) return;

    const finalReason =
      selectedPresetReason === 'Lý do khác'
        ? customCancelReason.trim()
        : (customCancelReason.trim() || selectedPresetReason).trim();

    if (!finalReason) {
      setCancelError('Vui lòng chọn một lý do mẫu hoặc nhập lý do hủy đơn hàng.');
      return;
    }

    const target = cancelTargetOrder;
    setCancelTargetOrder(null);
    await executeStatusChange(target, 'Đã hủy', finalReason);
  };

  // Thống kê thực tế từ danh sách đơn hàng
  const summary = useMemo(() => {
    const completedRevenue = orders
      .filter((o) => o.status === 'Đã hoàn thành')
      .reduce((sum, o) => sum + Number(o.total || 0), 0);
    const shippingCount = orders.filter((o) => o.status === 'Đang giao').length;
    const cancelledCount = orders.filter((o) => o.status === 'Đã hủy').length;
    return { completedRevenue, shippingCount, cancelledCount };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return orders.filter((o) => {
      const matchSearch =
        !q ||
        String(o.id).toLowerCase().includes(q) ||
        o.customerName?.toLowerCase().includes(q) ||
        o.phone?.toLowerCase().includes(q);
      const currentStatus = o.status || 'Chờ xử lý';
      const matchStatus = statusFilter === 'all' || currentStatus === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [orders, searchTerm, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / itemsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * itemsPerPage;
  const paginatedOrders = filteredOrders.slice(startIndex, startIndex + itemsPerPage);

  return (
    <div className="space-y-8 animate-fade-in-up">
      {/* Tiêu đề */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-4xl font-black text-navy-900 tracking-tight mb-2">Quản lý đơn hàng</h1>
          <p className="text-slate-500 font-medium">
            Theo dõi, xem chi tiết và cập nhật trạng thái giao dịch từ khách hàng TayfBook.
          </p>
        </div>
      </div>

      {/* Thẻ tổng quan từ dữ liệu thật */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 bg-navy-50 text-navy-900 rounded-2xl flex items-center justify-center">
            <ShoppingCart className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">
              Tổng đơn hàng
            </p>
            <p className="text-xl font-black text-navy-900 leading-none">{orders.length}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 bg-cam-50 text-cam-500 rounded-2xl flex items-center justify-center">
            <DollarSign className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">
              Doanh thu hoàn thành
            </p>
            <p className="text-xl font-black text-navy-900 leading-none">
              {formatCurrency(summary.completedRevenue)}
            </p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 bg-blue-50 text-blue-500 rounded-2xl flex items-center justify-center">
            <Truck className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">
              Đang vận chuyển
            </p>
            <p className="text-xl font-black text-navy-900 leading-none">{summary.shippingCount}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 bg-red-50 text-red-500 rounded-2xl flex items-center justify-center">
            <XCircle className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">
              Đã hủy
            </p>
            <p className="text-xl font-black text-navy-900 leading-none">{summary.cancelledCount}</p>
          </div>
        </div>
      </div>

      {/* Thanh tìm kiếm & lọc trạng thái */}
      <div className="bg-white p-4 rounded-[2rem] border border-slate-100 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-1 min-w-[260px] items-center gap-4 bg-slate-50 rounded-2xl px-4 py-2.5">
          <Search className="w-5 h-5 text-slate-400" />
          <input
            type="text"
            placeholder="Tìm theo mã đơn hàng, tên khách hàng, SĐT..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            className="bg-transparent border-none focus:ring-0 outline-none text-sm font-bold text-navy-900 w-full placeholder:text-slate-400"
          />
        </div>
        <div className="flex items-center gap-3">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-navy-900 focus:border-cam-500 outline-none"
          >
            <option value="all">Tất cả trạng thái</option>
            {ORDER_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Bảng đơn hàng */}
      <div className="bg-white rounded-[2.5rem] border border-slate-100 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">
                <th className="px-8 py-5">Mã đơn hàng</th>
                <th className="px-8 py-5">Khách hàng</th>
                <th className="px-8 py-5">Ngày đặt</th>
                <th className="px-8 py-5">Tổng tiền</th>
                <th className="px-8 py-5">Trạng thái</th>
                <th className="px-8 py-5 text-center">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading ? (
                <tr>
                  <td colSpan="6" className="px-8 py-20 text-center text-slate-400 font-medium">
                    Đang tải dữ liệu...
                  </td>
                </tr>
              ) : paginatedOrders.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-8 py-20 text-center text-slate-400 font-medium">
                    Không tìm thấy đơn hàng phù hợp.
                  </td>
                </tr>
              ) : (
                paginatedOrders.map((order) => {
                  const currentStatus = order.status || 'Chờ xử lý';
                  const isLockedForStaff =
                    !isAdmin && (currentStatus === 'Đã hoàn thành' || currentStatus === 'Đã hủy');
                  return (
                    <tr key={order.id} className="hover:bg-slate-50/50 transition-colors group">
                      <td className="px-8 py-5 font-black text-navy-900 text-sm">
                        #ORD-{String(order.id).slice(-6).toUpperCase()}
                      </td>
                      <td className="px-8 py-5">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-xs font-black text-slate-500 border border-white shadow-sm uppercase">
                            {(order.customerName || 'KH').slice(0, 2)}
                          </div>
                          <div className="flex flex-col">
                            <span className="text-sm font-black text-navy-900">{order.customerName}</span>
                            <span className="text-xs text-slate-400 font-medium">{order.phone}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-5">
                        <div className="flex items-center gap-2 text-slate-500 font-bold text-sm">
                          <Calendar className="w-4 h-4 opacity-40" />
                          {order.createdAt ? new Date(order.createdAt).toLocaleDateString('vi-VN') : '—'}
                        </div>
                      </td>
                      <td className="px-8 py-5 text-sm font-black text-navy-900">
                        {formatCurrency(order.total || 0)}
                      </td>
                      <td className="px-8 py-5">
                        <select
                          value={currentStatus}
                          disabled={updatingId === order.id || isLockedForStaff}
                          title={
                            isLockedForStaff
                              ? 'Nhân viên không thể thay đổi đơn đã hoàn thành hoặc đã hủy'
                              : 'Chọn trạng thái tiếp theo'
                          }
                          onChange={(e) => requestStatusChange(order, e.target.value)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider border-none outline-none cursor-pointer disabled:cursor-not-allowed disabled:opacity-80 ${getStatusStyle(
                            currentStatus
                          )}`}
                        >
                          {ORDER_STATUSES.map((st) => {
                            const allowed = canTransitionStatus(currentStatus, st, isAdmin);
                            return (
                              <option
                                key={st}
                                value={st}
                                disabled={!allowed}
                                className="bg-white text-navy-900 disabled:text-slate-300"
                              >
                                {st}
                              </option>
                            );
                          })}
                        </select>
                      </td>
                      <td className="px-8 py-5">
                        <div className="flex items-center justify-center gap-2">
                          {(currentStatus === 'Chờ xử lý' ||
                            currentStatus === 'Chờ xác nhận thanh toán') && (
                            <button
                              type="button"
                              disabled={updatingId === order.id}
                              onClick={() => requestStatusChange(order, 'Đã xác nhận')}
                              title="Xác nhận đơn hàng"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded-xl text-xs font-black transition-all shadow-sm disabled:opacity-50"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" /> Xác nhận
                            </button>
                          )}
                          <button
                            onClick={() => setSelectedOrder(order)}
                            title="Xem chi tiết đơn hàng"
                            className="p-2 text-slate-400 hover:text-cam-600 hover:bg-cam-50 rounded-xl transition-all"
                          >
                            <Eye className="w-5 h-5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Phân trang thật */}
        <div className="px-8 py-6 border-t border-slate-50 flex flex-col sm:flex-row justify-between items-center gap-4 bg-slate-50/30">
          <p className="text-xs font-bold text-slate-400">
            {filteredOrders.length === 0
              ? 'Không có đơn hàng nào'
              : `Đang hiển thị ${startIndex + 1} - ${Math.min(
                  startIndex + itemsPerPage,
                  filteredOrders.length
                )} trên tổng số ${filteredOrders.length} đơn hàng`}
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={safePage === 1}
              className="p-2 text-slate-400 hover:text-navy-900 hover:bg-white rounded-xl transition-all disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                onClick={() => setCurrentPage(page)}
                className={`w-8 h-8 flex items-center justify-center rounded-xl text-xs transition-all ${
                  safePage === page
                    ? 'bg-navy-900 text-white font-black shadow-lg shadow-navy-900/20'
                    : 'text-slate-400 hover:text-navy-900 hover:bg-white font-bold'
                }`}
              >
                {page}
              </button>
            ))}
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={safePage === totalPages}
              className="p-2 text-slate-400 hover:text-navy-900 hover:bg-white rounded-xl transition-all disabled:opacity-40"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Modal chi tiết đơn hàng */}
      <Modal
        isOpen={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={`Chi tiết đơn hàng #ORD-${String(selectedOrder?.id || '').slice(-6).toUpperCase()}`}
        maxWidth="max-w-2xl"
      >
        {selectedOrder && (
          <div className="space-y-6">
            {selectedOrder.status === 'Đã hủy' && selectedOrder.cancelReason && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-sm text-red-700 font-medium">
                <span className="font-black">Lý do hủy đơn: </span>
                {selectedOrder.cancelReason}
                {selectedOrder.cancelledBy && (
                  <span className="block text-xs text-red-500 mt-1">
                    Người thực hiện: {selectedOrder.cancelledBy}
                  </span>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-5 rounded-2xl border border-slate-100 text-sm">
              <div className="space-y-2">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Người nhận</p>
                <p className="font-black text-navy-900">{selectedOrder.customerName}</p>
                <p className="flex items-center gap-2 text-slate-600">
                  <Phone className="w-4 h-4 text-cam-500" /> {selectedOrder.phone}
                </p>
                {selectedOrder.email && (
                  <p className="flex items-center gap-2 text-slate-600">
                    <Mail className="w-4 h-4 text-cam-500" /> {selectedOrder.email}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Giao hàng</p>
                <p className="flex items-start gap-2 text-slate-600">
                  <MapPin className="w-4 h-4 text-cam-500 shrink-0 mt-0.5" /> {selectedOrder.address}
                </p>
                <p className="text-xs font-bold text-slate-500">
                  Thanh toán:{' '}
                  <span className="text-navy-900">
                    {selectedOrder.paymentMethod === 'bank' ? 'Chuyển khoản ngân hàng' : 'COD (Khi nhận hàng)'}
                  </span>
                </p>
                {selectedOrder.note && (
                  <p className="text-xs italic text-slate-500">Ghi chú: {selectedOrder.note}</p>
                )}
              </div>
            </div>

            <div className="space-y-3">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                Danh sách sản phẩm ({selectedOrder.items?.length || 0})
              </p>
              <div className="divide-y divide-slate-100 border border-slate-100 rounded-2xl overflow-hidden">
                {(selectedOrder.items || []).map((item, idx) => (
                  <div key={idx} className="flex items-center gap-4 p-4 bg-white">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-12 h-16 object-cover rounded-lg border border-slate-100 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-navy-900 text-sm truncate">{item.name}</p>
                      <p className="text-xs text-slate-400 font-medium">
                        {item.quantity} x {formatCurrency(item.price)}
                      </p>
                    </div>
                    <span className="font-black text-navy-900 text-sm">
                      {formatCurrency(item.price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-100">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-xs font-bold text-slate-500">Trạng thái:</span>
                <select
                  value={selectedOrder.status || 'Chờ xử lý'}
                  disabled={
                    !isAdmin &&
                    (selectedOrder.status === 'Đã hoàn thành' || selectedOrder.status === 'Đã hủy')
                  }
                  onChange={(e) => requestStatusChange(selectedOrder, e.target.value)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black uppercase ${getStatusStyle(
                    selectedOrder.status
                  )}`}
                >
                  {ORDER_STATUSES.map((st) => {
                    const allowed = canTransitionStatus(selectedOrder.status, st, isAdmin);
                    return (
                      <option
                        key={st}
                        value={st}
                        disabled={!allowed}
                        className="bg-white text-navy-900 disabled:text-slate-300"
                      >
                        {st}
                      </option>
                    );
                  })}
                </select>
                {(!selectedOrder.status ||
                  selectedOrder.status === 'Chờ xử lý' ||
                  selectedOrder.status === 'Chờ xác nhận thanh toán') && (
                  <button
                    type="button"
                    onClick={() => requestStatusChange(selectedOrder, 'Đã xác nhận')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-xl text-xs font-black transition-all shadow-sm"
                  >
                    <CheckCircle2 className="w-4 h-4" /> Xác nhận đơn hàng
                  </button>
                )}
              </div>
              <div className="text-right">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Tổng cộng</p>
                <p className="text-2xl font-black text-cam-600">{formatCurrency(selectedOrder.total || 0)}</p>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Modal xác nhận đổi trạng thái đơn hàng */}
      <Modal
        isOpen={Boolean(pendingStatusChange)}
        onClose={() => setPendingStatusChange(null)}
        title="Xác nhận đổi trạng thái"
        zIndexClass="z-[110]"
      >
        {pendingStatusChange && (
          <div className="text-center p-2 space-y-6">
            <div className="w-16 h-16 bg-cam-50 text-cam-500 rounded-full flex items-center justify-center mx-auto">
              <AlertTriangle className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <p className="text-slate-600 font-medium text-sm leading-relaxed">
                Bạn có chắc chắn muốn chuyển đơn hàng{' '}
                <strong className="text-navy-900">
                  #ORD-{String(pendingStatusChange.order.id).slice(-6).toUpperCase()}
                </strong>{' '}
                từ trạng thái{' '}
                <span className="font-black text-slate-700">
                  &ldquo;{pendingStatusChange.order.status || 'Chờ xử lý'}&rdquo;
                </span>{' '}
                sang{' '}
                <span className="font-black text-cam-600">
                  &ldquo;{pendingStatusChange.nextStatus}&rdquo;
                </span>{' '}
                không?
              </p>
              {!isAdmin && (
                <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-2.5 font-bold">
                  Lưu ý: Sau khi chuyển sang trạng thái mới, nhân viên bán hàng không thể quay lại trạng thái
                  trước đó.
                </p>
              )}
            </div>
            <div className="flex justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setPendingStatusChange(null)}
                className="px-6 py-3 text-sm font-bold text-slate-500 hover:text-navy-900"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={handleConfirmNormalChange}
                className="px-7 py-3 bg-navy-900 hover:bg-navy-800 text-white rounded-2xl text-sm font-black shadow-lg"
              >
                Đồng ý cập nhật
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Modal hủy đơn hàng kèm lý do mẫu & lý do chi tiết */}
      <Modal
        isOpen={Boolean(cancelTargetOrder)}
        onClose={() => setCancelTargetOrder(null)}
        title="Hủy đơn hàng & Ghi nhận lý do"
        maxWidth="max-w-lg"
        zIndexClass="z-[110]"
      >
        {cancelTargetOrder && (
          <form onSubmit={handleConfirmCancelOrder} className="space-y-5">
            <p className="text-sm text-slate-600 font-medium leading-relaxed">
              Vui lòng chọn hoặc nhập lý do hủy đơn hàng{' '}
              <strong className="text-navy-900">
                #ORD-{String(cancelTargetOrder.id).slice(-6).toUpperCase()}
              </strong>
              . Lý do này sẽ được gửi thông báo trực tiếp tới tài khoản của khách hàng.
            </p>

            {/* Các lý do mẫu chọn nhanh */}
            <div className="space-y-2">
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">
                Chọn lý do mẫu
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {CANCEL_PRESET_REASONS.map((reason) => {
                  const isSelected = selectedPresetReason === reason;
                  return (
                    <button
                      key={reason}
                      type="button"
                      onClick={() => {
                        setSelectedPresetReason(reason);
                        setCancelError('');
                        if (reason !== 'Lý do khác') {
                          setCustomCancelReason(reason);
                        } else {
                          setCustomCancelReason('');
                        }
                      }}
                      className={`text-left px-3.5 py-2.5 rounded-xl text-xs font-bold border transition-all ${
                        isSelected
                          ? 'bg-red-50 border-red-400 text-red-700 shadow-sm'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      {reason}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Ô nhập chi tiết lý do hủy */}
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">
                Nội dung lý do gửi tới khách hàng *
              </label>
              <textarea
                rows="3"
                required
                value={customCancelReason}
                onChange={(e) => {
                  setCustomCancelReason(e.target.value);
                  setCancelError('');
                }}
                placeholder="Nhập chi tiết lý do hủy đơn hàng..."
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold text-navy-900 focus:border-red-500 focus:ring-2 focus:ring-red-200 outline-none resize-none"
              />
            </div>

            {cancelError && (
              <div className="p-3 bg-red-50 text-red-600 text-xs font-bold rounded-xl border border-red-100">
                {cancelError}
              </div>
            )}

            <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setCancelTargetOrder(null)}
                className="px-5 py-3 text-sm font-bold text-slate-500 hover:text-navy-900"
              >
                Quay lại
              </button>
              <button
                type="submit"
                className="px-7 py-3 bg-red-600 hover:bg-red-700 text-white rounded-2xl text-sm font-black shadow-lg shadow-red-600/20 transition-all"
              >
                Xác nhận hủy đơn
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};

export default OrderManage;
