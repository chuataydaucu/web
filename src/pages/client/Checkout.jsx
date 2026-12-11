import { useState, useEffect } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatCurrency } from '../../utils/formatCurrency';
import { api } from '../../services/api';
import { calculateOrderSummary } from '../../services/business/orderRules';
import { isValidVietnamPhone } from '../../services/business/validationRules';
import { applyVoucher, DEFAULT_VOUCHERS } from '../../services/business/voucherService';
import Modal from '../../components/ui/Modal';
import {
  CheckCircle2,
  CreditCard,
  Truck,
  ShieldCheck,
  MapPin,
  Phone,
  Mail,
  User,
  StickyNote,
  Building2,
  Clock,
  XCircle,
  Tag,
} from 'lucide-react';

const CONFIRMED_STATUSES = ['Đã xác nhận', 'Đang giao', 'Đã hoàn thành'];

const Checkout = () => {
  const { cart, cartTotal, clearCart } = useCart();
  const { user } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    customerName: user ? user.fullName || user.username : '',
    phone: user?.phone || '',
    email: user?.email || '',
    address: user?.address || '',
    note: '',
  });
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Trạng thái áp dụng mã giảm giá (Voucher - phát triển theo TDD)
  const [voucherInput, setVoucherInput] = useState('');
  const [appliedVoucher, setAppliedVoucher] = useState(null);
  const [voucherMessage, setVoucherMessage] = useState('');

  // Trạng thái đơn hàng đang chờ cửa hàng (Admin) xác nhận
  const [createdOrder, setCreatedOrder] = useState(null);
  const [modalStatus, setModalStatus] = useState(null); // null | 'waiting' | 'confirmed' | 'cancelled'

  // Tự động kiểm tra trạng thái đơn hàng mỗi 3 giây để cập nhật ngay khi Admin xác nhận
  useEffect(() => {
    if (modalStatus !== 'waiting' || !createdOrder?.id) return;

    let active = true;
    const pollOrderStatus = async () => {
      try {
        const latestOrder = await api.getOrderById(createdOrder.id);
        if (!active || !latestOrder) return;

        if (latestOrder.paymentConfirmed || CONFIRMED_STATUSES.includes(latestOrder.status)) {
          setCreatedOrder(latestOrder);
          setModalStatus('confirmed');
          addToast('Cửa hàng đã xác nhận đơn hàng! Đặt hàng thành công!', 'success', 4000);
        } else if (latestOrder.status === 'Đã hủy') {
          setCreatedOrder(latestOrder);
          setModalStatus('cancelled');
          addToast('Đơn hàng đã bị hủy bởi cửa hàng.', 'error', 4000);
        }
      } catch (err) {
        console.error('Lỗi kiểm tra trạng thái xác nhận đơn hàng:', err);
      }
    };

    const intervalId = setInterval(pollOrderStatus, 3000);
    return () => {
      active = false;
      clearInterval(intervalId);
    };
  }, [modalStatus, createdOrder?.id, addToast]);

  // Điều hướng an toàn khi giỏ hàng trống và không đang hiển thị modal theo dõi đơn
  if (cart.length === 0 && !modalStatus) {
    return <Navigate to="/cart" replace />;
  }

  const voucherResult = appliedVoucher
    ? applyVoucher(appliedVoucher, cartTotal, DEFAULT_VOUCHERS)
    : null;
  const activeDiscount = voucherResult?.valid ? voucherResult.discountAmount : 0;
  const { shippingFee, finalTotal } = calculateOrderSummary(cart, activeDiscount);

  const handleApplyVoucher = (codeOverride) => {
    const codeToTry = typeof codeOverride === 'string' ? codeOverride : voucherInput;
    const res = applyVoucher(codeToTry, cartTotal, DEFAULT_VOUCHERS);
    if (res.valid) {
      setVoucherInput(res.code);
      setAppliedVoucher(res.code);
      setVoucherMessage(res.message);
      addToast(res.message, 'success');
    } else {
      setAppliedVoucher(null);
      setVoucherMessage(res.message);
      addToast(res.message, 'error');
    }
  };

  const handleRemoveVoucher = () => {
    setAppliedVoucher(null);
    setVoucherInput('');
    setVoucherMessage('');
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.customerName.trim() || !formData.phone.trim() || !formData.address.trim()) {
      setError('Vui lòng điền đầy đủ các trường thông tin bắt buộc.');
      return;
    }

    if (!isValidVietnamPhone(formData.phone)) {
      setError('Số điện thoại không hợp lệ (gồm 10-11 số, bắt đầu bằng 0 hoặc +84).');
      return;
    }

    setLoading(true);

    try {
      // Kiểm tra lại tồn kho thực tế từ server trước khi tạo đơn
      const latestProducts = await api.getProducts();
      const stockUpdates = [];

      for (const item of cart) {
        const dbProduct = latestProducts.find((p) => String(p.id) === String(item.id));
        const currentStock = Number(dbProduct?.stock ?? 0);
        if (!dbProduct) {
          setError(`Sản phẩm "${item.name}" không còn tồn tại trong hệ thống.`);
          setLoading(false);
          return;
        }
        if (currentStock < item.quantity) {
          setError(
            `Sản phẩm "${item.name}" chỉ còn ${currentStock} cuốn trong kho. Vui lòng cập nhật lại giỏ hàng.`
          );
          setLoading(false);
          return;
        }
        stockUpdates.push({ id: dbProduct.id, newStock: currentStock - item.quantity });
      }

      const initialStatus = paymentMethod === 'bank' ? 'Chờ xác nhận thanh toán' : 'Chờ xử lý';
      const newOrder = {
        ...formData,
        userId: user ? user.id : null,
        subtotal: cartTotal,
        shippingFee,
        voucherCode: voucherResult?.valid ? voucherResult.code : null,
        discountAmount: activeDiscount,
        total: finalTotal,
        items: cart,
        paymentMethod,
        paymentConfirmed: false,
        status: initialStatus,
        createdAt: new Date().toISOString(),
      };

      const savedOrder = await api.createOrder(newOrder);

      // Tạo thông báo đặt hàng tới tài khoản khách hàng
      if (user?.id) {
        const orderCode = `#ORD-${String(savedOrder.id).slice(-6).toUpperCase()}`;
        await api
          .createNotification({
            userId: user.id,
            orderId: savedOrder.id,
            title: `Đặt hàng thành công ${orderCode}`,
            message:
              paymentMethod === 'bank'
                ? `Đơn hàng ${orderCode} đã được ghi nhận và đang chờ cửa hàng xác nhận thanh toán chuyển khoản.`
                : `Đơn hàng ${orderCode} đã được ghi nhận và đang chờ cửa hàng xác nhận.`,
            type: 'order_created',
            isRead: false,
            createdAt: new Date().toISOString(),
          })
          .catch(() => {});
      }

      // Trừ số lượng tồn kho tương ứng cho từng sản phẩm đã đặt
      await Promise.all(
        stockUpdates.map((upd) => api.patchProduct(upd.id, { stock: upd.newStock }))
      );

      clearCart();
      setCreatedOrder(savedOrder);
      setModalStatus('waiting');
      addToast('Đã gửi yêu cầu đặt hàng! Đang chờ cửa hàng xác nhận.', 'info', 4000);
    } catch (err) {
      console.error('Lỗi thanh toán:', err);
      setError('Không thể kết nối đến hệ thống thanh toán. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-12 animate-fade-in">
      <form onSubmit={handleSubmit} className="flex flex-col lg:flex-row gap-16">
        {/* Bên trái: Biểu mẫu thông tin giao hàng */}
        <div className="lg:flex-1">
          <h1 className="text-4xl font-black text-navy-900 tracking-tight mb-12">Thông tin thanh toán</h1>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="md:col-span-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                <User className="w-3 h-3" /> Họ và tên *
              </label>
              <input
                type="text"
                name="customerName"
                required
                className="w-full bg-white border border-slate-200 rounded-2xl px-6 py-4 text-sm font-bold text-navy-900 focus:ring-2 focus:ring-cam-500 focus:border-cam-500 outline-none shadow-sm hover:border-slate-300 transition-all placeholder:text-slate-300"
                value={formData.customerName}
                onChange={handleChange}
                placeholder="Nhập họ và tên người nhận"
              />
            </div>

            <div>
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                <Phone className="w-3 h-3" /> Số điện thoại *
              </label>
              <input
                type="tel"
                name="phone"
                required
                className="w-full bg-white border border-slate-200 rounded-2xl px-6 py-4 text-sm font-bold text-navy-900 focus:ring-2 focus:ring-cam-500 focus:border-cam-500 outline-none shadow-sm hover:border-slate-300 transition-all placeholder:text-slate-300"
                value={formData.phone}
                onChange={handleChange}
                placeholder="VD: 0912345678"
              />
            </div>

            <div>
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                <Mail className="w-3 h-3" /> Địa chỉ Email *
              </label>
              <input
                type="email"
                name="email"
                required
                className="w-full bg-white border border-slate-200 rounded-2xl px-6 py-4 text-sm font-bold text-navy-900 focus:ring-2 focus:ring-cam-500 focus:border-cam-500 outline-none shadow-sm hover:border-slate-300 transition-all placeholder:text-slate-300"
                value={formData.email}
                onChange={handleChange}
                placeholder="example@gmail.com"
              />
            </div>

            <div className="md:col-span-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                <MapPin className="w-3 h-3" /> Địa chỉ giao hàng *
              </label>
              <textarea
                name="address"
                required
                rows="3"
                className="w-full bg-white border border-slate-200 rounded-2xl px-6 py-4 text-sm font-bold text-navy-900 focus:ring-2 focus:ring-cam-500 focus:border-cam-500 outline-none shadow-sm hover:border-slate-300 transition-all resize-none placeholder:text-slate-300"
                value={formData.address}
                onChange={handleChange}
                placeholder="Số nhà, tên đường, phường/xã, quận/huyện..."
              ></textarea>
            </div>

            <div className="md:col-span-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                <StickyNote className="w-3 h-3" /> Ghi chú đơn hàng (Tùy chọn)
              </label>
              <textarea
                name="note"
                rows="2"
                className="w-full bg-white border border-slate-200 rounded-2xl px-6 py-4 text-sm font-bold text-navy-900 focus:ring-2 focus:ring-cam-500 focus:border-cam-500 outline-none shadow-sm hover:border-slate-300 transition-all resize-none placeholder:text-slate-300"
                value={formData.note}
                onChange={handleChange}
                placeholder="Lời nhắn cho shipper hoặc cửa hàng..."
              ></textarea>
            </div>
          </div>
        </div>

        {/* Bên phải: Tóm tắt đơn hàng */}
        <div className="lg:w-[460px]">
          <div className="bg-white border border-slate-100 rounded-[3rem] p-8 sm:p-10 shadow-2xl shadow-slate-200/50 sticky top-28">
            <h2 className="text-2xl font-black text-navy-900 tracking-tight mb-8">Đơn hàng của bạn</h2>

            <div className="space-y-6 mb-8 max-h-72 overflow-y-auto pr-2">
              {cart.map((item) => (
                <div key={item.id} className="flex gap-4 items-center">
                  <div className="w-16 h-20 bg-slate-50 rounded-xl overflow-hidden shrink-0">
                    <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-black text-navy-900 truncate mb-1">{item.name}</h4>
                    <p className="text-xs font-bold text-slate-400">
                      {item.quantity} x {formatCurrency(item.price)}
                    </p>
                  </div>
                  <span className="text-sm font-black text-navy-900">
                    {formatCurrency(item.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            {/* Mã giảm giá (Voucher) */}
            <div className="pt-6 border-t border-slate-100 mb-6 space-y-3">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-cam-500" /> Mã giảm giá (Voucher)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={voucherInput}
                  onChange={(e) => setVoucherInput(e.target.value)}
                  placeholder="Nhập mã (VD: TAYF10, GIAM30K)"
                  className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold text-navy-900 uppercase focus:border-cam-500 outline-none"
                />
                {appliedVoucher ? (
                  <button
                    type="button"
                    onClick={handleRemoveVoucher}
                    className="px-4 py-2.5 bg-slate-200 hover:bg-slate-300 text-navy-900 rounded-xl text-xs font-black transition-colors"
                  >
                    Bỏ mã
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleApplyVoucher()}
                    className="px-4 py-2.5 bg-navy-900 hover:bg-cam-500 text-white rounded-xl text-xs font-black transition-colors"
                  >
                    Áp dụng
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {DEFAULT_VOUCHERS.filter((v) => v.code !== 'EXPIRED2025').map((v) => (
                  <button
                    key={v.code}
                    type="button"
                    onClick={() => handleApplyVoucher(v.code)}
                    className="px-2.5 py-1 bg-cam-50 hover:bg-cam-100 text-cam-600 rounded-lg text-[10px] font-black tracking-wide transition-colors"
                    title={v.description}
                  >
                    {v.code}
                  </button>
                ))}
              </div>
              {voucherMessage && (
                <p
                  className={`text-[11px] font-bold ${
                    voucherResult?.valid ? 'text-green-600' : 'text-red-500'
                  }`}
                >
                  {voucherMessage}
                </p>
              )}
            </div>

            <div className="space-y-4 pt-6 border-t border-slate-100 mb-8">
              <div className="flex justify-between text-xs font-black text-slate-400 uppercase tracking-widest">
                <span>Tạm tính</span>
                <span className="text-navy-900">{formatCurrency(cartTotal)}</span>
              </div>
              {activeDiscount > 0 && (
                <div className="flex justify-between text-xs font-black text-green-600 uppercase tracking-widest">
                  <span>Giảm giá ({voucherResult?.code})</span>
                  <span>-{formatCurrency(activeDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between text-xs font-black text-slate-400 uppercase tracking-widest">
                <span>Phí giao hàng</span>
                <span className={shippingFee === 0 ? 'text-green-600' : 'text-navy-900'}>
                  {shippingFee === 0 ? 'Miễn phí' : formatCurrency(shippingFee)}
                </span>
              </div>
              <div className="pt-4 flex justify-between items-end">
                <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Tổng cộng</span>
                <span className="text-3xl font-black text-cam-500 leading-none">
                  {formatCurrency(finalTotal)}
                </span>
              </div>
            </div>

            {/* Phương thức thanh toán */}
            <div className="space-y-3 mb-8">
              <label
                className={`block relative p-4 rounded-2xl border-2 transition-all cursor-pointer ${
                  paymentMethod === 'cod' ? 'border-cam-500 bg-cam-50/30' : 'border-slate-100 hover:border-slate-200'
                }`}
              >
                <input
                  type="radio"
                  name="payment"
                  value="cod"
                  checked={paymentMethod === 'cod'}
                  onChange={() => setPaymentMethod('cod')}
                  className="hidden"
                />
                <div className="flex items-center gap-3">
                  <div
                    className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                      paymentMethod === 'cod' ? 'border-cam-500' : 'border-slate-300'
                    }`}
                  >
                    {paymentMethod === 'cod' && <div className="w-2.5 h-2.5 bg-cam-500 rounded-full"></div>}
                  </div>
                  <div className="flex items-center gap-3 font-black text-navy-900 text-sm">
                    <Truck className="w-4 h-4 text-cam-500" />
                    Thanh toán khi nhận hàng (COD)
                  </div>
                </div>
              </label>

              <label
                className={`block relative p-4 rounded-2xl border-2 transition-all cursor-pointer ${
                  paymentMethod === 'bank' ? 'border-cam-500 bg-cam-50/30' : 'border-slate-100 hover:border-slate-200'
                }`}
              >
                <input
                  type="radio"
                  name="payment"
                  value="bank"
                  checked={paymentMethod === 'bank'}
                  onChange={() => setPaymentMethod('bank')}
                  className="hidden"
                />
                <div className="flex items-center gap-3">
                  <div
                    className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                      paymentMethod === 'bank' ? 'border-cam-500' : 'border-slate-300'
                    }`}
                  >
                    {paymentMethod === 'bank' && <div className="w-2.5 h-2.5 bg-cam-500 rounded-full"></div>}
                  </div>
                  <div className="flex items-center gap-3 font-black text-navy-900 text-sm">
                    <CreditCard className="w-4 h-4 text-cam-500" />
                    Chuyển khoản ngân hàng (VietQR)
                  </div>
                </div>
              </label>

              {/* Thông tin ngân hàng + Mã QR chuyển khoản */}
              {paymentMethod === 'bank' && (
                <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200 text-xs space-y-4 text-slate-600 animate-fade-in">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 font-black text-navy-900 uppercase tracking-wider mb-2">
                      <Building2 className="w-4 h-4 text-cam-500" /> Thông tin ngân hàng
                    </div>
                    <p>
                      Ngân hàng: <strong className="text-navy-900">MB Bank (Ngân hàng Quân Đội)</strong>
                    </p>
                    <p>
                      Số tài khoản: <strong className="text-navy-900 font-mono text-sm">0338863503</strong>
                    </p>
                    <p>
                      Chủ tài khoản: <strong className="text-navy-900">TRINH DUY ANH</strong>
                    </p>
                    <p>
                      Số tiền cần chuyển:{' '}
                      <strong className="text-cam-600 text-sm">{formatCurrency(finalTotal)}</strong>
                    </p>
                    <p>
                      Nội dung CK:{' '}
                      <strong className="text-navy-900 font-mono">
                        TAYFBOOK {formData.phone?.trim() || 'SDT'}
                      </strong>
                    </p>
                  </div>

                  {/* Khung hiển thị mã QR ở dưới phần thông tin ngân hàng */}
                  <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-col items-center text-center shadow-sm">
                    <img
                      src="/assets/qr-mbbank.png"
                      alt="Mã QR chuyển khoản MB Bank - TRINH DUY ANH"
                      className="w-56 h-auto rounded-xl object-contain"
                    />
                    <p className="text-[11px] font-bold text-slate-500 mt-3">
                      Quét mã VietQR bằng ứng dụng ngân hàng để thanh toán nhanh
                    </p>
                  </div>
                </div>
              )}
            </div>

            {error && (
              <div className="mb-6 p-4 bg-red-50 text-red-500 text-xs font-bold rounded-2xl border border-red-100">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-navy-900 hover:bg-navy-800 text-white py-5 rounded-[2rem] font-black text-lg shadow-2xl shadow-navy-900/30 flex items-center justify-center gap-3 transition-all active:scale-[0.98] disabled:opacity-50"
            >
              {loading ? 'Đang xử lý...' : 'Xác nhận đặt hàng'}
            </button>

            <div className="mt-8 flex items-center justify-center gap-2 text-[10px] font-black text-slate-400 uppercase tracking-widest">
              <ShieldCheck className="w-4 h-4 text-green-500" /> Thanh toán an toàn 100%
            </div>
          </div>
        </div>
      </form>

      {/* Modal theo dõi trạng thái xác nhận từ cửa hàng (Admin) */}
      <Modal
        isOpen={Boolean(modalStatus)}
        onClose={() => navigate('/')}
        title={
          modalStatus === 'confirmed'
            ? 'Đặt hàng thành công!'
            : modalStatus === 'cancelled'
            ? 'Đơn hàng đã bị hủy'
            : 'Chờ cửa hàng xác nhận'
        }
        maxWidth="max-w-lg"
      >
        {modalStatus === 'waiting' && (
          <div className="text-center p-4 sm:p-6">
            <div className="w-20 h-20 bg-cam-50 text-cam-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg shadow-cam-500/10 relative">
              <Clock className="w-10 h-10 animate-pulse" />
              <span className="absolute inset-0 rounded-full border-4 border-cam-500 border-t-transparent animate-spin"></span>
            </div>
            <h3 className="text-2xl font-black text-navy-900 mb-3">Đang chờ cửa hàng xác nhận</h3>
            <p className="text-sm text-slate-500 font-medium mb-6 leading-relaxed">
              Đơn hàng{' '}
              <strong className="text-navy-900">
                #ORD-{String(createdOrder?.id || '').slice(-6).toUpperCase()}
              </strong>{' '}
              của bạn đã được gửi tới quản trị viên TayfBook.
              {createdOrder?.paymentMethod === 'bank'
                ? ' Cửa hàng đang kiểm tra giao dịch chuyển khoản của bạn.'
                : ' Cửa hàng đang kiểm tra và xác nhận đơn hàng của bạn.'}
            </p>

            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 mb-6 text-xs text-amber-800 font-bold leading-relaxed">
              Hệ thống đang tự động cập nhật trạng thái. Ngay khi quản trị viên xác nhận, màn hình này sẽ tự
              động chuyển sang <span className="text-green-700">Đặt hàng thành công</span>!
            </div>

            {createdOrder?.paymentMethod === 'bank' && (
              <div className="mb-6 p-4 bg-slate-50 rounded-2xl border border-slate-200 flex flex-col items-center">
                <p className="text-[11px] font-black text-navy-900 uppercase tracking-wider mb-2">
                  MB Bank — 0338863503 — TRINH DUY ANH
                </p>
                <img
                  src="/assets/qr-mbbank.png"
                  alt="Mã QR chuyển khoản MB Bank"
                  className="w-40 h-auto rounded-xl object-contain"
                />
                <p className="text-xs font-black text-cam-600 mt-2">
                  Số tiền: {formatCurrency(createdOrder?.total || 0)}
                </p>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3">
              {user && (
                <button
                  type="button"
                  onClick={() => navigate('/profile')}
                  className="flex-1 bg-slate-100 text-navy-900 py-3.5 rounded-2xl font-black text-sm hover:bg-slate-200 transition-all"
                >
                  Theo dõi ở Lịch sử đơn
                </button>
              )}
              <button
                type="button"
                onClick={() => navigate('/')}
                className="flex-1 bg-navy-900 text-white py-3.5 rounded-2xl font-black text-sm hover:bg-navy-800 transition-all"
              >
                Về trang chủ
              </button>
            </div>
          </div>
        )}

        {modalStatus === 'confirmed' && (
          <div className="text-center p-6">
            <div className="w-20 h-20 bg-green-50 text-green-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg shadow-green-500/10">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <h3 className="text-2xl font-black text-navy-900 mb-3">Đặt hàng thành công!</h3>
            <p className="text-slate-500 font-medium mb-8 leading-relaxed">
              Cửa hàng TayfBook đã xác nhận đơn hàng{' '}
              <strong className="text-navy-900">
                #ORD-{String(createdOrder?.id || '').slice(-6).toUpperCase()}
              </strong>
              . Đơn hàng của bạn sẽ sớm được đóng gói và giao đi!
            </p>
            <div className="flex flex-col gap-3">
              {user && (
                <button
                  type="button"
                  onClick={() => navigate('/profile')}
                  className="w-full bg-cam-500 text-white py-4 rounded-2xl font-black shadow-lg hover:bg-cam-600 transition-all"
                >
                  Xem lịch sử đơn hàng
                </button>
              )}
              <button
                type="button"
                onClick={() => navigate('/')}
                className="w-full bg-navy-900 text-white py-4 rounded-2xl font-black shadow-lg hover:bg-navy-800 transition-all"
              >
                Về trang chủ
              </button>
            </div>
          </div>
        )}

        {modalStatus === 'cancelled' && (
          <div className="text-center p-6">
            <div className="w-20 h-20 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-6">
              <XCircle className="w-10 h-10" />
            </div>
            <h3 className="text-2xl font-black text-navy-900 mb-3">Đơn hàng đã bị hủy</h3>
            <p className="text-slate-500 font-medium mb-8 leading-relaxed">
              Rất tiếc, đơn hàng của bạn không được cửa hàng xác nhận. Vui lòng kiểm tra lại giao dịch hoặc liên
              hệ hỗ trợ TayfBook.
            </p>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="w-full bg-navy-900 text-white py-4 rounded-2xl font-black shadow-lg hover:bg-navy-800 transition-all"
            >
              Về trang chủ
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default Checkout;
