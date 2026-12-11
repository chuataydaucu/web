import { useState, useEffect, useMemo } from 'react';
import {
  Search,
  Users,
  ShieldCheck,
  PlusCircle,
  Edit,
  Trash2,
  Shield,
  ChevronLeft,
  ChevronRight,
  User,
} from 'lucide-react';
import Modal from '../../components/ui/Modal';
import { api } from '../../services/api';
import { useToast } from '../../context/ToastContext';

const UserManage = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState({
    username: '',
    password: '',
    role: 'user',
    email: '',
    fullName: '',
    active: true,
  });
  const [userToDelete, setUserToDelete] = useState(null);
  const [error, setError] = useState('');
  const { addToast } = useToast();

  const fetchUsers = async () => {
    try {
      const data = await api.getUsers();
      setUsers(data);
    } catch (err) {
      console.error('Lỗi tải người dùng:', err);
      addToast('Không thể tải danh sách người dùng', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    api
      .getUsers()
      .then((data) => {
        if (active) setUsers(data);
      })
      .catch((err) => {
        console.error('Lỗi tải người dùng:', err);
        if (active) addToast('Không thể tải danh sách người dùng', 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [addToast]);

  const openAddModal = () => {
    setCurrentUser({ username: '', password: '', role: 'user', email: '', fullName: '', active: true });
    setError('');
    setIsModalOpen(true);
  };

  const openEditModal = (user) => {
    setCurrentUser({ ...user, newPassword: '' });
    setError('');
    setIsModalOpen(true);
  };

  const openDeleteModal = (user) => {
    setUserToDelete(user);
    setIsDeleteModalOpen(true);
  };

  const handleToggleActive = async (targetUser) => {
    if (targetUser.id === '1' && targetUser.username === 'admin') {
      addToast('Không thể khóa tài khoản Admin gốc', 'error');
      return;
    }
    const nextActive = targetUser.active === false;
    try {
      await api.patchUser(targetUser.id, { active: nextActive });
      setUsers((prev) =>
        prev.map((u) => (u.id === targetUser.id ? { ...u, active: nextActive } : u))
      );
      addToast(
        nextActive
          ? `Đã mở khóa tài khoản "${targetUser.username}"`
          : `Đã khóa tài khoản "${targetUser.username}"`,
        'info'
      );
    } catch {
      addToast('Lỗi khi cập nhật trạng thái tài khoản', 'error');
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!currentUser.username.trim()) {
      setError('Vui lòng điền tên đăng nhập.');
      return;
    }
    if (!currentUser.id && !currentUser.password) {
      setError('Vui lòng điền mật khẩu cho tài khoản mới.');
      return;
    }

    try {
      if (!currentUser.id) {
        const existing = await api.getUsers(`username=${encodeURIComponent(currentUser.username.trim())}`);
        if (existing.length > 0) {
          setError('Tên đăng nhập đã tồn tại trong hệ thống.');
          return;
        }
        await api.createUser({
          ...currentUser,
          username: currentUser.username.trim(),
          active: true,
          createdAt: new Date().toISOString(),
        });
        addToast('Tạo tài khoản mới thành công', 'success');
      } else {
        const { newPassword, ...rest } = currentUser;
        const payload = {
          ...rest,
          username: currentUser.username.trim(),
          password: newPassword?.trim() ? newPassword.trim() : currentUser.password,
        };
        await api.updateUser(currentUser.id, payload);
        addToast('Cập nhật tài khoản thành công', 'success');
      }

      setIsModalOpen(false);
      fetchUsers();
    } catch {
      setError('Lỗi khi lưu dữ liệu.');
    }
  };

  const handleDelete = async () => {
    if (!userToDelete) return;
    if (userToDelete.username === 'admin' && userToDelete.id === '1') {
      addToast('Không thể xóa tài khoản Admin gốc!', 'error');
      setIsDeleteModalOpen(false);
      return;
    }

    try {
      await api.deleteUser(userToDelete.id);
      setIsDeleteModalOpen(false);
      addToast(`Đã xóa tài khoản "${userToDelete.username}"`, 'info');
      fetchUsers();
    } catch (err) {
      console.error('Lỗi khi xóa:', err);
      addToast('Lỗi khi xóa tài khoản', 'error');
    }
  };

  const filteredUsers = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return users.filter((u) => {
      const matchSearch =
        !q ||
        u.username?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q) ||
        u.fullName?.toLowerCase().includes(q);
      const matchRole = roleFilter === 'all' || u.role === roleFilter;
      return matchSearch && matchRole;
    });
  }, [users, searchTerm, roleFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / itemsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * itemsPerPage;
  const paginatedUsers = filteredUsers.slice(startIndex, startIndex + itemsPerPage);
  const activeUsersCount = users.filter((u) => u.active !== false).length;

  return (
    <div className="space-y-8 animate-fade-in-up">
      {/* Tiêu đề */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-4xl font-black text-navy-900 tracking-tight mb-2">Quản lý người dùng</h1>
          <p className="text-slate-500 font-medium">
            Quản trị viên có thể quản lý tài khoản, phân quyền và trạng thái hoạt động trong TayfBook.
          </p>
        </div>
        <button
          onClick={openAddModal}
          className="bg-cam-500 hover:bg-cam-600 text-white px-7 py-3.5 rounded-2xl text-sm font-black shadow-lg shadow-cam-500/20 flex items-center gap-2.5 transition-all active:scale-95 shrink-0"
        >
          <PlusCircle className="w-5 h-5" /> Thêm người dùng mới
        </button>
      </div>

      {/* Thẻ tổng quan từ dữ liệu thật */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex items-center gap-6">
          <div className="w-16 h-16 bg-navy-50 text-navy-900 rounded-2xl flex items-center justify-center">
            <Users className="w-8 h-8" />
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">
              Tổng người dùng
            </p>
            <p className="text-2xl font-black text-navy-900 leading-none">{users.length}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex items-center gap-6">
          <div className="w-16 h-16 bg-cam-50 text-cam-500 rounded-2xl flex items-center justify-center">
            <ShieldCheck className="w-8 h-8" />
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">
              Quản trị viên
            </p>
            <p className="text-2xl font-black text-navy-900 leading-none">
              {users.filter((u) => u.role === 'admin').length}
            </p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex items-center gap-6">
          <div className="w-16 h-16 bg-green-50 text-green-500 rounded-2xl flex items-center justify-center">
            <User className="w-8 h-8" />
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">
              Đang hoạt động
            </p>
            <p className="text-2xl font-black text-navy-900 leading-none">{activeUsersCount}</p>
          </div>
        </div>
      </div>

      {/* Thanh tìm kiếm & lọc vai trò */}
      <div className="bg-white p-4 rounded-[2rem] border border-slate-100 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-1 min-w-[260px] items-center gap-4 bg-slate-50 rounded-2xl px-4 py-2.5">
          <Search className="w-5 h-5 text-slate-400" />
          <input
            type="text"
            placeholder="Tìm kiếm theo tên đăng nhập, họ tên, email..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            className="bg-transparent border-none focus:ring-0 outline-none text-sm font-bold text-navy-900 w-full placeholder:text-slate-400"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value);
            setCurrentPage(1);
          }}
          className="px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-navy-900 focus:border-cam-500 outline-none"
        >
          <option value="all">Tất cả vai trò</option>
          <option value="admin">Quản trị viên (Admin)</option>
          <option value="staff">Nhân viên bán hàng (Staff)</option>
          <option value="user">Người dùng (User)</option>
        </select>
      </div>

      {/* Bảng người dùng */}
      <div className="bg-white rounded-[2.5rem] border border-slate-100 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">
                <th className="px-8 py-5">Người dùng</th>
                <th className="px-8 py-5">Vai trò</th>
                <th className="px-8 py-5">Số điện thoại</th>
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
              ) : paginatedUsers.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-8 py-20 text-center text-slate-400 font-medium">
                    Không tìm thấy người dùng phù hợp.
                  </td>
                </tr>
              ) : (
                paginatedUsers.map((u) => {
                  const isRootAdmin = u.id === '1' && u.username === 'admin';
                  const isActive = u.active !== false;
                  return (
                    <tr key={u.id} className="hover:bg-slate-50/50 transition-colors group">
                      <td className="px-8 py-5">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center text-xs font-black border border-white shadow-sm ${
                              u.role === 'admin' ? 'bg-cam-500 text-white' : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {(u.username?.[0] || 'U').toUpperCase()}
                          </div>
                          <div className="flex flex-col">
                            <span className="text-sm font-black text-navy-900 leading-tight">
                              {u.username}
                            </span>
                            <span className="text-[10px] text-slate-400 font-bold">
                              {u.email || 'Chưa cập nhật email'}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-5">
                        <div
                          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider ${
                            u.role === 'admin'
                              ? 'bg-navy-900 text-cam-500'
                              : u.role === 'staff'
                              ? 'bg-blue-50 text-blue-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {u.role === 'admin' || u.role === 'staff' ? (
                            <Shield className="w-3 h-3" />
                          ) : (
                            <User className="w-3 h-3" />
                          )}
                          {u.role === 'admin'
                            ? 'Admin'
                            : u.role === 'staff'
                            ? 'Staff'
                            : 'User'}
                        </div>
                      </td>
                      <td className="px-8 py-5 text-sm font-bold text-slate-500">
                        {u.phone || 'Chưa cập nhật'}
                      </td>
                      <td className="px-8 py-5">
                        <button
                          type="button"
                          onClick={() => handleToggleActive(u)}
                          disabled={isRootAdmin}
                          title={isActive ? 'Đang hoạt động (Bấm để khóa)' : 'Đang bị khóa (Bấm để mở)'}
                          className={`w-11 h-6 rounded-full relative p-0.5 transition-colors disabled:opacity-40 ${
                            isActive ? 'bg-cam-500' : 'bg-slate-200'
                          }`}
                        >
                          <div
                            className={`w-5 h-5 bg-white rounded-full shadow-sm transition-transform ${
                              isActive ? 'translate-x-5' : 'translate-x-0'
                            }`}
                          ></div>
                        </button>
                      </td>
                      <td className="px-8 py-5">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => openEditModal(u)}
                            className="p-2 text-slate-400 hover:text-navy-900 hover:bg-white rounded-xl transition-all"
                            title="Sửa tài khoản"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => openDeleteModal(u)}
                            className="p-2 text-slate-400 hover:text-red-500 hover:bg-white rounded-xl transition-all disabled:opacity-20"
                            disabled={isRootAdmin}
                            title="Xóa tài khoản"
                          >
                            <Trash2 className="w-4 h-4" />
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
            {filteredUsers.length === 0
              ? 'Không có người dùng nào'
              : `Đang xem ${startIndex + 1} - ${Math.min(
                  startIndex + itemsPerPage,
                  filteredUsers.length
                )} trên tổng số ${filteredUsers.length} người dùng`}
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

      {/* Modal Thêm/Sửa */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={currentUser.id ? 'Cập nhật tài khoản' : 'Tạo người dùng mới'}
      >
        <form onSubmit={handleSave} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">
                Tên đăng nhập *
              </label>
              <input
                type="text"
                required
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold text-navy-900 focus:border-cam-500 focus:ring-2 focus:ring-cam-500 outline-none"
                value={currentUser.username}
                onChange={(e) => setCurrentUser({ ...currentUser, username: e.target.value })}
                disabled={currentUser.id === '1' && currentUser.username === 'admin'}
              />
            </div>
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">
                Vai trò *
              </label>
              <select
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold text-navy-900 focus:border-cam-500 focus:ring-2 focus:ring-cam-500 outline-none appearance-none"
                value={currentUser.role}
                onChange={(e) => setCurrentUser({ ...currentUser, role: e.target.value })}
                disabled={currentUser.id === '1' && currentUser.username === 'admin'}
              >
                <option value="user">Người dùng (User)</option>
                <option value="staff">Nhân viên bán hàng (Staff)</option>
                <option value="admin">Quản trị viên (Admin)</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">
              Email
            </label>
            <input
              type="email"
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold text-navy-900 focus:border-cam-500 focus:ring-2 focus:ring-cam-500 outline-none"
              value={currentUser.email || ''}
              onChange={(e) => setCurrentUser({ ...currentUser, email: e.target.value })}
              placeholder="example@tayfbook.com"
            />
          </div>
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">
              {currentUser.id ? 'Mật khẩu mới (để trống nếu không đổi)' : 'Mật khẩu *'}
            </label>
            <input
              type="password"
              required={!currentUser.id}
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold text-navy-900 focus:border-cam-500 focus:ring-2 focus:ring-cam-500 outline-none font-mono"
              value={currentUser.id ? currentUser.newPassword || '' : currentUser.password}
              onChange={(e) =>
                setCurrentUser(
                  currentUser.id
                    ? { ...currentUser, newPassword: e.target.value }
                    : { ...currentUser, password: e.target.value }
                )
              }
              placeholder="••••••••"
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
              className="px-8 py-3 bg-navy-900 text-white rounded-2xl font-black shadow-lg shadow-navy-900/20 hover:bg-navy-800"
            >
              {currentUser.id ? 'Cập nhật' : 'Tạo tài khoản'}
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
          <p className="text-slate-600 font-medium mb-8">
            Bạn có chắc chắn muốn xóa tài khoản <br />
            <span className="font-black text-navy-900 text-lg">&ldquo;{userToDelete?.username}&rdquo;</span>{' '}
            không?
          </p>
          <div className="flex justify-center gap-3">
            <button
              onClick={() => setIsDeleteModalOpen(false)}
              className="px-6 py-3 text-sm font-bold text-slate-500 hover:text-navy-900"
            >
              Hủy
            </button>
            <button
              onClick={handleDelete}
              className="px-8 py-3 bg-red-600 text-white rounded-2xl font-black shadow-lg shadow-red-600/20 hover:bg-red-700"
            >
              Đồng ý xóa
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default UserManage;
