import { Link } from 'react-router-dom';
import { BookX, ArrowLeft } from 'lucide-react';

const NotFound = () => {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center px-6 py-24 text-center animate-fade-in">
      <div className="w-24 h-24 bg-cam-50 text-cam-500 rounded-[2rem] flex items-center justify-center mb-8 shadow-sm">
        <BookX className="w-12 h-12" />
      </div>
      <p className="text-xs font-black uppercase tracking-[0.3em] text-cam-600 mb-3">Lỗi 404</p>
      <h1 className="text-4xl sm:text-5xl font-headline font-black text-navy-900 mb-4">
        Không tìm thấy trang này
      </h1>
      <p className="text-slate-500 max-w-md mb-10 leading-relaxed">
        Đường dẫn bạn truy cập không tồn tại hoặc đã được di chuyển. Hãy quay lại trang chủ để tiếp tục khám phá
        kho sách TayfBook.
      </p>
      <Link
        to="/"
        className="inline-flex items-center gap-3 px-8 py-4 bg-navy-900 text-white font-black rounded-2xl hover:bg-cam-500 transition-all shadow-xl"
      >
        <ArrowLeft className="w-5 h-5" /> Quay lại trang chủ
      </Link>
    </div>
  );
};

export default NotFound;
