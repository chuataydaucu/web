import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ShieldCheck, RefreshCw, FileText, ArrowLeft } from 'lucide-react';
import { api } from '../../services/api';

const POLICY_META = {
  return: {
    title: 'Chính sách đổi trả',
    field: 'returnPolicy',
    icon: RefreshCw,
    fallback:
      'Chúng tôi hỗ trợ đổi trả sách trong vòng 7 ngày kể từ khi nhận hàng nếu sản phẩm bị lỗi in ấn, hư hỏng do vận chuyển hoặc giao sai mẫu.',
  },
  warranty: {
    title: 'Chính sách bảo hành',
    field: 'warrantyPolicy',
    icon: ShieldCheck,
    fallback:
      'Tất cả sách tại TayfBook đều được cam kết chính hãng 100%, bảo hành đổi mới miễn phí nếu phát hiện lỗi từ nhà xuất bản.',
  },
  terms: {
    title: 'Điều khoản sử dụng',
    field: 'termsOfUse',
    icon: FileText,
    fallback:
      'Khi sử dụng website TayfBook, quý khách đồng ý tuân thủ các quy định về đặt hàng, thanh toán và bảo mật thông tin cá nhân của hệ thống.',
  },
};

const PolicyPage = () => {
  const { type = 'return' } = useParams();
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);

  const meta = POLICY_META[type] || POLICY_META.return;
  const Icon = meta.icon;

  useEffect(() => {
    window.scrollTo(0, 0);
    api
      .getSettings()
      .then((data) => setSettings(data))
      .catch((err) => console.error('Lỗi tải chính sách:', err))
      .finally(() => setLoading(false));
  }, [type]);

  const content = settings?.[meta.field]?.trim() || meta.fallback;

  return (
    <div className="min-h-screen bg-slate-50 py-16 px-6 animate-fade-in">
      <div className="max-w-4xl mx-auto">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-navy-900 mb-8 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Quay lại trang chủ
        </Link>

        <div className="bg-white rounded-[2.5rem] border border-slate-100 p-10 md:p-14 shadow-sm">
          <div className="flex items-center gap-4 mb-8 pb-6 border-b border-slate-100">
            <div className="p-4 bg-cam-50 text-cam-600 rounded-2xl">
              <Icon className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-3xl font-black text-navy-900 tracking-tight">{meta.title}</h1>
              <p className="text-sm text-slate-400 font-medium mt-1">{settings?.siteName || 'TayfBook'}</p>
            </div>
          </div>

          {loading ? (
            <div className="py-12 flex justify-center">
              <div className="w-8 h-8 border-4 border-cam-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : (
            <div className="space-y-4 text-slate-600 leading-relaxed text-base whitespace-pre-line">
              {content}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PolicyPage;
