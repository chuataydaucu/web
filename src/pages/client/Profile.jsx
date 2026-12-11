import { useState, useEffect } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import OrderHistory from './OrderHistory';
import Modal from '../../components/ui/Modal';
import {
  User,
  Save,
  Package,
  Phone,
  MapPin,
  Mail,
  LogOut,
  ChevronRight,
  ShieldCheck,
  UserCircle,
  RefreshCw,
} from 'lucide-react';

const Profile = () => {
  const { user, setUser, logout } = useAuth();
  const { addToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'info';
  const highlightOrderId = searchParams.get('orderId');

  const setActiveTab = (tab) => {
    setSearchParams({ tab });
  };

  const [infoData, setInfoData] = useState({
    fullName: user?.fullName || '',
    phone: user?.phone || '',
    email: user?.email || '',
    address: user?.address || '',
  });
  const [infoMessage, setInfoMessage] = useState({ text: '', type: '' });
  const [infoLoading, setInfoLoading] = useState(false);

  // Trạng thái xác thực OTP khi thay đổi Email hoặc Số điện thoại
  const [isOtpModalOpen, setIsOtpModalOpen] = useState(false);
  const [otpStep, setOtpStep] = useState('verify'); // 'choose' | 'verify'
  const [otpChannel, setOtpChannel] = useState('phone'); // 'phone' | 'email'
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [otpError, setOtpError] = useState('');
  const [countdown, setCountdown] = useState(0);
  const [pendingInfoPayload, setPendingInfoPayload] = useState(null);

  const [passData, setPassData] = useState({ current: '', new: '', confirm: '' });
  const [passMessage, setPassMessage] = useState({ text: '', type: '' });
  const [passLoading, setPassLoading] = useState(false);

  // Đếm ngược thời gian hiệu lực mã OTP
  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  // Chuyển hướng sang trang đăng nhập nếu người dùng chưa đăng nhập
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const sendOtp = (channel, payload = pendingInfoPayload || infoData) => {
    const code = String(Math.floor(100000 + Math.random() * 900000));
    setOtpChannel(channel);
    setGeneratedOtp(code);
    setOtpInput('');
    setOtpError('');
    setCountdown(60);
    setOtpStep('verify');
    const targetLabel = channel === 'phone' ? payload.phone : payload.email;
    addToast(`Mã OTP xác thực (${targetLabel}) của bạn là: ${code}`, 'info', 10000);
  };

  const commitUpdateInfo = async (payload) => {
    setInfoLoading(true);
    try {
      const updatedUser = await api.patchUser(user.id, payload);
      setUser(updatedUser);
      setInfoData({
        fullName: updatedUser.fullName || '',
        phone: updatedUser.phone || '',
        email: updatedUser.email || '',
        address: updatedUser.address || '',
      });
      setInfoMessage({ text: 'Cập nhật thông tin thành công!', type: 'success' });
      addToast('Đã cập nhật hồ sơ cá nhân', 'success');
      return true;
    } catch {
      setInfoMessage({ text: 'Lỗi kết nối máy chủ khi cập nhật thông tin.', type: 'error' });
      return false;
    } finally {
      setInfoLoading(false);
    }
  };

  const handleUpdateInfo = async (e) => {
    e.preventDefault();
    setInfoMessage({ text: '', type: '' });

    const trimmedPayload = {
      fullName: infoData.fullName.trim(),
      phone: infoData.phone.trim(),
      email: infoData.email.trim(),
      address: infoData.address.trim(),
    };

    const phoneRegex = /^(0|\+84)\d{9,10}$/;
    if (!phoneRegex.test(trimmedPayload.phone)) {
      setInfoMessage({
        text: 'Số điện thoại không hợp lệ (gồm 10-11 số, bắt đầu bằng 0 hoặc +84).',
        type: 'error',
      });
      return;
    }

    const isEmailChanged = trimmedPayload.email !== (user.email || '').trim();
    const isPhoneChanged = trimmedPayload.phone !== (user.phone || '').trim();

    // Nếu không thay đổi Email và SĐT thì lưu trực tiếp
    if (!isEmailChanged && !isPhoneChanged) {
      await commitUpdateInfo(trimmedPayload);
      return;
    }

    // Kiểm tra trùng Email / SĐT với tài khoản khác trước khi gửi OTP
    setInfoLoading(true);
    try {
      const allUsers = await api.getUsers();
      const otherUsers = allUsers.filter((u) => String(u.id) !== String(user.id));

      if (
        isEmailChanged &&
        otherUsers.some((u) => u.email?.toLowerCase() === trimmedPayload.email.toLowerCase())
      ) {
        setInfoMessage({ text: 'Địa chỉ Email mới đã được sử dụng bởi tài khoản khác.', type: 'error' });
        setInfoLoading(false);
        return;
      }

      if (isPhoneChanged && otherUsers.some((u) => u.phone?.trim() === trimmedPayload.phone)) {
        setInfoMessage({ text: 'Số điện thoại mới đã được đăng ký bởi tài khoản khác.', type: 'error' });
        setInfoLoading(false);
        return;
      }
    } catch {
      setInfoMessage({ text: 'Lỗi kết nối máy chủ khi kiểm tra thông tin.', type: 'error' });
      setInfoLoading(false);
      return;
    }
    setInfoLoading(false);

    // Yêu cầu xác nhận OTP trước khi lưu Email / SĐT mới
    setPendingInfoPayload(trimmedPayload);
    setOtpError('');
    setIsOtpModalOpen(true);

    if (isEmailChanged && isPhoneChanged) {
      setOtpStep('choose');
    } else if (isPhoneChanged) {
      sendOtp('phone', trimmedPayload);
    } else {
      sendOtp('email', trimmedPayload);
    }
  };

  const handleVerifyProfileOtp = async (e) => {
    e.preventDefault();
    setOtpError('');

    if (countdown <= 0) {
      setOtpError('Mã OTP đã hết hạn. Vui lòng nhấn "Gửi lại mã".');
      return;
    }

    if (otpInput.trim() !== generatedOtp) {
      setOtpError('Mã OTP không chính xác. Vui lòng kiểm tra lại.');
      return;
    }

    const ok = await commitUpdateInfo(pendingInfoPayload);
    if (ok) {
      setIsOtpModalOpen(false);
      setPendingInfoPayload(null);
      addToast('Xác thực OTP thành công! Thông tin liên hệ đã được cập nhật.', 'success');
    } else {
      setOtpError('Không thể lưu thông tin lúc này. Vui lòng thử lại.');
    }
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    setPassMessage({ text: '', type: '' });

    if (!passData.current) {
      setPassMessage({ text: 'Vui lòng nhập mật khẩu hiện tại.', type: 'error' });
      return;
    }

    if (passData.new.length < 6) {
      setPassMessage({ text: 'Mật khẩu mới phải có ít nhất 6 ký tự.', type: 'error' });
      return;
    }

    if (passData.new !== passData.confirm) {
      setPassMessage({ text: 'Mật khẩu xác nhận không khớp.', type: 'error' });
      return;
    }

    setPassLoading(true);
    try {
      // Xác minh mật khẩu hiện tại từ máy chủ trước khi đổi mật khẩu mới
      const users = await api.getUsers(`id=${user.id}`);
      const dbUser = users[0];
      if (!dbUser || String(dbUser.password) !== String(passData.current)) {
        setPassMessage({ text: 'Mật khẩu hiện tại không chính xác.', type: 'error' });
        setPassLoading(false);
        return;
      }

      await api.patchUser(user.id, { password: passData.new });
      setPassMessage({ text: 'Đổi mật khẩu thành công!', type: 'success' });
      addToast('Đã đổi mật khẩu thành công', 'success');
      setPassData({ current: '', new: '', confirm: '' });
    } catch {
      setPassMessage({ text: 'Lỗi kết nối máy chủ.', type: 'error' });
    } finally {
      setPassLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-12 animate-fade-in">
      <div className="flex flex-col lg:flex-row gap-12">
        {/* Thanh bên */}
        <div className="w-full lg:w-80 shrink-0">
          <div className="bg-white rounded-[3rem] border border-slate-100 overflow-hidden shadow-2xl shadow-slate-200/50">
            <div className="p-10 text-center bg-navy-900 relative">
              <div className="relative inline-block mb-6">
                <div className="w-24 h-24 bg-cam-500 rounded-[2.5rem] flex items-center justify-center text-4xl font-black text-white border-4 border-white shadow-xl">
                  {(user.username?.[0] || 'U').toUpperCase()}
                </div>
              </div>
              <h2 className="text-xl font-black text-white leading-tight">{user.fullName || user.username}</h2>
              <p className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em] mt-2">
                Thành viên TayfBook
              </p>
            </div>

            <nav className="p-4 space-y-2">
              <button
                onClick={() => setActiveTab('info')}
                className={`w-full flex items-center justify-between p-4 rounded-2xl transition-all group ${
                  activeTab === 'info'
                    ? 'bg-cam-50 text-cam-600'
                    : 'text-slate-400 hover:bg-slate-50 hover:text-navy-900'
                }`}
              >
                <div className="flex items-center gap-4">
                  <UserCircle className="w-5 h-5" />
                  <span className="text-sm font-black uppercase tracking-widest">Hồ sơ cá nhân</span>
                </div>
                <ChevronRight
                  className={`w-4 h-4 transition-transform ${
                    activeTab === 'info' ? 'translate-x-1' : 'group-hover:translate-x-1'
                  }`}
                />
              </button>

              <button
                onClick={() => setActiveTab('orders')}
                className={`w-full flex items-center justify-between p-4 rounded-2xl transition-all group ${
                  activeTab === 'orders'
                    ? 'bg-cam-50 text-cam-600'
                    : 'text-slate-400 hover:bg-slate-50 hover:text-navy-900'
                }`}
              >
                <div className="flex items-center gap-4">
                  <Package className="w-5 h-5" />
                  <span className="text-sm font-black uppercase tracking-widest">Lịch sử đơn hàng</span>
                </div>
                <ChevronRight
                  className={`w-4 h-4 transition-transform ${
                    activeTab === 'orders' ? 'translate-x-1' : 'group-hover:translate-x-1'
                  }`}
                />
              </button>

              <button
                onClick={() => setActiveTab('security')}
                className={`w-full flex items-center justify-between p-4 rounded-2xl transition-all group ${
                  activeTab === 'security'
                    ? 'bg-cam-50 text-cam-600'
                    : 'text-slate-400 hover:bg-slate-50 hover:text-navy-900'
                }`}
              >
                <div className="flex items-center gap-4">
                  <ShieldCheck className="w-5 h-5" />
                  <span className="text-sm font-black uppercase tracking-widest">Bảo mật</span>
                </div>
                <ChevronRight
                  className={`w-4 h-4 transition-transform ${
                    activeTab === 'security' ? 'translate-x-1' : 'group-hover:translate-x-1'
                  }`}
                />
              </button>

              <div className="pt-4 mt-4 border-t border-slate-50">
                <button
                  onClick={logout}
                  className="w-full flex items-center gap-4 p-4 rounded-2xl text-red-400 hover:bg-red-50 hover:text-red-600 transition-all group"
                >
                  <LogOut className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
                  <span className="text-sm font-black uppercase tracking-widest">Đăng xuất</span>
                </button>
              </div>
            </nav>
          </div>
        </div>

        {/* Nội dung chính */}
        <div className="flex-1">
          <div className="bg-white rounded-[3rem] border border-slate-100 p-8 md:p-12 shadow-2xl shadow-slate-200/50 min-h-[600px]">
            {activeTab === 'info' && (
              <div className="animate-fade-in-up">
                <h3 className="text-3xl font-black text-navy-900 tracking-tight mb-3">Thông tin hồ sơ</h3>
                <p className="text-xs font-bold text-slate-400 mb-10">
                  Lưu ý: Thay đổi Địa chỉ Email hoặc Số điện thoại sẽ yêu cầu xác thực mã OTP để bảo vệ tài khoản.
                </p>
                <form onSubmit={handleUpdateInfo} className="space-y-8 max-w-3xl">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="md:col-span-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                        <User className="w-3 h-3" /> Họ và tên của bạn
                      </label>
                      <input
                        type="text"
                        required
                        className="w-full bg-slate-50 border-none rounded-2xl px-6 py-4 text-sm font-bold text-navy-900 focus:ring-2 focus:ring-cam-500 outline-none shadow-sm transition-all"
                        value={infoData.fullName}
                        onChange={(e) => setInfoData({ ...infoData, fullName: e.target.value })}
                        placeholder="Nhập tên đầy đủ"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                        <Mail className="w-3 h-3" /> Địa chỉ Email (Cần OTP khi đổi)
                      </label>
                      <input
                        type="email"
                        required
                        className="w-full bg-slate-50 border-none rounded-2xl px-6 py-4 text-sm font-bold text-navy-900 focus:ring-2 focus:ring-cam-500 outline-none shadow-sm transition-all"
                        value={infoData.email}
                        onChange={(e) => setInfoData({ ...infoData, email: e.target.value })}
                        placeholder="example@gmail.com"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                        <Phone className="w-3 h-3" /> Số điện thoại (Cần OTP khi đổi)
                      </label>
                      <input
                        type="tel"
                        required
                        className="w-full bg-slate-50 border-none rounded-2xl px-6 py-4 text-sm font-bold text-navy-900 focus:ring-2 focus:ring-cam-500 outline-none shadow-sm transition-all"
                        value={infoData.phone}
                        onChange={(e) => setInfoData({ ...infoData, phone: e.target.value })}
                        placeholder="09xxxxxxx"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                        <MapPin className="w-3 h-3" /> Địa chỉ nhận hàng
                      </label>
                      <textarea
                        rows="3"
                        className="w-full bg-slate-50 border-none rounded-2xl px-6 py-4 text-sm font-bold text-navy-900 focus:ring-2 focus:ring-cam-500 outline-none shadow-sm transition-all resize-none"
                        value={infoData.address}
                        onChange={(e) => setInfoData({ ...infoData, address: e.target.value })}
                        placeholder="Số nhà, tên đường, khu vực..."
                      ></textarea>
                    </div>
                  </div>

                  {infoMessage.text && (
                    <div
                      className={`p-4 rounded-2xl text-xs font-bold border ${
                        infoMessage.type === 'success'
                          ? 'bg-green-50 text-green-600 border-green-100'
                          : 'bg-red-50 text-red-600 border-red-100'
                      }`}
                    >
                      {infoMessage.text}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={infoLoading}
                    className="bg-navy-900 hover:bg-navy-800 text-white px-10 py-4 rounded-2xl font-black shadow-xl shadow-navy-900/20 flex items-center gap-3 transition-all active:scale-95 disabled:opacity-50"
                  >
                    <Save className="w-5 h-5 text-cam-500" />
                    {infoLoading ? 'Đang xử lý...' : 'Cập nhật thông tin'}
                  </button>
                </form>
              </div>
            )}

            {activeTab === 'orders' && (
              <div className="animate-fade-in-up">
                <h3 className="text-3xl font-black text-navy-900 tracking-tight mb-8">Lịch sử đơn hàng</h3>
                <OrderHistory hideTitle={true} highlightOrderId={highlightOrderId} />
              </div>
            )}

            {activeTab === 'security' && (
              <div className="animate-fade-in-up">
                <h3 className="text-3xl font-black text-navy-900 tracking-tight mb-10">Bảo mật tài khoản</h3>
                <form onSubmit={handleUpdatePassword} className="space-y-6 max-w-md">
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">
                      Mật khẩu hiện tại *
                    </label>
                    <input
                      type="password"
                      required
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 text-sm font-bold text-navy-900 focus:ring-2 focus:ring-cam-500 outline-none shadow-sm transition-all"
                      value={passData.current}
                      onChange={(e) => setPassData({ ...passData, current: e.target.value })}
                      placeholder="Nhập mật khẩu hiện tại"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">
                      Mật khẩu mới (tối thiểu 6 ký tự) *
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 text-sm font-bold text-navy-900 focus:ring-2 focus:ring-cam-500 outline-none shadow-sm transition-all"
                      value={passData.new}
                      onChange={(e) => setPassData({ ...passData, new: e.target.value })}
                      placeholder="Nhập mật khẩu mới"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">
                      Xác nhận mật khẩu mới *
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 text-sm font-bold text-navy-900 focus:ring-2 focus:ring-cam-500 outline-none shadow-sm transition-all"
                      value={passData.confirm}
                      onChange={(e) => setPassData({ ...passData, confirm: e.target.value })}
                      placeholder="Nhập lại mật khẩu mới"
                    />
                  </div>

                  {passMessage.text && (
                    <div
                      className={`p-4 rounded-2xl text-xs font-bold border ${
                        passMessage.type === 'success'
                          ? 'bg-green-50 text-green-600 border-green-100'
                          : 'bg-red-50 text-red-600 border-red-100'
                      }`}
                    >
                      {passMessage.text}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={passLoading}
                    className="w-full bg-navy-900 hover:bg-navy-800 text-white px-10 py-4 rounded-2xl font-black shadow-xl shadow-navy-900/20 flex items-center justify-center gap-3 transition-all active:scale-95 disabled:opacity-50"
                  >
                    <ShieldCheck className="w-5 h-5 text-cam-500" />
                    {passLoading ? 'Đang cập nhật...' : 'Đổi mật khẩu'}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal xác thực OTP khi thay đổi Email / Số điện thoại */}
      <Modal
        isOpen={isOtpModalOpen}
        onClose={() => {
          setIsOtpModalOpen(false);
          setPendingInfoPayload(null);
        }}
        title={otpStep === 'choose' ? 'Chọn kênh xác thực OTP' : 'Xác thực thay đổi thông tin'}
      >
        {otpStep === 'choose' && pendingInfoPayload ? (
          <div className="space-y-4">
            <p className="text-sm text-slate-500 font-medium">
              Bạn đã thay đổi cả Email và Số điện thoại. Vui lòng chọn kênh nhận mã OTP 6 số để xác nhận cập
              nhật:
            </p>
            <button
              type="button"
              onClick={() => sendOtp('phone', pendingInfoPayload)}
              className="w-full flex items-center justify-between p-4 rounded-2xl border border-slate-200 hover:border-cam-500 hover:bg-cam-50/40 transition-all text-left group"
            >
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-cam-50 text-cam-600 rounded-xl">
                  <Phone className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-black text-navy-900">Gửi OTP về Số điện thoại mới</p>
                  <p className="text-xs text-slate-400 font-bold">{pendingInfoPayload.phone}</p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-cam-600" />
            </button>

            <button
              type="button"
              onClick={() => sendOtp('email', pendingInfoPayload)}
              className="w-full flex items-center justify-between p-4 rounded-2xl border border-slate-200 hover:border-cam-500 hover:bg-cam-50/40 transition-all text-left group"
            >
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-navy-50 text-navy-900 rounded-xl">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-black text-navy-900">Gửi OTP về Email mới</p>
                  <p className="text-xs text-slate-400 font-bold">{pendingInfoPayload.email}</p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-cam-600" />
            </button>
          </div>
        ) : (
          <form onSubmit={handleVerifyProfileOtp} className="space-y-5">
            <p className="text-sm text-slate-500 font-medium">
              Mã OTP 6 chữ số đã được gửi tới{' '}
              <span className="font-bold text-navy-900">
                {otpChannel === 'phone' ? pendingInfoPayload?.phone : pendingInfoPayload?.email}
              </span>
              .
            </p>

            {/* Hiển thị mã OTP mô phỏng rõ ràng cho môi trường demo */}
            <div className="p-3 bg-cam-50 border border-cam-200 rounded-xl text-xs font-bold text-cam-800 flex items-center justify-between">
              <span>Mã OTP mô phỏng:</span>
              <span className="font-mono text-base font-black tracking-widest text-navy-900">
                {generatedOtp}
              </span>
            </div>

            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">
                Nhập mã OTP (6 chữ số)
              </label>
              <input
                type="text"
                maxLength={6}
                required
                value={otpInput}
                onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                placeholder="Nhập 6 chữ số..."
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-center text-xl font-black tracking-[0.5em] text-navy-900 focus:border-cam-500 outline-none font-mono"
              />
            </div>

            <div className="flex items-center justify-between text-xs font-bold">
              <span className={countdown > 0 ? 'text-slate-500' : 'text-red-500'}>
                {countdown > 0 ? `Hết hạn sau: ${countdown}s` : 'Mã OTP đã hết hạn'}
              </span>
              <button
                type="button"
                onClick={() => sendOtp(otpChannel, pendingInfoPayload)}
                className="flex items-center gap-1 text-cam-600 hover:text-cam-700"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Gửi lại mã
              </button>
            </div>

            {otpError && (
              <div className="p-3 bg-red-50 text-red-500 text-xs font-bold rounded-xl border border-red-100">
                {otpError}
              </div>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setIsOtpModalOpen(false);
                  setPendingInfoPayload(null);
                }}
                className="px-4 py-2.5 text-sm font-bold text-slate-500 hover:text-navy-900"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={infoLoading}
                className="px-6 py-2.5 bg-navy-900 text-white rounded-xl font-black text-sm hover:bg-navy-800 transition-all disabled:opacity-50"
              >
                {infoLoading ? 'Đang lưu...' : 'Xác nhận & Lưu'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};

export default Profile;
