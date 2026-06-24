import { useState, useEffect, useCallback } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { io } from 'socket.io-client';
import axios from 'axios';
import { ShoppingBag, Utensils, Clock, AlertCircle, RefreshCw } from 'lucide-react';
import MenuCard from '../components/MenuCard';
import Cart from '../components/Cart';
import { useCurrency } from '../context/CurrencyContext';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || `${window.location.protocol}//${window.location.hostname}:5000`;
const API_URL = import.meta.env.VITE_API_URL || `${window.location.protocol}//${window.location.hostname}:5000/api`;

const CustomerView = () => {
  const { tableId: paramTableId } = useParams();
  const [searchParams] = useSearchParams();
  const queryTableId = searchParams.get('tableId');
  const qrCodeId = paramTableId || queryTableId;

  console.log('CustomerView: Table ID from URL:', qrCodeId);

  const [table, setTable] = useState(null);
  const [menu, setMenu] = useState([]);
  const [cart, setCart] = useState([]);
  const [orders, setOrders] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const { setCurrency, getCurrencySymbol } = useCurrency();

  const fetchMenu = useCallback(async (restaurantId) => {
    try {
      const res = await axios.get(`${API_URL}/menu`, {
        params: { restaurantId }
      });
      setMenu(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      console.error(error);
      throw new Error('Could not load the menu. Please refresh.');
    }
  }, []);

  const fetchOrders = useCallback(async (tableId) => {
    try {
      const sessionId = sessionStorage.getItem(`session_${tableId}`);
      const res = await axios.get(`${API_URL}/orders/table/${tableId}`, {
        params: { sessionId }
      });
      setOrders(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error('Failed to fetch orders', err);
    }
  }, []);

  useEffect(() => {
    if (!qrCodeId) {
      console.warn('CustomerView: No Table ID provided in URL');
      setError('No table identified. Please scan a QR code.');
      setIsLoading(false);
      return;
    }

    let newSocket;

    const validateAndConnect = async () => {
      console.log('CustomerView: Validating Table ID:', qrCodeId);
      setIsLoading(true);
      setError(null);
      try {
        // Step 1: Validate QR code and get table + restaurantId
        const res = await axios.get(`${API_URL}/tables/${qrCodeId}`);
        console.log('CustomerView: API Response:', res.data);
        const tableData = res.data;
        setTable(tableData);

        if (tableData.currency) {
          setCurrency(tableData.currency);
        }

        if (tableData.currentSessionId) {
          sessionStorage.setItem(`session_${tableData.tableId}`, tableData.currentSessionId);
        }

        // Step 2 & 3: Fetch menu and orders
        await Promise.all([
          fetchMenu(tableData.restaurantId),
          fetchOrders(tableData.tableId)
        ]);

        // Step 4: Connect socket to restaurant-specific rooms
        newSocket = io(SOCKET_URL);

        newSocket.on('connect', () => {
          newSocket.emit('join_table', tableData.tableNumber);
        });

        newSocket.on('order_updated', (updatedOrder) => {
          const storedSession = sessionStorage.getItem(`session_${tableData.tableId}`);
          if (updatedOrder.sessionId && storedSession && updatedOrder.sessionId !== storedSession) return;

          setOrders((prev) => {
            const existing = prev.findIndex((o) => o._id === updatedOrder._id);
            if (existing >= 0) {
              const newOrders = [...prev];
              newOrders[existing] = updatedOrder;
              return newOrders;
            }
            return [updatedOrder, ...prev];
          });
        });

        newSocket.on('order_status_changed', (updatedOrder) => {
          const storedSession = sessionStorage.getItem(`session_${tableData.tableId}`);
          if (updatedOrder.sessionId && storedSession && updatedOrder.sessionId !== storedSession) return;

          setOrders((prev) => prev.map(o => o._id === updatedOrder._id ? updatedOrder : o));
        });

        newSocket.on('session_cleared', () => {
          setOrders([]);
          setCart([]);
          setIsCartOpen(false);
          sessionStorage.removeItem(`session_${tableData.tableId}`);
          alert('This table session has ended. Thank you for dining with us!');
        });

        newSocket.on('menu_updated', () => {
          fetchMenu(tableData.restaurantId);
        });
      } catch (err) {
        console.error('Connection error', err);
        setError(err.response?.data?.message || 'Failed to connect to the restaurant. Please try again.');
      } finally {
        setIsLoading(false);
      }
    };

    validateAndConnect();

    return () => {
      if (newSocket) {
        newSocket.off('connect');
        newSocket.off('order_updated');
        newSocket.off('order_status_changed');
        newSocket.off('session_cleared');
        newSocket.disconnect();
      }
    };
  }, [qrCodeId, fetchMenu, fetchOrders, setCurrency]);

  const addToCart = (item) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.menuItem._id === item._id);
      if (existing) {
        return prev.map((i) =>
          i.menuItem._id === item._id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { menuItem: item, quantity: 1 }];
    });
  };

  const updateCartQuantity = (itemId, delta) => {
    setCart((prev) => prev.map(item => {
      if (item.menuItem._id === itemId) {
        return { ...item, quantity: Math.max(0, item.quantity + delta) };
      }
      return item;
    }).filter(item => item.quantity > 0));
  };

  const placeOrder = async () => {
    if (cart.length === 0 || !table) return;

    setIsPlacingOrder(true);
    const totalAmount = cart.reduce((sum, item) => sum + (item.menuItem.price * item.quantity), 0);
    const orderData = {
      table: table.tableId,
      restaurantId: table.restaurantId,
      items: cart.map(item => ({ menuItem: item.menuItem._id, quantity: item.quantity })),
      totalAmount
    };

    try {
      await axios.post(`${API_URL}/orders`, orderData);
      setCart([]);
      setIsCartOpen(false);
    } catch (err) {
      console.error('Failed to place order', err);
      alert('Failed to place order. Please try again.');
    } finally {
      setIsPlacingOrder(false);
    }
  };

  const cartItemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  // Group menu items by category
  const groupedMenu = menu.reduce((acc, item) => {
    const category = item.categoryName || item.category || 'Other';
    if (!acc[category]) acc[category] = [];
    acc[category].push(item);
    return acc;
  }, {});

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50">
        <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4"></div>
        <p className="text-gray-500 font-medium animate-pulse">Setting up your table...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-6 text-center">
        <div className="w-20 h-20 bg-red-100 text-red-500 rounded-full flex items-center justify-center mb-6">
          <AlertCircle size={32} />
        </div>
        <h2 className="text-2xl font-bold text-dark mb-2">Oops!</h2>
        <p className="text-gray-500 font-medium mb-8 max-w-xs">{error}</p>
        <div className="flex flex-col gap-3 w-full max-w-xs">
          <button
            onClick={() => window.location.reload()}
            className="flex items-center justify-center gap-2 px-6 py-3 bg-primary text-white rounded-xl font-bold shadow-md hover:bg-opacity-90 transition"
          >
            <RefreshCw size={18} /> Try Again
          </button>
          <a href="/" className="px-6 py-3 bg-white border border-gray-200 text-dark rounded-xl font-bold hover:bg-gray-50 transition">
            Go to Homepage
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="pb-24 max-w-4xl mx-auto">
      <header className="bg-white shadow-sm sticky top-0 z-10 p-4 flex justify-between items-center rounded-b-2xl">
        <div>
          <h1 className="text-2xl font-bold text-dark flex items-center gap-2">
            <Utensils className="text-primary" /> {table?.restaurantName || 'Table Bite'}
          </h1>
          <p className="text-sm text-gray-500 font-medium">Table {table ? table.tableNumber : '...'}</p>
        </div>
        <button
          onClick={() => setIsCartOpen(true)}
          className="relative p-3 bg-gray-100 rounded-full hover:bg-gray-200 transition"
        >
          <ShoppingBag className="text-dark" />
          {cartItemCount > 0 && (
            <span className="absolute -top-1 -right-1 bg-primary text-white text-xs font-bold w-6 h-6 flex items-center justify-center rounded-full border-2 border-white">
              {cartItemCount}
            </span>
          )}
        </button>
      </header>

      <main className="p-4 mt-4">
        {orders.length > 0 && (
          <section className="mb-8">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
              <Clock className="text-secondary" /> Your Orders
            </h2>
            <div className="space-y-4">
              {orders.map(order => (
                <div key={order._id} className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex justify-between items-center">
                  <div>
                    <p className="font-semibold text-dark">Order #{order._id.slice(-4)}</p>
                    <p className="text-sm text-gray-500">{order.items.length} items • {getCurrencySymbol()}{order.totalAmount.toFixed(2)}</p>
                  </div>
                  <div className={`px-4 py-1.5 rounded-full text-sm font-bold capitalize ${order.status === 'completed' ? 'bg-gray-100 text-gray-700' :
                      order.status === 'ready' ? 'bg-green-100 text-green-700' :
                        order.status === 'preparing' ? 'bg-yellow-100 text-yellow-700' :
                          'bg-red-100 text-red-700'
                    }`}>
                    {order.status}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <section>
          <h2 className="text-xl font-bold mb-6 text-dark">Our Menu</h2>
          <div className="space-y-10">
            {Object.entries(groupedMenu).map(([category, items]) => (
              <div key={category}>
                <h3 className="text-2xl font-black mb-4 text-dark border-b-2 border-primary/20 pb-2 inline-block tracking-tight capitalize">{category}</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {items.map(item => (
                    <MenuCard key={item._id} item={item} onAdd={() => addToCart(item)} />
                  ))}
                </div>
              </div>
            ))}
            {menu.length === 0 && (
              <div className="text-center py-12 text-gray-400">
                <p>Menu is currently empty. Please check back later.</p>
              </div>
            )}
          </div>
        </section>
      </main>

      {isCartOpen && (
        <Cart
          cart={cart}
          onClose={() => setIsCartOpen(false)}
          onUpdateQuantity={updateCartQuantity}
          onCheckout={placeOrder}
          isPlacingOrder={isPlacingOrder}
        />
      )}
    </div>
  );
};

export default CustomerView;
