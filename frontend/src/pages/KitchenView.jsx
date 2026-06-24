import { useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import { useSearchParams, useNavigate } from 'react-router-dom';
import api from '../api';
import { ChefHat, Check, Clock, LogOut } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || `${window.location.protocol}//${window.location.hostname}:5000`;

const KitchenView = () => {
  const [orders, setOrders] = useState([]);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const token = localStorage.getItem('token');
  const restaurantId = localStorage.getItem('restaurantId') || searchParams.get('restaurantId');

  const fetchOrders = async () => {
    try {
      const params = restaurantId ? { restaurantId } : {};
      const res = await api.get('/orders/live', { params });
      setOrders(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error('Failed to fetch orders', err);
    }
  };

  useEffect(() => {
    fetchOrders();

    const socket = io(SOCKET_URL);
    socket.on('connect', () => {
      socket.emit('join_kitchen', { restaurantId });
    });

    socket.on('new_order', (order) => {
      setOrders(prev => [order, ...prev]);
      if (Notification.permission === "granted") {
        new Notification(`New Order - Table ${order.tableNumber}`);
      }
    });

    socket.on('order_status_changed', (updatedOrder) => {
      setOrders(prev => prev.map(o => o._id === updatedOrder._id ? updatedOrder : o));
    });

    return () => {
      socket.off('connect');
      socket.off('new_order');
      socket.off('order_status_changed');
      socket.disconnect();
    };
  }, [restaurantId, token, navigate]);

  const updateStatus = async (orderId, status) => {
    try {
      await api.patch(`/orders/${orderId}/status`, { status });
    } catch (err) {
      console.error('Failed to update status', err);
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    navigate('/kitchen/login');
  };

  const activeOrders = orders.filter(o => ['pending', 'preparing', 'ready'].includes(o.status));
  const completedOrders = orders.filter(o => ['completed', 'paid'].includes(o.status));

  return (
    <div className="min-h-screen bg-dark p-4 md:p-8 font-sans">
      <header className="mb-10 flex flex-col sm:flex-row items-start sm:items-center justify-between glass-dark p-6 md:p-8 rounded-[2rem] gap-6">
        <div className="flex items-center gap-5">
          <div className="bg-orange-500/20 p-4 rounded-[1.5rem] text-orange-500 shadow-inner">
            <ChefHat className="w-10 h-10" />
          </div>
          <div>
            <h1 className="text-3xl md:text-4xl font-black text-white tracking-tighter">Kitchen Display</h1>
            <p className="text-xs text-gray-400 font-bold uppercase tracking-widest mt-1">ID: {localStorage.getItem('businessId') || 'N/A'}</p>
          </div>
        </div>
        <div className="flex items-center gap-4 flex-wrap">
          <div className="bg-blue-500/10 px-6 py-3 rounded-2xl border border-blue-500/20 flex flex-col min-w-[100px]">
            <span className="text-[10px] text-blue-400 font-bold uppercase tracking-widest mb-1">Active</span>
            <span className="text-blue-500 font-black text-2xl leading-none">{activeOrders.length}</span>
          </div>
          <div className="bg-green-500/10 px-6 py-3 rounded-2xl border border-green-500/20 flex flex-col min-w-[100px]">
            <span className="text-[10px] text-green-400 font-bold uppercase tracking-widest mb-1">Completed</span>
            <span className="text-green-500 font-black text-2xl leading-none">{completedOrders.length}</span>
          </div>
          <button
            onClick={handleLogout}
            className="bg-red-500/10 hover:bg-red-500/20 text-red-500 font-bold px-6 py-5 rounded-2xl border border-red-500/20 transition flex items-center gap-2 text-sm ml-auto sm:ml-0"
          >
            <LogOut size={20} /> <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </header>

      <motion.div layout className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
        <AnimatePresence>
          {activeOrders.map(order => (
            <motion.div
              layout
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              key={order._id}
              className={`bg-[#1a1a1a] rounded-[2rem] shadow-2xl overflow-hidden border-t-[8px] ${order.status === 'pending' ? 'border-primary' : order.status === 'preparing' ? 'border-orange-500' : 'border-green-500'} flex flex-col relative`}
            >
              <div className="p-6 bg-white/5 border-b border-white/5 flex justify-between items-center relative z-10">
                <h2 className="text-2xl font-black text-white">Table {order.table?.tableNumber || 'N/A'}</h2>
                <span className="text-xs text-gray-400 font-bold flex items-center gap-1.5 bg-black/40 px-3 py-1.5 rounded-full">
                  <Clock className="w-4 h-4 text-gray-300" /> {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>

              <div className="p-6 flex-1 relative z-10">
                <ul className="space-y-4">
                  {order.items.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-4">
                      <span className="bg-white/10 text-white font-black px-3 py-1 rounded-xl text-lg min-w-[40px] text-center border border-white/5">
                        {item.quantity}x
                      </span>
                      <span className="font-bold text-gray-300 text-lg mt-0.5">
                        {item.menuItem ? item.menuItem.name : 'Unknown Item'}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-4 bg-white/5 border-t border-white/5 relative z-10">
                {order.status === 'pending' && (
                  <button
                    onClick={() => updateStatus(order._id, 'preparing')}
                    className="w-full bg-orange-500 hover:bg-orange-600 text-white font-black uppercase tracking-widest py-4 rounded-xl transition shadow-lg shadow-orange-500/20"
                  >
                    Start Preparing
                  </button>
                )}
                {order.status === 'preparing' && (
                  <button
                    onClick={() => updateStatus(order._id, 'ready')}
                    className="w-full bg-blue-500 hover:bg-blue-600 text-white font-black uppercase tracking-widest py-4 rounded-xl transition flex justify-center items-center gap-2 shadow-lg shadow-blue-500/20"
                  >
                    <Check className="w-5 h-5" /> Mark Ready
                  </button>
                )}
                {order.status === 'ready' && (
                  <button
                    onClick={() => updateStatus(order._id, 'completed')}
                    className="w-full bg-green-500 hover:bg-green-600 text-white font-black uppercase tracking-widest py-4 rounded-xl transition flex justify-center items-center gap-2 shadow-lg shadow-green-500/20"
                  >
                    <Check className="w-5 h-5" /> Complete
                  </button>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>
      {activeOrders.length === 0 && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          className="flex flex-col items-center justify-center h-[60vh] text-gray-500"
        >
          <ChefHat className="w-24 h-24 mb-6 opacity-20" />
          <p className="text-3xl font-black tracking-tighter text-white/40">Kitchen is clear</p>
          <p className="text-sm font-bold uppercase tracking-widest mt-3 opacity-40">Waiting for new orders...</p>
        </motion.div>
      )}
    </div>
  );
};

export default KitchenView;
