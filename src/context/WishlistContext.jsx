import { createContext, useContext, useState } from 'react';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import { getFromLS, saveToLS } from '../utils/localStorage';

const WishlistContext = createContext();

// eslint-disable-next-line react-refresh/only-export-components
export const useWishlist = () => useContext(WishlistContext);

const getWishlistKey = (userId) => `wishlist_${userId}`;

export const WishlistProvider = ({ children }) => {
  const { user } = useAuth();
  const { addToast } = useToast();

  // Khởi tạo đồng bộ theo user để tránh mất dữ liệu trong React.StrictMode
  const [wishlistState, setWishlistState] = useState(() => ({
    userId: user?.id ?? null,
    items: user ? getFromLS(getWishlistKey(user.id), []) : [],
  }));

  const currentUserId = user?.id ?? null;
  let wishlist = wishlistState.items;
  if (wishlistState.userId !== currentUserId) {
    const nextItems = currentUserId ? getFromLS(getWishlistKey(currentUserId), []) : [];
    setWishlistState({ userId: currentUserId, items: nextItems });
    wishlist = nextItems;
  }

  const updateWishlist = (updater) => {
    setWishlistState((prev) => {
      const nextItems = typeof updater === 'function' ? updater(prev.items) : updater;
      if (currentUserId) {
        saveToLS(getWishlistKey(currentUserId), nextItems);
      }
      return { userId: currentUserId, items: nextItems };
    });
  };

  const addToWishlist = (product) => {
    if (!user) return false;
    if (!wishlist.find((item) => item.id === product.id)) {
      updateWishlist((prev) => [...prev, product]);
      addToast(`Đã thêm "${product.name}" vào danh sách yêu thích`, 'success');
    }
    return true;
  };

  const removeFromWishlist = (productId) => {
    updateWishlist((prev) => prev.filter((item) => item.id !== productId));
    addToast('Đã xóa sản phẩm khỏi danh sách yêu thích', 'info');
  };

  const isInWishlist = (productId) => {
    return wishlist.some((item) => item.id === productId);
  };

  return (
    <WishlistContext.Provider value={{ wishlist, addToWishlist, removeFromWishlist, isInWishlist }}>
      {children}
    </WishlistContext.Provider>
  );
};
