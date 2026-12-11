import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatCurrency } from '../../utils/formatCurrency';
import { api } from '../../services/api';
import { Package, Calendar, MapPin, Phone, XCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import Modal from '../../components/ui/Modal';

const CUSTOMER_CANCEL_REASONS = [
  'Đổi ý, không muốn mua nữa',
  'Muốn thay đổi địa chỉ / số điện thoại',
  'Muốn thay đổi sản phẩm hoặc số lượng',
  'Đặt nhầm đơn hàng',
  'Thời gian giao hàng dự kiến quá lâu',
  'Lý do khác',
];

const OrderHistory = ({ hideTitle = false, highlightOrderId = null }) => {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [orderToCancel, setOrderToCancel] = useState(null);
  const [selectedPresetReason, setSelectedPresetReason] = useState('');
  const [cancelReasonInput, setCancelReasonInput] = useState('');
  const [cancelError, setCancelError] = useState('');
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (!user?.id) return;

    let active = true;
    const fetchOrders = async () => {
      try {
        const data = await api.getOrders(`userId=${user.id}`);
        if (active) {
          setOrders(data.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
        }
      } catch (err) {
        console.error('Lỗi tải đơn hàng:', err);
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchOrders();
    // Tự động đồng bộ trạng thái đơn hàng mỗi 5 giây khi Admin/Staff cập nhật
    const intervalId = setInterval(fetchOrders, 5000);
    return () => {
      active = false;
      clearInterval(intervalId);
    };
  }, [user?.id]);

  // Cuộn tới đúng đơn hàng tương ứng khi khách bấm từ thông báo quả chuông
  useEffect(() => {
    if (!loading && highlightOrderId) {
      const targetEl = document.getElementById(`order-card-${highlightOrderId}`);
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }, [loading, highlightOrderId]);

  const openCancelModal = (order) => {
    setOrderToCancel(order);
    setSelectedPresetReason('');
    setCancelReasonInput('');
    setCancelError('');
  };

  const handleConfirmCancel = async (e) => {
    e.preventDefault();
    if (!orderToCancel) return;

    const finalReason =
      selectedPresetReason === 'Lý do khác'
        ? cancelReasonInput.trim()
        : (cancelReasonInput.trim() || selectedPresetReason).trim();

    if (!finalReason) {
      setCancelError('Vui lòng chọn hoặc nhập lý do hủy đơn hàng.');
      return;
    }

    setCancelling(true);
    const patchPayload = {
      status: 'Đã hủy',
      cancelReason: finalReason,
      cancelledBy: user?.username || 'Khách hàng',
    };

    try {
      await api.patchOrder(orderToCancel.id, patchPayload);

      // Hoàn lại số lượng tồn kho cho các sản phẩm trong đơn vừa hủy
      if (orderToCancel.items?.length) {
        const latestProducts = await api.getProducts();
        await Promise.all(
          orderToCancel.items.map(async (item) => {
            const prod = latestProducts.find((p) => String(p.id) === String(item.id));
            if (prod) {
              await api.patchProduct(prod.id, {
                stock: Number(prod.stock || 0) + Number(item.quantity || 0),
              });
            }
          })
        );
      }

      // Tạo thông báo xác nhận hủy đơn kèm lý do
      if (user?.id) {
        const orderCode = `#ORD-${String(orderToCancel.id).slice(-6).toUpperCase()}`;
        await api
          .createNotification({
            userId: user.id,
            orderId: orderToCancel.id,
            title: `Bạn đã hủy đơn hàng ${orderCode}`,
            message: `Đơn hàng ${orderCode} đã được hủy theo yêu cầu của bạn. Lý do: ${finalReason}`,
            type: 'order_cancelled',
            isRead: false,
            createdAt: new Date().toISOString(),
          })
          .catch(() => {});
      }

      setOrders((prev) =>
        prev.map((o) => (o.id === orderToCancel.id ? { ...o, ...patchPayload } : o))
      );
      addToast('Đã hủy đơn hàng thành công', 'info');
      setOrderToCancel(null);
    } catch {
      addToast('Không thể hủy đơn hàng lúc này', 'error');
    } finally {
      setCancelling(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Đã hoàn thành':
        return (
          <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-xs font-medium border border-green-200">
            Đã hoàn thành
          </span>
        );
      case 'Đã xác nhận':
        return (
          <span className="px-3 py-1 bg-emerald-100 text-emerald-800 rounded-full text-xs font-medium border border-emerald-200">
            Đã xác nhận
          </span>
        );
      case 'Đang giao':
        return (
          <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-medium border border-blue-200">
            Đang giao
          </span>
        );
      case 'Đã hủy':
        return (
          <span className="px-3 py-1 bg-red-100 text-red-800 rounded-full text-xs font-medium border border-red-200">
            Đã hủy
          </span>
        );
      case 'Chờ xác nhận thanh toán':
        return (
          <span className="px-3 py-1 bg-amber-100 text-amber-800 rounded-full text-xs font-medium border border-amber-200">
            Chờ xác nhận thanh toán
          </span>
        );
      default:
        return (
          <span className="px-3 py-1 bg-orange-100 text-orange-800 rounded-full text-xs font-medium border border-orange-200">
            Chờ xử lý
          </span>
        );
    }
  };

  if (!user) {
    return (
      <div className="py-16 text-center">
        <h2 className="text-2xl font-serif text-navy-900 mb-4">Vui lòng đăng nhập</h2>
        <Link to="/login" className="text-cam-500 hover:underline">
          Đăng nhập ngay
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full">
      {!hideTitle && (
        <h2 className="text-2xl font-serif font-bold text-navy-900 mb-6 flex items-center gap-3">
          <Package className="w-6 h-6 text-cam-500" />
          Lịch sử đơn hàng
        </h2>
      )}

      {loading ? (
        <div className="text-center py-12 text-slate-500">Đang tải lịch sử...</div>
      ) : orders.length === 0 ? (
        <div className="bg-white p-12 rounded-xl border border-slate-200 text-center shadow-sm">
          <div className="flex justify-center text-slate-300 mb-4">
            <Package className="w-16 h-16" />
          </div>
          <h3 className="text-xl font-bold text-navy-900 mb-2">Bạn chưa có đơn hàng nào</h3>
          <p className="text-slate-500 mb-6">Hãy khám phá thêm các cuốn sách tuyệt vời của chúng tôi.</p>
          <Link
            to="/"
            className="inline-block bg-cam-500 text-white px-6 py-2 rounded font-medium hover:bg-cam-600 transition-colors"
          >
            Khám phá sách
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {orders.map((order) => {
            const isHighlighted = highlightOrderId && String(order.id) === String(highlightOrderId);
            return (
            <div
              key={order.id}
              id={`order-card-${order.id}`}
              className={`bg-white rounded-xl border shadow-sm overflow-hidden transition-all ${
                isHighlighted ? 'border-cam-500 ring-2 ring-cam-400/50' : 'border-slate-200'
              }`}
            >
              <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex flex-wrap gap-4 justify-between items-center">
                <div className="flex flex-wrap items-center gap-6">
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Mã đơn hàng</p>
                    <p className="font-bold text-navy-900">#{String(order.id).slice(-6).toUpperCase()}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Ngày đặt</p>
                    <p className="font-medium text-slate-700 flex items-center gap-1">
                      <Calendar className="w-3 h-3" />{' '}
                      {order.createdAt ? new Date(order.createdAt).toLocaleDateString('vi-VN') : '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Tổng tiền</p>
                    <p className="font-bold text-cam-500">{formatCurrency(order.total || 0)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {getStatusBadge(order.status)}
                  {(!order.status ||
                    order.status === 'Chờ xử lý' ||
                    order.status === 'Chờ xác nhận thanh toán') && (
                    <button
                      type="button"
                      onClick={() => openCancelModal(order)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-red-500 hover:text-red-700 px-3 py-1 bg-red-50 rounded-full transition-colors"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Hủy đơn
                    </button>
                  )}
                </div>
              </div>

                {/* Hiển thị lý do hủy nếu đơn bị cửa hàng hủy */}
                {order.status === 'Đã hủy' && order.cancelReason && (
                  <div className="mx-6 mt-5 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 font-medium">
                    <span className="font-black">Lý do hủy đơn: </span>
                    {order.cancelReason}
                  </div>
                )}

                <div className="p-6 flex flex-col md:flex-row gap-8">
                <div className="flex-1 space-y-4">
                  <h4 className="font-semibold text-navy-900 mb-3 border-b border-slate-100 pb-2">
                    Sản phẩm
                  </h4>
                  {(order.items || []).map((item, idx) => (
                    <div key={idx} className="flex gap-4">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-16 h-20 object-cover rounded border border-slate-200 shadow-sm"
                      />
                      <div>
                        <Link
                          to={`/product/${item.id}`}
                          className="font-medium text-navy-900 hover:text-cam-500 transition-colors line-clamp-1"
                        >
                          {item.name}
                        </Link>
                        <p className="text-sm text-slate-500 mt-1">Số lượng: {item.quantity}</p>
                        <p className="text-sm font-semibold text-cam-500 mt-1">
                          {formatCurrency(item.price)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="md:w-1/3 bg-slate-50 p-4 rounded-lg border border-slate-100 h-fit">
                  <h4 className="font-semibold text-navy-900 mb-3 border-b border-slate-200 pb-2">
                    Thông tin nhận hàng
                  </h4>
                  <div className="space-y-3 text-sm text-slate-600">
                    <p>
                      <span className="font-medium text-slate-800">{order.customerName}</span>
                    </p>
                    <p className="flex items-start gap-2">
                      <Phone className="w-4 h-4 mt-0.5 shrink-0 text-slate-400" />
                      {order.phone}
                    </p>
                    <p className="flex items-start gap-2">
                      <MapPin className="w-4 h-4 mt-0.5 shrink-0 text-slate-400" />
                      {order.address}
                    </p>
                  </div>
                </div>
              </div>
            </div>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={Boolean(orderToCancel)}
        onClose={() => setOrderToCancel(null)}
        title="Hủy đơn hàng & Nhập lý do"
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleConfirmCancel} className="space-y-5">
          <p className="text-sm text-slate-600 font-medium leading-relaxed">
            Vui lòng chọn hoặc nhập lý do bạn muốn hủy đơn hàng{' '}
            <strong className="text-navy-900">
              #{String(orderToCancel?.id || '').slice(-6).toUpperCase()}
            </strong>
            :
          </p>

          <div className="space-y-2">
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">
              Chọn nhanh lý do
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {CUSTOMER_CANCEL_REASONS.map((reason) => {
                const isSelected = selectedPresetReason === reason;
                return (
                  <button
                    key={reason}
                    type="button"
                    onClick={() => {
                      setSelectedPresetReason(reason);
                      setCancelError('');
                      if (reason !== 'Lý do khác') {
                        setCancelReasonInput(reason);
                      } else {
                        setCancelReasonInput('');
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

          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">
              Lý do hủy đơn *
            </label>
            <textarea
              rows="3"
              required
              value={cancelReasonInput}
              onChange={(e) => {
                setCancelReasonInput(e.target.value);
                setCancelError('');
              }}
              placeholder="Nhập lý do hủy đơn hàng của bạn..."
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
              onClick={() => setOrderToCancel(null)}
              className="px-5 py-3 text-sm font-bold text-slate-500 hover:text-navy-900"
            >
              Giữ lại đơn
            </button>
            <button
              type="submit"
              disabled={cancelling}
              className="px-7 py-3 bg-red-600 text-white rounded-2xl text-sm font-black hover:bg-red-700 transition-all shadow-lg shadow-red-600/20 disabled:opacity-50"
            >
              {cancelling ? 'Đang xử lý...' : 'Xác nhận hủy đơn'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default OrderHistory;
