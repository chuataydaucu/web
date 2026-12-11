import { useState, useEffect, useMemo } from 'react';
import {
  Edit,
  Trash2,
  FolderTree,
  BookCopy,
  Eye,
  ChevronLeft,
  ChevronRight,
  PlusCircle,
} from 'lucide-react';
import Modal from '../../components/ui/Modal';
import { api } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';

const CategoryManage = () => {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [currentCategory, setCurrentCategory] = useState({ name: '' });
  const [categoryToDelete, setCategoryToDelete] = useState(null);
  const [error, setError] = useState('');
  const { addToast } = useToast();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const fetchData = async () => {
    try {
      const [catData, prodData] = await Promise.all([api.getCategories(), api.getProducts()]);
      setCategories(catData);
      setProducts(prodData);
    } catch (err) {
      console.error('Lỗi tải danh mục:', err);
      addToast('Không thể tải danh mục sách', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([api.getCategories(), api.getProducts()])
      .then(([catData, prodData]) => {
        if (!active) return;
        setCategories(catData);
        setProducts(prodData);
      })
      .catch((err) => {
        console.error('Lỗi tải danh mục:', err);
        if (active) addToast('Không thể tải danh mục sách', 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [addToast]);

  // Đếm số lượng sách thực tế thuộc mỗi danh mục
  const productCountByCat = useMemo(() => {
    const counts = {};
    categories.forEach((c) => {
      counts[c.id] = products.filter((p) => {
        const ids = p.categoryIds || (p.categoryId ? [p.categoryId] : []);
        return ids.includes(c.id);
      }).length;
    });
    return counts;
  }, [categories, products]);

  const activeCategoryCount = useMemo(
    () => categories.filter((c) => (productCountByCat[c.id] || 0) > 0).length,
    [categories, productCountByCat]
  );

  const openAddModal = () => {
    setCurrentCategory({ name: '' });
    setError('');
    setIsModalOpen(true);
  };

  const openEditModal = (category) => {
    setCurrentCategory(category);
    setError('');
    setIsModalOpen(true);
  };

  const openDeleteModal = (category) => {
    setCategoryToDelete(category);
    setIsDeleteModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const trimmedName = currentCategory.name.trim();
    if (!trimmedName) {
      setError('Tên danh mục không được để trống.');
      return;
    }

    try {
      if (currentCategory.id) {
        await api.updateCategory(currentCategory.id, {
          ...currentCategory,
          name: trimmedName,
        });
        addToast('Cập nhật danh mục thành công', 'success');
      } else {
        await api.createCategory({
          name: trimmedName,
          createdAt: new Date().toISOString(),
        });
        addToast('Thêm danh mục mới thành công', 'success');
      }
      setIsModalOpen(false);
      fetchData();
    } catch {
      setError('Lỗi khi lưu dữ liệu.');
    }
  };

  const handleDelete = async () => {
    if (!categoryToDelete || !isAdmin) return;
    try {
      await api.deleteCategory(categoryToDelete.id);
      setIsDeleteModalOpen(false);
      addToast(`Đã xóa danh mục "${categoryToDelete.name}"`, 'info');
      fetchData();
    } catch (err) {
      console.error('Lỗi khi xóa:', err);
      addToast('Lỗi khi xóa danh mục', 'error');
    }
  };

  const totalPages = Math.max(1, Math.ceil(categories.length / itemsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * itemsPerPage;
  const paginatedCategories = categories.slice(startIndex, startIndex + itemsPerPage);
  const deleteCatBookCount = categoryToDelete ? productCountByCat[categoryToDelete.id] || 0 : 0;

  return (
    <div className="space-y-8 animate-fade-in-up">
      {/* Tiêu đề */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-4xl font-black text-navy-900 tracking-tight mb-2">Quản lý danh mục</h1>
          <p className="text-slate-500 font-medium">
            Tổ chức và quản lý các phân loại sách trong hệ thống TayfBook.
          </p>
        </div>
        <button
          onClick={openAddModal}
          className="bg-cam-500 hover:bg-cam-600 text-white px-7 py-3.5 rounded-2xl text-sm font-black shadow-lg shadow-cam-500/20 flex items-center gap-2.5 transition-all active:scale-95 shrink-0"
        >
          <PlusCircle className="w-5 h-5" /> Thêm danh mục mới
        </button>
      </div>

      {/* Thẻ tổng quan từ dữ liệu thật */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex items-center gap-6">
          <div className="w-16 h-16 bg-cam-50 text-cam-500 rounded-2xl flex items-center justify-center">
            <FolderTree className="w-8 h-8" />
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">
              Tổng danh mục
            </p>
            <p className="text-2xl font-black text-navy-900 leading-none">{categories.length}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex items-center gap-6">
          <div className="w-16 h-16 bg-navy-50 text-navy-900 rounded-2xl flex items-center justify-center">
            <BookCopy className="w-8 h-8" />
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">
              Tổng sách trong hệ thống
            </p>
            <p className="text-2xl font-black text-navy-900 leading-none">{products.length}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex items-center gap-6">
          <div className="w-16 h-16 bg-green-50 text-green-500 rounded-2xl flex items-center justify-center">
            <Eye className="w-8 h-8" />
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">
              Danh mục đang có sách
            </p>
            <p className="text-2xl font-black text-navy-900 leading-none">{activeCategoryCount}</p>
          </div>
        </div>
      </div>

      {/* Bảng danh mục */}
      <div className="bg-white rounded-[2.5rem] border border-slate-100 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">
                <th className="px-8 py-5">Tên danh mục</th>
                <th className="px-8 py-5">Số lượng sách</th>
                <th className="px-8 py-5">Ngày tạo</th>
                <th className="px-8 py-5">Trạng thái</th>
                <th className="px-8 py-5 text-center">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading ? (
                <tr>
                  <td colSpan="5" className="px-8 py-20 text-center text-slate-400 font-medium">
                    Đang tải dữ liệu...
                  </td>
                </tr>
              ) : paginatedCategories.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-8 py-20 text-center text-slate-400 font-medium">
                    Chưa có danh mục nào.
                  </td>
                </tr>
              ) : (
                paginatedCategories.map((cat, i) => {
                  const bookCount = productCountByCat[cat.id] || 0;
                  return (
                    <tr key={cat.id} className="hover:bg-slate-50/50 transition-colors group">
                      <td className="px-8 py-5">
                        <div className="flex items-center gap-4">
                          <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center text-navy-900 ${
                              i % 2 === 0 ? 'bg-navy-50' : 'bg-cam-50 text-cam-500'
                            }`}
                          >
                            <FolderTree className="w-5 h-5" />
                          </div>
                          <span className="text-sm font-black text-navy-900">{cat.name}</span>
                        </div>
                      </td>
                      <td className="px-8 py-5 text-sm font-bold text-slate-600">{bookCount} cuốn</td>
                      <td className="px-8 py-5 text-sm font-bold text-slate-500">
                        {cat.createdAt ? new Date(cat.createdAt).toLocaleDateString('vi-VN') : 'Mặc định'}
                      </td>
                      <td className="px-8 py-5">
                        <span
                          className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider ${
                            bookCount > 0 ? 'bg-green-100 text-green-600' : 'bg-slate-100 text-slate-400'
                          }`}
                        >
                          {bookCount > 0 ? 'Đang hiển thị' : 'Chưa có sách'}
                        </span>
                      </td>
                      <td className="px-8 py-5">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => openEditModal(cat)}
                            className="p-2 text-slate-400 hover:text-navy-900 hover:bg-white rounded-xl transition-all"
                            title="Sửa danh mục"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          {isAdmin && (
                            <button
                              onClick={() => openDeleteModal(cat)}
                              className="p-2 text-slate-400 hover:text-red-500 hover:bg-white rounded-xl transition-all"
                              title="Xóa danh mục"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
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
            {categories.length === 0
              ? 'Chưa có danh mục'
              : `Hiển thị ${startIndex + 1} - ${Math.min(
                  startIndex + itemsPerPage,
                  categories.length
                )} trong tổng số ${categories.length} danh mục`}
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
                    ? 'bg-cam-500 text-white font-black shadow-lg shadow-cam-500/20'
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

      {/* Modal Thêm/Sửa */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={currentCategory.id ? 'Sửa danh mục' : 'Thêm danh mục mới'}
      >
        <form onSubmit={handleSave} className="space-y-6">
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">
              Tên danh mục *
            </label>
            <input
              type="text"
              required
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold text-navy-900 focus:border-cam-500 focus:ring-2 focus:ring-cam-500 transition-all outline-none"
              value={currentCategory.name}
              onChange={(e) => setCurrentCategory({ ...currentCategory, name: e.target.value })}
              placeholder="VD: Văn học cổ điển"
            />
          </div>
          {error && (
            <div className="p-3 bg-red-50 text-red-500 text-xs font-bold rounded-xl border border-red-100">
              {error}
            </div>
          )}
          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-6 py-3 text-sm font-bold text-slate-500 hover:text-navy-900"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-8 py-3 bg-navy-900 text-white rounded-2xl font-black shadow-lg shadow-navy-900/20 hover:bg-navy-800 transition-all"
            >
              {currentCategory.id ? 'Cập nhật' : 'Lưu danh mục'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Xác nhận xóa */}
      <Modal isOpen={isDeleteModalOpen} onClose={() => setIsDeleteModalOpen(false)} title="Xác nhận xóa">
        <div className="text-center p-4">
          <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg shadow-red-500/10">
            <Trash2 className="w-8 h-8" />
          </div>
          <p className="text-slate-600 font-medium mb-4">
            Bạn có chắc chắn muốn xóa danh mục <br />
            <span className="font-black text-navy-900 leading-relaxed text-lg">
              &ldquo;{categoryToDelete?.name}&rdquo;
            </span>{' '}
            không?
          </p>
          {deleteCatBookCount > 0 && (
            <p className="text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-3 mb-6">
              Cảnh báo: Hiện có {deleteCatBookCount} cuốn sách đang thuộc danh mục này.
            </p>
          )}
          <div className="flex justify-center gap-3">
            <button
              onClick={() => setIsDeleteModalOpen(false)}
              className="px-6 py-3 text-sm font-bold text-slate-500 hover:text-navy-900"
            >
              Hủy
            </button>
            <button
              onClick={handleDelete}
              className="px-8 py-3 bg-red-600 text-white rounded-2xl font-black shadow-lg shadow-red-600/20 hover:bg-red-700 transition-all"
            >
              Đồng ý xóa
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default CategoryManage;
