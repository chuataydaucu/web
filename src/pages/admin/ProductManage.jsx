import { useState, useEffect } from 'react';
import {
  Plus,
  PlusCircle,
  Edit,
  Trash2,
  Search,
  BookOpen,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import Modal from '../../components/ui/Modal';
import { formatCurrency } from '../../utils/formatCurrency';
import { api } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';

const ProductManage = () => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalTab, setModalTab] = useState('general');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sortOrder, setSortOrder] = useState('default');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [currentProduct, setCurrentProduct] = useState({ name: '', price: '', categoryIds: [], image: '', description: '', author: '', publishedYear: '', stock: 0 });
  const [productToDelete, setProductToDelete] = useState(null);
  const [error, setError] = useState('');
  const { addToast } = useToast();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const fetchData = async () => {
    try {
      const [productsData, categoriesData] = await Promise.all([
        api.getProducts(),
        api.getCategories(),
      ]);
      setProducts(productsData);
      setCategories(categoriesData);
    } catch (err) {
      console.error('Lỗi tải dữ liệu:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([api.getProducts(), api.getCategories()])
      .then(([productsData, categoriesData]) => {
        if (!active) return;
        setProducts(productsData);
        setCategories(categoriesData);
      })
      .catch((err) => {
        console.error('Lỗi tải dữ liệu:', err);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const openAddModal = () => {
    setCurrentProduct({ name: '', price: '', oldPrice: '', discountPercentage: '', categoryIds: [], image: '', images: [], description: '', author: '', publishedYear: '', isbn: '', publisher: '', weight: '', dimensions: '', stock: 0 });
    setModalTab('general');
    setError('');
    setIsModalOpen(true);
  };

  const openEditModal = (product) => {
    const safeProduct = { ...product };
    if (safeProduct.categoryId && !safeProduct.categoryIds) {
      safeProduct.categoryIds = [safeProduct.categoryId];
    } else if (!safeProduct.categoryIds) {
      safeProduct.categoryIds = [];
    }
    
    setCurrentProduct(safeProduct);
    setError('');
    setIsModalOpen(true);
  };

  const openDeleteModal = (product) => {
    setProductToDelete(product);
    setIsDeleteModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!currentProduct.name || !currentProduct.price || currentProduct.categoryIds.length === 0) {
      setError('Vui lòng điền các trường bắt buộc (Tên, Giá) và chọn ít nhất 1 danh mục.');
      return;
    }
    
    const cleanImages = (currentProduct.images || []).filter(img => img && img.trim() !== '');
    const mainImage = currentProduct.image?.trim() || cleanImages[0] || '';
    const finalImages = cleanImages.length > 0 ? cleanImages : (mainImage ? [mainImage] : []);

    const payload = {
      ...currentProduct,
      price: Number(currentProduct.price),
      oldPrice: Number(currentProduct.oldPrice || 0),
      discountPercentage: Number(currentProduct.discountPercentage || 0),
      stock: Number(currentProduct.stock || 0),
      image: mainImage,
      images: finalImages
    };
    delete payload.categoryId;

    try {
      if (currentProduct.id) {
        await api.updateProduct(currentProduct.id, payload);
        addToast('Cập nhật sách thành công', 'success');
      } else {
        await api.createProduct(payload);
        addToast('Thêm sách mới thành công', 'success');
      }
      setIsModalOpen(false);
      fetchData();
    } catch {
      setError('Lỗi khi lưu dữ liệu.');
    }
  };

  const handleDelete = async () => {
    if (!productToDelete || !isAdmin) return;
    try {
      await api.deleteProduct(productToDelete.id);
      setIsDeleteModalOpen(false);
      addToast(`Đã xóa sách "${productToDelete.name}"`, 'info');
      fetchData();
    } catch (err) {
      console.error('Lỗi khi xóa:', err);
    }
  };

  const getCategoryNames = (product) => {
    let ids = product.categoryIds || [];
    if (product.categoryId && ids.length === 0) ids = [product.categoryId];
    if (ids.length === 0) return [];
    
    return ids.map(id => {
      const cat = categories.find(c => c.id === id);
      return cat ? cat.name : 'Unknown';
    });
  };

  const filteredProducts = products
    .filter(p => {
      const q = searchTerm.trim().toLowerCase();
      const matchesSearch = !q || p.name?.toLowerCase().includes(q) || p.author?.toLowerCase().includes(q);
      const ids = p.categoryIds || (p.categoryId ? [p.categoryId] : []);
      const matchesCategory = selectedCategory === 'all' || ids.includes(selectedCategory);
      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => {
      if (sortOrder === 'price_desc') return Number(b.price) - Number(a.price);
      if (sortOrder === 'price_asc') return Number(a.price) - Number(b.price);
      return 0;
    });

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / itemsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * itemsPerPage;
  const paginatedProducts = filteredProducts.slice(startIndex, startIndex + itemsPerPage);

  return (
    <div className="space-y-8 animate-fade-in-up">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-4xl font-black text-navy-900 tracking-tight mb-2">Quản lý sản phẩm</h1>
          <p className="text-slate-500 font-medium">Duyệt và quản lý toàn bộ kho sách hiện có trong hệ thống TayfBook.</p>
        </div>
        <button
          onClick={openAddModal}
          className="bg-cam-500 hover:bg-cam-600 text-white px-7 py-3.5 rounded-2xl text-sm font-black shadow-lg shadow-cam-500/20 flex items-center gap-2.5 transition-all active:scale-95 shrink-0"
        >
          <PlusCircle className="w-5 h-5" /> Thêm sản phẩm mới
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex items-center gap-6">
          <div className="w-16 h-16 bg-navy-50 rounded-2xl flex items-center justify-center text-navy-900">
            <BookOpen className="w-8 h-8" />
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Tổng số sách</p>
            <p className="text-2xl font-black text-navy-900 leading-none">{products.length.toLocaleString('vi-VN')}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex items-center gap-6">
          <div className="w-16 h-16 bg-cam-50 rounded-2xl flex items-center justify-center text-cam-500">
            <AlertTriangle className="w-8 h-8" />
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Sắp hết hàng</p>
            <p className="text-2xl font-black text-navy-900 leading-none">
              {products.filter(p => (p.stock || 0) < 10).length}
            </p>
          </div>
        </div>
      </div>

      {/* Filters & Actions */}
      <div className="bg-white p-4 rounded-[2rem] border border-slate-100 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
          <div className="relative flex-1 max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Tìm theo tên sách, tác giả..."
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm font-bold text-navy-900 focus:border-cam-500 outline-none"
            />
          </div>
          <select
            value={selectedCategory}
            onChange={(e) => { setSelectedCategory(e.target.value); setCurrentPage(1); }}
            className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-bold text-navy-900 focus:border-cam-500 outline-none"
          >
            <option value="all">Tất cả thể loại</option>
            {categories.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <select
            value={sortOrder}
            onChange={(e) => { setSortOrder(e.target.value); setCurrentPage(1); }}
            className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-bold text-navy-900 focus:border-cam-500 outline-none"
          >
            <option value="default">Mặc định</option>
            <option value="price_desc">Giá: Cao đến thấp</option>
            <option value="price_asc">Giá: Thấp đến cao</option>
          </select>
        </div>
      </div>

      {/* Products Table */}
      <div className="bg-white rounded-[2.5rem] border border-slate-100 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">
                <th className="px-8 py-5">ID</th>
                <th className="px-8 py-5">Hình ảnh</th>
                <th className="px-8 py-5">Tên sách</th>
                <th className="px-8 py-5">Tác giả</th>
                <th className="px-8 py-5">Thể loại</th>
                <th className="px-8 py-5">Giá</th>
                <th className="px-8 py-5">Kho</th>
                <th className="px-8 py-5 text-center">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading ? (
                <tr><td colSpan="8" className="px-8 py-20 text-center text-slate-400 font-medium">Đang tải dữ liệu...</td></tr>
              ) : products.length === 0 ? (
                <tr><td colSpan="8" className="px-8 py-20 text-center text-slate-400 font-medium">Chưa có sản phẩm nào.</td></tr>
              ) : paginatedProducts.map((product) => (
                <tr key={product.id} className="hover:bg-slate-50/50 transition-colors group">
                  <td className="px-8 py-5 font-bold text-slate-400 text-xs">#TB-{product.id.toString().padStart(4, '0')}</td>
                  <td className="px-8 py-5">
                    <div className="w-12 h-16 bg-slate-100 rounded-lg overflow-hidden border border-slate-100 shadow-sm group-hover:shadow-md transition-shadow">
                      <img src={product.image || 'https://via.placeholder.com/100x150'} alt="" className="w-full h-full object-cover" />
                    </div>
                  </td>
                  <td className="px-8 py-5">
                    <div className="flex flex-col">
                      <span className="text-sm font-black text-navy-900 leading-tight mb-1">{product.name}</span>
                      <span className="text-[10px] text-slate-400 font-bold">ISBN: {product.isbn || '978-3-16-148410-0'}</span>
                    </div>
                  </td>
                  <td className="px-8 py-5 text-sm font-bold text-slate-600">{product.author || 'Chưa cập nhật'}</td>
                  <td className="px-8 py-5">
                    <div className="flex flex-wrap gap-1">
                      {getCategoryNames(product).map((name, i) => (
                        <span key={i} className="px-2 py-1 bg-navy-50 text-navy-600 rounded-lg text-[10px] font-black uppercase tracking-wider">
                          {name}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-8 py-5 text-sm font-black text-cam-600">{formatCurrency(product.price)}</td>
                  <td className="px-8 py-5">
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${product.stock > 10 ? 'bg-green-500 shadow-lg shadow-green-500/50' : product.stock > 0 ? 'bg-cam-500 shadow-lg shadow-cam-500/50' : 'bg-red-500 shadow-lg shadow-red-500/50'}`}></div>
                      <span className="text-sm font-bold text-slate-700">{product.stock || 0}</span>
                    </div>
                  </td>
                  <td className="px-8 py-5">
                    <div className="flex items-center justify-center gap-1">
                      <button 
                        onClick={() => openEditModal(product)}
                        className="p-2 text-slate-400 hover:text-navy-900 hover:bg-white rounded-xl transition-all"
                        title="Sửa sản phẩm"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      {isAdmin && (
                        <button 
                          onClick={() => openDeleteModal(product)}
                          className="p-2 text-slate-400 hover:text-red-500 hover:bg-white rounded-xl transition-all"
                          title="Xóa sản phẩm"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-8 py-6 border-t border-slate-50 flex flex-col sm:flex-row justify-between items-center gap-4 bg-slate-50/30">
          <p className="text-xs font-bold text-slate-400">
            {filteredProducts.length === 0
              ? 'Không có cuốn sách nào phù hợp'
              : `Đang hiển thị ${startIndex + 1}-${Math.min(startIndex + itemsPerPage, filteredProducts.length)} trên tổng số ${filteredProducts.length} cuốn sách`}
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={safePage === 1}
              className="p-2 text-slate-400 hover:text-navy-900 hover:bg-white rounded-xl transition-all border border-transparent hover:border-slate-100 disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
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
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={safePage === totalPages}
              className="p-2 text-slate-400 hover:text-navy-900 hover:bg-white rounded-xl transition-all border border-transparent hover:border-slate-100 disabled:opacity-40"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Add/Edit Modal */}
      <Modal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)}
        title={currentProduct.id ? "Sửa thông tin sách" : "Thêm sách mới"}
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSave} className="space-y-5">
          {/* Tabs */}
          <div className="flex gap-2 border-b border-slate-100 pb-3">
            {[
              { id: 'general', label: 'Thông tin chung' },
              { id: 'images', label: 'Hình ảnh' },
              { id: 'specs', label: 'Thông số kỹ thuật' }
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setModalTab(tab.id)}
                className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${
                  modalTab === tab.id
                    ? 'bg-navy-900 text-white shadow-sm'
                    : 'bg-slate-50 text-slate-500 hover:bg-slate-100 hover:text-navy-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {modalTab === 'general' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Tên sách *</label>
                  <input type="text" required className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold text-navy-900 focus:border-cam-500 focus:ring-2 focus:ring-cam-500 transition-all outline-none"
                    value={currentProduct.name} onChange={(e) => setCurrentProduct({...currentProduct, name: e.target.value})} />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Tác giả</label>
                  <input type="text" className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold text-navy-900 focus:border-cam-500 focus:ring-2 focus:ring-cam-500 transition-all outline-none"
                    value={currentProduct.author || ''} onChange={(e) => setCurrentProduct({...currentProduct, author: e.target.value})} placeholder="VD: Nam Cao" />
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Giá bán (VND) *</label>
                  <input type="number" required min="0" className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold text-navy-900 focus:border-cam-500 focus:ring-2 focus:ring-cam-500 transition-all outline-none"
                    value={currentProduct.price} onChange={(e) => setCurrentProduct({...currentProduct, price: e.target.value})} />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Giá gốc (VND)</label>
                  <input type="number" min="0" className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold text-navy-900 focus:border-cam-500 focus:ring-2 focus:ring-cam-500 transition-all outline-none"
                    value={currentProduct.oldPrice || ''} onChange={(e) => setCurrentProduct({...currentProduct, oldPrice: e.target.value})} placeholder="0" />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Giảm giá (%)</label>
                  <input type="number" min="0" max="100" className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold text-navy-900 focus:border-cam-500 focus:ring-2 focus:ring-cam-500 transition-all outline-none"
                    value={currentProduct.discountPercentage || ''} onChange={(e) => setCurrentProduct({...currentProduct, discountPercentage: e.target.value})} placeholder="0" />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Số lượng kho</label>
                  <input type="number" min="0" className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold text-navy-900 focus:border-cam-500 focus:ring-2 focus:ring-cam-500 transition-all outline-none"
                    value={currentProduct.stock} onChange={(e) => setCurrentProduct({...currentProduct, stock: e.target.value})} />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Danh mục *</label>
                <div className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 max-h-36 overflow-y-auto grid grid-cols-2 gap-2 custom-scrollbar">
                  {categories.map(c => (
                    <label key={c.id} className="flex items-center gap-3 cursor-pointer group">
                      <div className={`w-5 h-5 rounded-lg border-2 flex items-center justify-center transition-all ${currentProduct.categoryIds?.includes(c.id) ? 'bg-cam-500 border-cam-500' : 'bg-white border-slate-200 group-hover:border-cam-200'}`}>
                        {currentProduct.categoryIds?.includes(c.id) && <div className="w-2 h-2 bg-white rounded-full"></div>}
                      </div>
                      <input 
                        type="checkbox" 
                        className="hidden"
                        checked={currentProduct.categoryIds?.includes(c.id) || false}
                        onChange={(e) => {
                          const newIds = e.target.checked 
                            ? [...(currentProduct.categoryIds || []), c.id]
                            : (currentProduct.categoryIds || []).filter(id => id !== c.id);
                          setCurrentProduct({...currentProduct, categoryIds: newIds});
                        }}
                      />
                      <span className="text-sm font-bold text-slate-600 group-hover:text-navy-900 transition-colors">{c.name}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Mô tả sản phẩm</label>
                <textarea className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold text-navy-900 focus:border-cam-500 focus:ring-2 focus:ring-cam-500 transition-all outline-none" rows="3"
                  value={currentProduct.description} onChange={(e) => setCurrentProduct({...currentProduct, description: e.target.value})}></textarea>
              </div>
            </div>
          )}

          {modalTab === 'images' && (
            <div className="space-y-4">
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">URL Hình ảnh chính</label>
                <input type="url" className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold text-navy-900 focus:border-cam-500 focus:ring-2 focus:ring-cam-500 transition-all outline-none"
                  value={currentProduct.image || ''} onChange={(e) => setCurrentProduct({...currentProduct, image: e.target.value})} placeholder="https://..." />
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">Thư viện ảnh phụ ({(currentProduct.images || []).length})</label>
                  <button
                    type="button"
                    onClick={() => setCurrentProduct({
                      ...currentProduct,
                      images: [...(currentProduct.images || (currentProduct.image ? [currentProduct.image] : [])), '']
                    })}
                    className="text-xs font-bold text-cam-600 hover:text-cam-700 flex items-center gap-1"
                  >
                    <Plus className="w-4 h-4" /> Thêm ảnh
                  </button>
                </div>

                <div className="space-y-2 max-h-60 overflow-y-auto pr-1 custom-scrollbar">
                  {(currentProduct.images || []).map((imgUrl, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="url"
                        className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold text-navy-900 focus:border-cam-500 outline-none"
                        placeholder={`URL ảnh ${idx + 1}...`}
                        value={imgUrl}
                        onChange={(e) => {
                          const next = [...(currentProduct.images || [])];
                          next[idx] = e.target.value;
                          setCurrentProduct({...currentProduct, images: next});
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const next = (currentProduct.images || []).filter((_, i) => i !== idx);
                          setCurrentProduct({...currentProduct, images: next});
                        }}
                        className="p-2 text-red-500 hover:bg-red-50 rounded-xl transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                  {(!currentProduct.images || currentProduct.images.length === 0) && (
                    <p className="text-xs text-slate-400 italic py-2">Chưa có ảnh phụ. Nhấn "+ Thêm ảnh" để bổ sung.</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {modalTab === 'specs' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                { label: 'Mã hàng (ISBN)', key: 'isbn', placeholder: 'VD: 978-604-2-...' },
                { label: 'Nhà xuất bản', key: 'publisher', placeholder: 'VD: NXB Kim Đồng' },
                { label: 'Năm xuất bản', key: 'publishedYear', placeholder: 'VD: 2024' },
                { label: 'Trọng lượng', key: 'weight', placeholder: 'VD: 350g' },
                { label: 'Kích thước', key: 'dimensions', placeholder: 'VD: 14 x 20.5 cm' }
              ].map(spec => (
                <div key={spec.key}>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">{spec.label}</label>
                  <input
                    type="text"
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold text-navy-900 focus:border-cam-500 focus:ring-2 focus:ring-cam-500 transition-all outline-none"
                    placeholder={spec.placeholder}
                    value={currentProduct[spec.key] || ''}
                    onChange={(e) => setCurrentProduct({...currentProduct, [spec.key]: e.target.value})}
                  />
                </div>
              ))}
            </div>
          )}

          {error && <div className="p-3 bg-red-50 text-red-500 text-xs font-bold rounded-xl border border-red-100">{error}</div>}

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <button type="button" onClick={() => setIsModalOpen(false)} className="px-6 py-3 text-sm font-bold text-slate-500 hover:text-navy-900 transition-colors">Hủy</button>
            <button type="submit" className="px-8 py-3 bg-navy-900 text-white rounded-2xl font-black shadow-lg shadow-navy-900/20 hover:bg-navy-800 transition-all">
              {currentProduct.id ? "Cập nhật" : "Lưu sách mới"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal isOpen={isDeleteModalOpen} onClose={() => setIsDeleteModalOpen(false)} title="Xác nhận xóa">
        <div className="text-center p-4">
          <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg shadow-red-500/10">
            <Trash2 className="w-8 h-8" />
          </div>
          <p className="text-slate-600 font-medium mb-8">Bạn có chắc chắn muốn xóa cuốn sách <br/><span className="font-black text-navy-900 leading-relaxed text-lg">"{productToDelete?.name}"</span> không?</p>
          <div className="flex justify-center gap-3">
            <button onClick={() => setIsDeleteModalOpen(false)} className="px-6 py-3 text-sm font-bold text-slate-500 hover:text-navy-900">Hủy</button>
            <button onClick={handleDelete} className="px-8 py-3 bg-red-600 text-white rounded-2xl font-black shadow-lg shadow-red-600/20 hover:bg-red-700 transition-all">Đồng ý xóa</button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default ProductManage;
