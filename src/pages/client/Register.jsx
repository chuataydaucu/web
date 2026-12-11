import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import Modal from '../../components/ui/Modal';
import {
  UserPlus,
  Mail,
  Lock,
  Phone,
  User,
  ChevronRight,
  ArrowLeft,
  ShieldCheck,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';

const Register = () => {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [checking, setChecking] = useState(false);

  // Trạng thái Modal OTP
  const [isOtpModalOpen, setIsOtpModalOpen] = useState(false);
  const [otpStep, setOtpStep] = useState('choose');
  const [otpChannel, setOtpChannel] = useState('');
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [otpError, setOtpError] = useState('');
  const [countdown, setCountdown] = useState(0);

  const { addToast } = useToast();
  const { register, checkDuplicateAccount } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  const sendOtp = (channel) => {
    const code = String(Math.floor(100000 + Math.random() * 900000));
    setOtpChannel(channel);
    setGeneratedOtp(code);
    setOtpInput('');
    setOtpError('');
    setCountdown(60);
    setOtpStep('verify');
    const targetLabel = channel === 'phone' ? phone : email;
    // Hiển thị Toast 10 giây để người dùng đủ thời gian đọc mã OTP mô phỏng
    addToast(`Mã OTP xác thực (${targetLabel}) của bạn là: ${code}`, 'info', 10000);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!username.trim() || !email.trim() || !phone.trim() || !password || !confirmPassword) {
      setError('Vui lòng điền đầy đủ thông tin.');
      addToast('Vui lòng điền đầy đủ thông tin', 'error');
      return;
    }

    const phoneRegex = /^(0|\+84)\d{9,10}$/;
    if (!phoneRegex.test(phone.trim())) {
      setError('Số điện thoại phải gồm 10-11 số và bắt đầu bằng 0 hoặc +84.');
      addToast('Số điện thoại không đúng định dạng', 'error');
      return;
    }

    if (password.length < 6) {
      setError('Mật khẩu phải có ít nhất 6 ký tự.');
      addToast('Mật khẩu tối thiểu 6 ký tự', 'error');
      return;
    }

    if (password !== confirmPassword) {
      setError('Mật khẩu xác nhận không khớp.');
      addToast('Mật khẩu xác nhận không khớp', 'error');
      return;
    }

    // Kiểm tra trùng lặp tài khoản TRƯỚC khi mở bước xác thực OTP
    setChecking(true);
    const duplicate = await checkDuplicateAccount({ username, email, phone });
    setChecking(false);

    if (duplicate.exists) {
      setError(duplicate.message);
      addToast(duplicate.message, 'error');
      return;
    }

    setOtpStep('choose');
    setOtpError('');
    setIsOtpModalOpen(true);
  };

  const handleVerifyOtp = async (e) => {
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

    const result = await register(username.trim(), password, {
      email: email.trim(),
      phone: phone.trim(),
    });

    if (result.success) {
      setIsOtpModalOpen(false);
      addToast('Xác thực OTP và đăng ký thành công!', 'success');
      setSuccess(true);
      setTimeout(() => {
        navigate('/login');
      }, 1500);
    } else {
      setOtpError(result.message);
      addToast(result.message, 'error');
    }
  };

  return (
    <div className="min-h-screen bg-white flex animate-fade-in">
      {/* Bên trái: Hình ảnh giới thiệu */}
      <div className="hidden lg:flex lg:w-3/5 relative bg-navy-900 overflow-hidden items-center justify-center p-20">
        <div className="absolute inset-0 z-0">
          <img
            className="w-full h-full object-cover opacity-40 mix-blend-overlay"
            src="https://images.unsplash.com/photo-1481627834876-b7833e8f5570?ixlib=rb-4.0.3&auto=format&fit=crop&w=2000&q=80"
            alt="Thư viện"
          />
          <div className="absolute inset-0 bg-gradient-to-br from-navy-900 via-navy-900/80 to-transparent"></div>
        </div>

        <div className="relative z-10 max-w-xl">
          <div className="inline-flex items-center gap-3 px-5 py-2 bg-white/10 backdrop-blur-md rounded-full text-cam-500 text-[10px] font-black uppercase tracking-[0.2em] mb-10 border border-white/10">
            <UserPlus className="w-4 h-4" /> Tham gia TayfBook ngay hôm nay
          </div>
          <h1 className="text-6xl font-black text-white leading-tight tracking-tight mb-8">
            Trở thành một phần của cộng đồng <span className="text-cam-500 italic">yêu tri thức.</span>
          </h1>
          <p className="text-xl text-slate-400 font-medium leading-relaxed mb-12">
            Đăng ký tài khoản để lưu lại những cuốn sách yêu thích, nhận thông báo về sách mới và nhiều ưu đãi
            hấp dẫn khác.
          </p>
        </div>
      </div>

      {/* Bên phải: Biểu mẫu đăng ký */}
      <div className="w-full lg:w-2/5 flex flex-col p-8 sm:p-16 lg:p-24 bg-white relative">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-[10px] font-black text-slate-400 uppercase tracking-widest hover:text-cam-500 transition-colors mb-12 group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" /> Quay lại trang chủ
        </Link>

        <div className="flex-1 flex flex-col justify-center">
          {success ? (
            <div className="text-center animate-fade-in-up">
              <div className="w-20 h-20 bg-green-50 text-green-500 rounded-full flex items-center justify-center mx-auto mb-8 shadow-lg shadow-green-500/10">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <h3 className="text-2xl font-black text-navy-900 mb-4">Đăng ký thành công!</h3>
              <p className="text-slate-500 font-medium mb-10 leading-relaxed">
                Chào mừng bạn đến với cộng đồng TayfBook. <br /> Đang chuyển hướng bạn đến trang đăng nhập...
              </p>
            </div>
          ) : (
            <>
              <div className="mb-10">
                <h2 className="text-4xl font-black text-navy-900 tracking-tight mb-4">Tạo tài khoản mới</h2>
                <p className="text-slate-400 font-bold uppercase tracking-widest text-[10px]">
                  Bắt đầu hành trình đọc sách chuyên nghiệp cùng TayfBook
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-5">
                  <div className="group relative">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-2 flex items-center gap-2 group-focus-within:text-cam-600 transition-colors">
                      <User className="w-3.5 h-3.5" /> Tên đăng nhập
                    </label>
                    <input
                      type="text"
                      required
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 text-sm font-bold text-navy-900 focus:border-cam-500 focus:ring-2 focus:ring-cam-500 outline-none shadow-sm transition-all"
                      placeholder="nguyenvana"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="group relative">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-2 flex items-center gap-2 group-focus-within:text-cam-600 transition-colors">
                        <Mail className="w-3.5 h-3.5" /> Email
                      </label>
                      <input
                        type="email"
                        required
                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-4 text-sm font-bold text-navy-900 focus:border-cam-500 focus:ring-2 focus:ring-cam-500 outline-none shadow-sm transition-all"
                        placeholder="vidu@tayfbook.vn"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                    </div>

                    <div className="group relative">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-2 flex items-center gap-2 group-focus-within:text-cam-600 transition-colors">
                        <Phone className="w-3.5 h-3.5" /> Số điện thoại
                      </label>
                      <input
                        type="tel"
                        required
                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-4 text-sm font-bold text-navy-900 focus:border-cam-500 focus:ring-2 focus:ring-cam-500 outline-none shadow-sm transition-all"
                        placeholder="0912345678 hoặc +84..."
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="group relative">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3 flex items-center gap-2 group-focus-within:text-cam-600 transition-colors">
                      <Lock className="w-3.5 h-3.5" /> Mật khẩu (tối thiểu 6 ký tự)
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 text-sm font-bold text-navy-900 focus:ring-2 focus:ring-cam-500 outline-none shadow-sm transition-all tracking-[0.2em]"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  </div>

                  <div className="group relative">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3 flex items-center gap-2 group-focus-within:text-cam-600 transition-colors">
                      <ShieldCheck className="w-3.5 h-3.5" /> Xác nhận mật khẩu
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 text-sm font-bold text-navy-900 focus:ring-2 focus:ring-cam-500 outline-none shadow-sm transition-all tracking-[0.2em]"
                      placeholder="••••••••"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                    />
                  </div>
                </div>

                {error && (
                  <div className="p-4 bg-red-50 text-red-500 text-[10px] font-black uppercase tracking-widest rounded-2xl border border-red-100 flex items-center gap-3">
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    {error}
                  </div>
                )}

                <div className="pt-4">
                  <button
                    type="submit"
                    disabled={checking}
                    className="w-full bg-navy-900 hover:bg-navy-800 text-white py-5 rounded-[2rem] font-black text-sm shadow-2xl shadow-navy-900/20 flex items-center justify-center gap-3 transition-all active:scale-[0.98] group disabled:opacity-60"
                  >
                    {checking ? 'Đang kiểm tra...' : 'Đăng ký tài khoản'}
                    <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </button>
                </div>
              </form>

              <div className="mt-10 text-center pt-8 border-t border-slate-50">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  Bạn đã có tài khoản?{' '}
                  <Link to="/login" className="text-cam-600 hover:text-cam-700 transition-colors ml-1">
                    Đăng nhập ngay
                  </Link>
                </p>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Modal xác thực OTP */}
      <Modal
        isOpen={isOtpModalOpen}
        onClose={() => setIsOtpModalOpen(false)}
        title={otpStep === 'choose' ? 'Chọn phương thức xác thực OTP' : 'Nhập mã xác thực OTP'}
      >
        {otpStep === 'choose' ? (
          <div className="space-y-4">
            <p className="text-sm text-slate-500 font-medium">
              Vui lòng chọn kênh nhận mã OTP gồm 6 chữ số để hoàn tất đăng ký tài khoản:
            </p>
            <button
              type="button"
              onClick={() => sendOtp('phone')}
              className="w-full flex items-center justify-between p-4 rounded-2xl border border-slate-200 hover:border-cam-500 hover:bg-cam-50/40 transition-all text-left group"
            >
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-cam-50 text-cam-600 rounded-xl">
                  <Phone className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-black text-navy-900">Gửi OTP về Số điện thoại</p>
                  <p className="text-xs text-slate-400 font-bold">{phone}</p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-cam-600" />
            </button>

            <button
              type="button"
              onClick={() => sendOtp('email')}
              className="w-full flex items-center justify-between p-4 rounded-2xl border border-slate-200 hover:border-cam-500 hover:bg-cam-50/40 transition-all text-left group"
            >
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-navy-50 text-navy-900 rounded-xl">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-black text-navy-900">Gửi OTP về Email</p>
                  <p className="text-xs text-slate-400 font-bold">{email}</p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-cam-600" />
            </button>
          </div>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-5">
            <p className="text-sm text-slate-500 font-medium">
              Mã OTP 6 số đã được gửi tới{' '}
              <span className="font-bold text-navy-900">{otpChannel === 'phone' ? phone : email}</span>.
            </p>

            {/* Hiển thị mã OTP mô phỏng rõ ràng để tiện trải nghiệm trong môi trường demo */}
            <div className="p-3 bg-cam-50 border border-cam-200 rounded-xl text-xs font-bold text-cam-800 flex items-center justify-between">
              <span>Mã OTP mô phỏng:</span>
              <span className="font-mono text-base font-black tracking-widest text-navy-900">
                {generatedOtp}
              </span>
            </div>

            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">
                Mã OTP (6 chữ số)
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
                onClick={() => sendOtp(otpChannel)}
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
                onClick={() => setOtpStep('choose')}
                className="px-4 py-2.5 text-sm font-bold text-slate-500 hover:text-navy-900"
              >
                Đổi kênh
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 bg-navy-900 text-white rounded-xl font-black text-sm hover:bg-navy-800 transition-all"
              >
                Xác nhận
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};

export default Register;
