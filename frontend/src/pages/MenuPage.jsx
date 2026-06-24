import { useState, useEffect, useCallback } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import axios from 'axios';
import { ShoppingBag, Utensils, Clock, AlertCircle, RefreshCw, FileText } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import MenuCard from '../components/MenuCard';
import Cart from '../components/Cart';
import CustomerBill from '../components/CustomerBill';
import { useCurrency } from '../context/CurrencyContext';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || `${window.location.protocol}//${window.location.hostname}:5000`;
const API_URL = import.meta.env.VITE_API_URL || `${window.location.protocol}//${window.location.hostname}:5000/api`;

const MenuPage = () => {
  const { tableId } = useParams();
  const [searchParams] = useSearchParams();
  const queryTableId = searchParams.get('tableId');
  const activeTableId = tableId || queryTableId;

  const [table, setTable] = useState(null);
  const [menu, setMenu] = useState([]);
  const [cart, setCart] = useState([]);
  const [orders, setOrders] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isBillOpen, setIsBillOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [socket, setSocket] = useState(null);
  const navigate = useNavigate();
  const { setCurrency, getCurrencySymbol } = useCurrency();

  const fetchMenu = useCallback(async (restaurantId, businessId) => {
    try {
      console.log(`MenuPage: Fetching menu - restaurantId: ${restaurantId}, businessId: ${businessId}`);
      const res = await axios.get(`${API_URL}/menu`, {
        params: { restaurantId, businessId }
      });
      console.log(`MenuPage: Menu loaded - ${res.data.length} items`);
      setMenu(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error('MenuPage: Could not load the menu:', err);
    }
  }, []);

  const fetchOrders = useCallback(async (tableId) => {
    try {
      const res = await axios.get(`${API_URL}/orders/table/${tableId}`);
      setOrders(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error('Failed to fetch orders', err);
    }
  }, []);

  useEffect(() => {
    console.log('--- QR Code Menu Flow Debugging ---');
    console.log('Scanned URL:', window.location.href);
    console.log('tableId:', activeTableId);

    if (!activeTableId) {
      console.warn('MenuPage: No Table ID provided in URL');
      setError('Invalid table QR code');
      setIsLoading(false);
      return;
    }

    let newSocket;

    const validateAndConnect = async () => {
      setIsLoading(true);
      setError(null);
      try {
        console.log(`MenuPage: API_URL = ${API_URL}`);
        console.log(`MenuPage: Validating table: GET ${API_URL}/tables/${activeTableId}`);
        const res = await axios.get(`${API_URL}/tables/${activeTableId}`);
        console.log('MenuPage: API Response:', res.data);
        const tableData = res.data;
        setTable(tableData);
        
        if (tableData.currency) {
          setCurrency(tableData.currency);
        }

        // Fetch menu using restaurantId (most reliable) with businessId as backup
        await Promise.all([
          fetchMenu(tableData.restaurantId, tableData.businessId),
          fetchOrders(tableData.tableId)
        ]);

        // Connect socket to restaurant-specific rooms
        newSocket = io(SOCKET_URL);
        setSocket(newSocket);

        newSocket.on('connect', () => {
          console.log('MenuPage: Socket connected');
          newSocket.emit('join_table', tableData.tableNumber);
        });

        newSocket.on('order_updated', (updatedOrder) => {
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
          setOrders((prev) => prev.map(o => o._id === updatedOrder._id ? updatedOrder : o));
        });

        newSocket.on('menu_updated', () => {
          fetchMenu(tableData.restaurantId, tableData.businessId);
        });
      } catch (err) {
        console.error('MenuPage: Error validating table:', err);
        console.error('MenuPage: Error response:', err.response?.data);
        console.error('MenuPage: Error status:', err.response?.status);

        if (!err.response) {
          // Network error or CORS block — no response received at all
          setError('Cannot connect to server. Make sure your phone is on the same WiFi network as the restaurant system.');
        } else if (err.response.status === 404) {
          setError('Invalid table QR code. This table does not exist.');
        } else {
          setError(err.response?.data?.message || 'Something went wrong. Please try again.');
        }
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
        newSocket.disconnect();
      }
    };
  }, [activeTableId, setCurrency, fetchMenu, fetchOrders]);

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
      // Refresh orders
      fetchOrders(table.tableId);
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
        <p className="text-gray-50-0 font-medium animate-pulse">Setting up your table...</p>
      </div>
    );
  }

  if (error) {
    const isNetworkError = error.includes('Cannot connect') || error.includes('WiFi');
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-6 text-center">
        <div className={`w-20 h-20 ${isNetworkError ? 'bg-amber-100 text-amber-500' : 'bg-red-100 text-red-500'} rounded-full flex items-center justify-center mb-6 shadow-sm`}>
          <AlertCircle size={32} />
        </div>
        <h2 className="text-3xl font-extrabold text-dark mb-3">
          {isNetworkError ? 'Connection Failed' : 'Invalid Table'}
        </h2>
        <p className="text-gray-500 font-medium mb-8 max-w-xs">{error}</p>
        <div className="flex flex-col gap-3 w-full max-w-xs">
          <button
            onClick={() => window.location.reload()}
            className="flex items-center justify-center gap-2 px-6 py-3 bg-primary text-white rounded-2xl font-bold shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all"
          >
            <RefreshCw size={18} /> Try Again
          </button>
          <button
            onClick={() => navigate('/')}
            className="px-6 py-3 bg-white border-2 border-gray-100 text-dark rounded-2xl font-bold hover:border-gray-200 hover:-translate-y-0.5 transition-all shadow-sm"
          >
            Go to Homepage
          </button>
        </div>
        <p className="text-xs text-gray-400 mt-6 max-w-xs">
          Table ID: {activeTableId || 'none'} &bull; API: {API_URL}
        </p>
      </div>
    );
  }

  return (
    <div className="pb-32 max-w-6xl mx-auto bg-light min-h-screen">
      <motion.header
        initial={{ y: -50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="glass sticky top-4 z-30 p-4 flex justify-between items-center rounded-[2rem] mx-4 mb-8 shadow-soft"
      >
        <div>
          <h1 className="text-xl md:text-2xl font-black text-dark flex items-center gap-2 tracking-tight">
            <div className="bg-primary/10 p-2 rounded-xl text-primary"><Utensils size={20} /></div>
            {table?.restaurantName || 'Table Bite'}
          </h1>
          <p className="text-xs text-gray-500 font-bold uppercase tracking-widest pl-10 md:pl-12 mt-1">Table {table ? table.tableNumber : '...'}</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => setIsBillOpen(true)}
            className="flex items-center gap-2 px-5 py-3 bg-white shadow-sm border border-gray-100 text-dark rounded-2xl hover:border-primary hover:text-primary transition-colors font-bold text-sm"
          >
            <FileText size={18} /> <span className="hidden sm:inline">Bill</span>
          </button>
          <button
            onClick={() => setIsCartOpen(true)}
            className="relative p-3 bg-dark text-white rounded-2xl hover:bg-black transition-colors shadow-xl shadow-dark/20"
          >
            <ShoppingBag size={20} />
            {cartItemCount > 0 && (
              <span className="absolute -top-2 -right-2 bg-primary text-white text-xs font-black w-6 h-6 flex items-center justify-center rounded-full border-2 border-dark shadow-sm">
                {cartItemCount}
              </span>
            )}
          </button>
        </div>
      </motion.header>

      <main className="px-4">
        <AnimatePresence>
          {orders.length > 0 && (
            <motion.section
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="mb-12"
            >
              <h2 className="text-2xl font-black mb-6 flex items-center gap-2 tracking-tight">
                <Clock className="text-primary" /> Live Orders
              </h2>
              <div className="space-y-4">
                {orders.map(order => (
                  <div key={order._id} className="bg-white p-6 rounded-3xl shadow-soft border border-gray-100 flex justify-between items-center group hover:border-primary/20 transition-colors">
                    <div>
                      <p className="font-black text-dark text-lg group-hover:text-primary transition-colors">Order #{order._id.slice(-4)}</p>
                      <p className="text-sm text-gray-500 font-medium mt-1">{order.items.length} items • {getCurrencySymbol()}{order.totalAmount.toFixed(2)}</p>
                    </div>
                    <div className={`px-5 py-2 rounded-2xl text-[10px] sm:text-xs font-black uppercase tracking-widest ${order.status === 'completed' ? 'bg-gray-100 text-gray-600' :
                        order.status === 'ready' ? 'bg-green-500 text-white shadow-lg shadow-green-500/30' :
                          order.status === 'preparing' ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/30' :
                            'bg-primary text-white shadow-lg shadow-primary/30'
                      }`}>
                      {order.status}
                    </div>
                  </div>
                ))}
              </div>
            </motion.section>
          )}
        </AnimatePresence>

        <section>
          <h2 className="text-3xl font-black mb-8 text-dark tracking-tight">Explore Menu</h2>
          <div className="space-y-12">
            {Object.entries(groupedMenu).map(([category, items]) => (
              <div key={category}>
                <h3 className="text-2xl font-black mb-6 text-dark border-b-2 border-primary/20 pb-2 inline-block tracking-tight capitalize">
                  {category}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {items.map(item => (
                    <MenuCard key={item._id} item={item} onAdd={() => addToCart(item)} />
                  ))}
                </div>
              </div>
            ))}
            {menu.length === 0 && (
              <div className="flex flex-col items-center justify-center text-center py-20 text-gray-400">
                <Utensils size={48} className="mb-4 opacity-20" />
                <p className="text-xl font-bold mb-2">Menu is currently empty</p>
                <p className="text-sm">Please check back later when the kitchen is ready.</p>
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

      {isBillOpen && table && (
        <CustomerBill
          tableId={table.tableId}
          restaurantId={table.restaurantId}
          onClose={() => setIsBillOpen(false)}
          socket={socket}
        />
      )}
    </div>
  );
};

export default MenuPage;
