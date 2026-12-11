import { createContext, useState, useContext } from 'react';
import { getFromLS, saveToLS } from '../utils/localStorage';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const CartContext = createContext();

// eslint-disable-next-line react-refresh/only-export-components
export const useCart = () => useContext(CartContext);

const getCartKey = (userId) => `tayfbook_cart_${userId}`;

export const CartProvider = ({ children }) => {
  const { user } = useAuth();
  const { addToast } = useToast();

  // Khởi tạo đồng bộ theo user hiện tại để tránh ghi đè mảng rỗng trong React.StrictMode
  const [cartState, setCartState] = useState(() => ({
    userId: user?.id ?? null,
    items: user ? getFromLS(getCartKey(user.id), []) : [],
  }));

  // Nếu user thay đổi (đăng nhập / đăng xuất / đổi tài khoản), đồng bộ lại giỏ hàng
  const currentUserId = user?.id ?? null;
  let cart = cartState.items;
  if (cartState.userId !== currentUserId) {
    const nextItems = currentUserId ? getFromLS(getCartKey(currentUserId), []) : [];
    setCartState({ userId: currentUserId, items: nextItems });
    cart = nextItems;
  }

  const updateCart = (updater) => {
    setCartState((prev) => {
      const nextItems = typeof updater === 'function' ? updater(prev.items) : updater;
      if (currentUserId) {
        saveToLS(getCartKey(currentUserId), nextItems);
      }
      return { userId: currentUserId, items: nextItems };
    });
  };

  const addToCart = (product) => {
    if (!user) {
      addToast('Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng', 'error');
      return { success: false, message: 'Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng' };
    }

    const stock = Number(product.stock ?? 0);
    if (stock <= 0) {
      addToast(`"${product.name}" hiện đã hết hàng`, 'error');
      return { success: false, message: 'Sản phẩm đã hết hàng' };
    }

    const addQty = Number(product.quantity || 1);
    const existingItem = cart.find((item) => item.id === product.id);
    if ((existingItem?.quantity || 0) + addQty > stock) {
      addToast(`"${product.name}" chỉ còn ${stock} sản phẩm trong kho`, 'error');
      return { success: false, message: 'Vượt quá số lượng tồn kho' };
    }

    updateCart((prevCart) => {
      const existing = prevCart.find((item) => item.id === product.id);
      if (existing) {
        return prevCart.map((item) =>
          item.id === product.id
            ? { ...item, stock, price: product.price, quantity: item.quantity + addQty }
            : item
        );
      }
      return [...prevCart, { ...product, stock, quantity: addQty }];
    });

    addToast(`Đã thêm "${product.name}" vào giỏ hàng`, 'success');
    return { success: true };
  };

  const removeFromCart = (productId) => {
    updateCart((prevCart) => prevCart.filter((item) => item.id !== productId));
    addToast('Đã xóa sản phẩm khỏi giỏ hàng', 'info');
  };

  const updateQuantity = (productId, quantity) => {
    if (quantity < 1) return;
    const targetItem = cart.find((item) => item.id === productId);
    if (!targetItem) return;

    const stock = Number(targetItem.stock ?? 0);
    if (stock > 0 && quantity > stock) {
      addToast(`"${targetItem.name}" chỉ còn tối đa ${stock} sản phẩm trong kho`, 'error');
      return;
    }

    updateCart((prevCart) =>
      prevCart.map((item) =>
        item.id === productId ? { ...item, quantity } : item
      )
    );
  };

  const clearCart = () => {
    updateCart([]);
  };

  const cartTotal = cart.reduce((total, item) => total + Number(item.price) * item.quantity, 0);
  const cartCount = cart.reduce((count, item) => count + item.quantity, 0);

  return (
    <CartContext.Provider
      value={{ cart, addToCart, removeFromCart, updateQuantity, clearCart, cartTotal, cartCount }}
    >
      {children}
    </CartContext.Provider>
  );
};
