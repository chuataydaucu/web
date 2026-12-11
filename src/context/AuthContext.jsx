import { createContext, useState, useContext, useEffect } from 'react';
import { getFromLS, saveToLS, removeFromLS } from '../utils/localStorage';
import { useToast } from './ToastContext';
import { api } from '../services/api';

const AuthContext = createContext();

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);

// Loại bỏ mật khẩu trước khi lưu thông tin người dùng vào state và localStorage
const sanitizeUser = (rawUser) => {
  if (!rawUser) return null;
  const safeUser = { ...rawUser };
  delete safeUser.password;
  return safeUser;
};

export const AuthProvider = ({ children }) => {
  const [user, setUserState] = useState(() => sanitizeUser(getFromLS('tayfbook_user', null)));
  const { addToast } = useToast();

  const setUser = (nextUser) => {
    setUserState(sanitizeUser(nextUser));
  };

  useEffect(() => {
    if (user) {
      saveToLS('tayfbook_user', sanitizeUser(user));
    } else {
      removeFromLS('tayfbook_user');
    }
  }, [user]);

  const login = async (identifier, password) => {
    try {
      const users = await api.getUsers();
      const trimmedId = String(identifier).trim();

      const matchedUser = users.find(
        (u) =>
          (u.username === trimmedId || u.email === trimmedId || u.phone === trimmedId) &&
          String(u.password) === String(password)
      );

      if (!matchedUser) {
        return { success: false, message: 'Sai thông tin đăng nhập hoặc mật khẩu' };
      }

      if (matchedUser.active === false) {
        return { success: false, message: 'Tài khoản của bạn hiện đang bị khóa. Vui lòng liên hệ quản trị viên.' };
      }

      const safeUser = sanitizeUser(matchedUser);
      setUser(safeUser);
      return { success: true, user: safeUser };
    } catch (error) {
      console.error('Lỗi đăng nhập:', error);
      return { success: false, message: 'Lỗi kết nối máy chủ' };
    }
  };

  // Kiểm tra trùng lặp username, email hoặc số điện thoại trước khi đăng ký
  const checkDuplicateAccount = async ({ username, email, phone }) => {
    try {
      const users = await api.getUsers();
      if (username && users.some((u) => u.username?.toLowerCase() === username.trim().toLowerCase())) {
        return { exists: true, message: 'Tên đăng nhập đã tồn tại trong hệ thống' };
      }
      if (email && users.some((u) => u.email?.toLowerCase() === email.trim().toLowerCase())) {
        return { exists: true, message: 'Địa chỉ Email này đã được sử dụng' };
      }
      if (phone && users.some((u) => u.phone?.trim() === phone.trim())) {
        return { exists: true, message: 'Số điện thoại này đã được đăng ký' };
      }
      return { exists: false };
    } catch (error) {
      console.error('Lỗi kiểm tra tài khoản:', error);
      return { exists: true, message: 'Lỗi kết nối máy chủ khi kiểm tra thông tin' };
    }
  };

  const register = async (username, password, extra = {}) => {
    try {
      const duplicate = await checkDuplicateAccount({
        username,
        email: extra.email,
        phone: extra.phone,
      });
      if (duplicate.exists) {
        return { success: false, message: duplicate.message };
      }

      const safeExtra = { ...extra };
      delete safeExtra.role;
      const newUser = {
        ...safeExtra,
        username: username.trim(),
        password,
        role: 'user',
        active: true,
        createdAt: new Date().toISOString(),
      };

      await api.createUser(newUser);
      return { success: true };
    } catch (error) {
      console.error('Lỗi đăng ký:', error);
      return { success: false, message: 'Lỗi kết nối máy chủ' };
    }
  };

  const logout = () => {
    setUser(null);
    addToast('Bạn đã đăng xuất thành công', 'success');
  };

  return (
    <AuthContext.Provider value={{ user, setUser, login, logout, register, checkDuplicateAccount }}>
      {children}
    </AuthContext.Provider>
  );
};
