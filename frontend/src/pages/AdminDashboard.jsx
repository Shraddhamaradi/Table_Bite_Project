import { useState, useEffect } from 'react';
import api from '../api';
import { io } from 'socket.io-client';
import { useNavigate } from 'react-router-dom';
import { LayoutDashboard, Users, UtensilsCrossed, Receipt, Clock, DollarSign, Trash2, Plus, GripHorizontal, QrCode, LogOut, ChefHat, CreditCard, MessageSquare, Settings, RefreshCw, ChevronRight, AlertTriangle, List } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { motion } from 'framer-motion';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useCurrency } from '../context/CurrencyContext';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || `${window.location.protocol}//${window.location.hostname}:5000`;

// Decode JWT payload without a library
const decodeToken = (token) => {
  try {
    return JSON.parse(atob(token.split('.')[1]));
  } catch { return null; }
};

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [adminInfo, setAdminInfo] = useState({ name: '', restaurantId: '', businessId: '' });
  const [networkIp, setNetworkIp] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  
  // States for dashboard
  const [stats, setStats] = useState({ revenue: 0, activeOrders: 0, completedOrders: 0, totalOrders: 0, pendingPayments: 0, todayRevenue: 0, weeklyRevenue: 0, monthlyRevenue: 0 });
  const [liveOrders, setLiveOrders] = useState([]);
  
  // States for sub-tabs
  const [menuItems, setMenuItems] = useState([]);
  const [allOrders, setAllOrders] = useState([]);
  const [staff, setStaff] = useState([]);
  const [tables, setTables] = useState([]);
  const [feedbacks, setFeedbacks] = useState([]);
  const { currency, setCurrency, getCurrencySymbol } = useCurrency();

  const [categories, setCategories] = useState([]);
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [categoryFormData, setCategoryFormData] = useState({ categoryName: '' });

  // Settings State
  const [settingsData, setSettingsData] = useState({
    restaurantName: '', name: '', email: '', currency: 'INR',
    logo: '', address: '', contactNumber: '', openingTime: '', closingTime: '',
    themeColor: '#E23744', taxEnabled: false, taxRate: 0, notificationsEnabled: true, newPassword: ''
  });

  // Forms
  const [showMenuForm, setShowMenuForm] = useState(false);
  const [menuFormData, setMenuFormData] = useState({ name: '', price: '', categoryId: '', description: '', image: '' });

  const [showStaffForm, setShowStaffForm] = useState(false);
  const [staffFormData, setStaffFormData] = useState({ name: '', email: '', password: '', role: 'kitchen_staff' });
  const [deletingStaffId, setDeletingStaffId] = useState(null);

  const [showTableForm, setShowTableForm] = useState(false);
  const [tableFormData, setTableFormData] = useState({ tableNumber: '', capacity: 4 });

  // Function declarations
  const fetchDashboardData = async () => {
    try {
      const res = await api.get('/orders');
      const orders = Array.isArray(res?.data) ? res.data : [];
      const active = orders.filter(o => ['pending', 'preparing', 'ready'].includes(o?.status));
      const completed = orders.filter(o => ['completed', 'paid'].includes(o?.status));
      const revenue = completed.reduce((sum, o) => sum + (o?.totalAmount || 0), 0);
      
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      const oneWeekAgo = today - 7 * 24 * 60 * 60 * 1000;
      const oneMonthAgo = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate()).getTime();

      let todayRevenue = 0, weeklyRevenue = 0, monthlyRevenue = 0;
      let pendingPayments = 0;

      orders.forEach(o => {
        if (o.paymentStatus !== 'paid') pendingPayments++;
        if (['completed', 'paid'].includes(o.status)) {
          const orderTime = new Date(o.createdAt).getTime();
          if (orderTime >= today) todayRevenue += o.totalAmount;
          if (orderTime >= oneWeekAgo) weeklyRevenue += o.totalAmount;
          if (orderTime >= oneMonthAgo) monthlyRevenue += o.totalAmount;
        }
      });

      setLiveOrders(active);
      setStats({ 
        revenue, activeOrders: active.length, completedOrders: completed.length,
        totalOrders: orders.length, pendingPayments, todayRevenue, weeklyRevenue, monthlyRevenue
      });
    } catch (err) { console.error(err); }
  };

  const fetchCategories = async () => {
    try { 
      const res = await api.get('/categories'); 
      setCategories(Array.isArray(res?.data) ? res.data : []); 
    } catch (err) { console.error(err); }
  };

  const fetchMenu = async () => {
    try { 
      const res = await api.get('/menu/admin/mine'); 
      setMenuItems(Array.isArray(res?.data) ? res.data : []); 
    } catch (err) { console.error(err); }
  };

  const fetchStaff = async () => {
    try { 
      const res = await api.get('/staff'); 
      setStaff(Array.isArray(res?.data) ? res.data : []); 
    } catch (err) { console.error(err); }
  };

  const fetchTables = async () => {
    try { 
      const res = await api.get('/tables'); 
      setTables(Array.isArray(res?.data) ? res.data : []); 
    } catch (err) { console.error(err); }
  };

  const fetchAllOrders = async () => {
    try { 
      const res = await api.get('/orders'); 
      setAllOrders(Array.isArray(res?.data) ? res.data : []); 
    } catch (err) { console.error(err); }
  };

  const fetchNetworkIp = async () => {
    try {
      const res = await api.get('/auth/network-ip');
      setNetworkIp(res?.data?.networkIp || '');
    } catch (err) {
      console.error('Frontend: Failed to fetch network IP', err);
    }
  };

  const fetchSettings = async () => {
    try {
      const res = await api.get('/auth/admin/settings');
      if (res.data && res.data.settings) {
        setSettingsData(prev => ({ ...prev, ...res.data.settings, newPassword: '' }));
      }
    } catch (err) { console.error('Frontend: Failed to fetch settings', err); }
  };

  const fetchFeedbacks = async () => {
    try {
      const res = await api.get('/feedback');
      setFeedbacks(Array.isArray(res?.data) ? res.data : []);
    } catch (err) { console.error(err); }
  };

  useEffect(() => {
    let socket;
    let isMounted = true;
    const initDashboard = async () => {
      const token = localStorage.getItem('token');
      if (!token) return;

      const decoded = decodeToken(token);
      const restaurantId = decoded?._id || '';
      const adminName = decoded?.name || 'Admin';
      const businessId = decoded?.businessId || localStorage.getItem('businessId') || '';
      setAdminInfo({ name: adminName, restaurantId, businessId });

      await Promise.allSettled([
        fetchDashboardData(),
        fetchCategories(),
        fetchMenu(),
        fetchStaff(),
        fetchTables(),
        fetchAllOrders(),
        fetchNetworkIp(),
        fetchFeedbacks(),
        fetchSettings()
      ]);
      
      setIsLoading(false);
      
      if (!isMounted) return;

      socket = io(SOCKET_URL);
      socket.on('connect', () => {
        socket.emit('join_admin', { restaurantId });
      });

      socket.on('new_order', (order) => {
        if (!order) return;
        setLiveOrders(prev => [order, ...prev]);
        setAllOrders(prev => [order, ...prev]);
        setStats(s => ({ ...s, activeOrders: (s?.activeOrders || 0) + 1 }));
      });

      socket.on('order_status_changed', (updatedOrder) => {
        if (!updatedOrder) return;
        const updateList = list => list.map(o => o?._id === updatedOrder?._id ? updatedOrder : o);
        setLiveOrders(updateList);
        setAllOrders(updateList);
        if (updatedOrder?.status === 'completed' || updatedOrder?.status === 'paid') {
          fetchDashboardData();
        }
      });

      socket.on('new_feedback', (feedback) => {
        if (!feedback) return;
        setFeedbacks(prev => [feedback, ...prev]);
      });
    };

    initDashboard();
    return () => {
      isMounted = false;
      if (socket) {
        socket.off('connect');
        socket.off('new_order');
        socket.off('order_status_changed');
        socket.off('new_feedback');
        socket.disconnect();
      }
    };
  }, []);

  const markAsPaid = async (orderId) => {
    if (!window.confirm('Mark this bill as paid?')) return;
    try {
      await api.post(`/orders/${orderId}/pay`);
      fetchAllOrders();
      fetchDashboardData();
    } catch (err) { alert('Failed to process payment'); }
  };

  const updateSettingsSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await api.put('/auth/admin/settings', settingsData);
      if (res.data && res.data.settings) {
        setSettingsData(prev => ({ ...prev, ...res.data.settings, newPassword: '' }));
        alert('Settings updated successfully!');
        if (settingsData.currency !== currency) {
          setCurrency(settingsData.currency);
        }
      }
    } catch (err) { alert('Failed to update settings'); }
  };

  const getQRCodeUrl = (qrCodeId) => {
    const origin = window.location.origin;
    const path = `/table/${qrCodeId}`;
    if (!networkIp) {
      return `${origin}${path}`;
    }
    if (origin.includes('localhost') || origin.includes('127.0.0.1')) {
      return `http://${networkIp}:5173${path}`;
    }
    return `${origin}${path}`;
  };

  const handleCategorySubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/categories', categoryFormData);
      if (res.data.success) {
        fetchCategories();
        setShowCategoryForm(false);
        setCategoryFormData({ categoryName: '' });
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to add category');
    }
  };

  const deleteCategory = async (id) => {
    if (!window.confirm('Delete this category? Menu items must be reassigned or deleted first.')) return;
    try {
      await api.delete(`/categories/${id}`);
      fetchCategories();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete category');
    }
  };

  // Menu Handlers
  const handleMenuSubmit = async (e) => {
    e.preventDefault();
    console.log('Frontend: Submitting menu form:', menuFormData);
    try {
      const category = categories.find(c => c._id === menuFormData.categoryId);
      if (!category) {
        return alert('Please select a valid category');
      }

      const res = await api.post('/menu', { 
        ...menuFormData, 
        price: Number(menuFormData.price),
        categoryName: category.categoryName
      });
      
      console.log('Frontend: API Response:', res.data);
      
      if (res.data.success) {
        fetchMenu();
        setShowMenuForm(false);
        setMenuFormData({ name: '', price: '', categoryId: '', description: '', image: '' });
      } else {
        const errorMsg = res.data.message || 'Unknown error';
        alert('Failed to add item: ' + errorMsg);
        console.error('Frontend: Add menu item failed:', res.data);
      }
    } catch (err) {
      const errorMsg = err.response?.data?.message || err.message;
      alert('Failed to add menu item: ' + errorMsg);
      console.error('Frontend: Add menu item error:', err.response?.data || err);
    }
  };

  const deleteMenu = async (id) => {
    if(!window.confirm("Delete item?")) return;
    try {
      await api.delete(`/menu/${id}`);
      fetchMenu();
    } catch (err) { alert('Failed to delete'); }
  };

  const toggleMenuAvailability = async (id) => {
    try {
      await api.patch(`/menu/${id}/toggle-availability`);
      fetchMenu();
    } catch (err) { alert('Failed to toggle availability'); }
  };

  // Staff Handlers
  const handleStaffSubmit = async (e) => {
    e.preventDefault();
    console.log('Frontend: Submitting staff form:', staffFormData);
    try {
      const res = await api.post('/staff', staffFormData);
      console.log('Frontend: Staff creation response:', res.data);
      if (res.data.success) {
        alert('Staff added successfully');
        fetchStaff();
        setShowStaffForm(false);
        setStaffFormData({ name: '', email: '', password: '', role: 'kitchen_staff' });
      } else {
        alert('Failed to add staff: ' + (res.data.message || 'Unknown error'));
      }
    } catch (err) {
      console.error('Frontend: Error adding staff:', err.response?.data || err.message);
      alert('Failed to add staff: ' + (err.response?.data?.message || err.message));
    }
  };

  const deleteStaffMember = async (id) => {
    if (!window.confirm('Delete this staff member?')) return;
    setDeletingStaffId(id);
    try {
      await api.delete(`/staff/${id}`);
      fetchStaff();
    } catch (err) {
      alert('Failed to delete staff: ' + (err.response?.data?.message || err.message));
    } finally {
      setDeletingStaffId(null);
    }
  };

  const handleTableSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/tables', tableFormData);
      fetchTables();
      setShowTableForm(false);
      setTableFormData({ tableNumber: '', capacity: 4 });
    } catch (err) { alert(err.response?.data?.message || 'Failed to add table'); }
  };

  const deleteTable = async (id) => {
    if (!window.confirm('Delete this table?')) return;
    try {
      await api.delete(`/tables/${id}`);
      fetchTables();
    } catch (err) { alert('Failed to delete table'); }
  };

  const renderDashboard = () => {
    const chartData = [
      { name: 'Mon', revenue: (stats?.revenue || 0) * 0.1 },
      { name: 'Tue', revenue: (stats?.revenue || 0) * 0.15 },
      { name: 'Wed', revenue: (stats?.revenue || 0) * 0.12 },
      { name: 'Thu', revenue: (stats?.revenue || 0) * 0.18 },
      { name: 'Fri', revenue: (stats?.revenue || 0) * 0.25 },
      { name: 'Sat', revenue: (stats?.revenue || 0) * 0.3 },
      { name: 'Sun', revenue: (stats?.todayRevenue || 0) || 100 }
    ];

    return (
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="glass-dark p-6 rounded-[2rem] relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-primary/20 rounded-full blur-2xl -mr-8 -mt-8 pointer-events-none"></div>
            <div className="flex justify-between items-start mb-4 relative z-10">
              <div className="bg-primary/20 p-3 rounded-xl text-primary"><DollarSign className="w-6 h-6"/></div>
            </div>
            <div className="relative z-10">
              <p className="text-xs text-gray-400 font-bold mb-1 uppercase tracking-widest">Today's Revenue</p>
              <h3 className="text-3xl font-black text-white">{getCurrencySymbol()}{(stats?.todayRevenue || 0).toFixed(2)}</h3>
            </div>
          </div>
          <div className="bg-white p-6 rounded-[2rem] shadow-soft border border-gray-100 relative overflow-hidden group hover:shadow-xl transition-shadow">
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full blur-2xl -mr-8 -mt-8 pointer-events-none"></div>
            <div className="flex justify-between items-start mb-4 relative z-10">
              <div className="bg-blue-50 p-3 rounded-xl text-blue-600"><Clock className="w-6 h-6"/></div>
            </div>
            <div className="relative z-10">
              <p className="text-xs text-gray-400 font-bold mb-1 uppercase tracking-widest">Weekly Revenue</p>
              <h3 className="text-3xl font-black text-dark">{getCurrencySymbol()}{(stats?.weeklyRevenue || 0).toFixed(2)}</h3>
            </div>
          </div>
          <div className="bg-white p-6 rounded-[2rem] shadow-soft border border-gray-100 relative overflow-hidden group hover:shadow-xl transition-shadow">
            <div className="absolute top-0 right-0 w-32 h-32 bg-green-500/10 rounded-full blur-2xl -mr-8 -mt-8 pointer-events-none"></div>
            <div className="flex justify-between items-start mb-4 relative z-10">
              <div className="bg-green-50 p-3 rounded-xl text-green-600"><Receipt className="w-6 h-6"/></div>
            </div>
            <div className="relative z-10">
              <p className="text-xs text-gray-400 font-bold mb-1 uppercase tracking-widest">Total Orders</p>
              <h3 className="text-3xl font-black text-dark">{stats?.totalOrders || 0}</h3>
            </div>
          </div>
          <div className="bg-white p-6 rounded-[2rem] shadow-soft border border-gray-100 relative overflow-hidden group hover:shadow-xl transition-shadow">
            <div className="absolute top-0 right-0 w-32 h-32 bg-yellow-500/10 rounded-full blur-2xl -mr-8 -mt-8 pointer-events-none"></div>
            <div className="flex justify-between items-start mb-4 relative z-10">
              <div className="bg-yellow-50 p-3 rounded-xl text-yellow-600"><AlertTriangle className="w-6 h-6"/></div>
            </div>
            <div className="relative z-10">
              <p className="text-xs text-gray-400 font-bold mb-1 uppercase tracking-widest">Pending Payments</p>
              <h3 className="text-3xl font-black text-dark">{stats?.pendingPayments || 0}</h3>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
          <div className="lg:col-span-2 bg-white rounded-[2.5rem] shadow-soft border border-gray-100 p-8">
            <h3 className="text-2xl font-bold text-dark mb-8">Revenue Overview</h3>
            <div className="h-[350px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#9ca3af', fontWeight: 600}} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#9ca3af', fontWeight: 600}} dx={-10} />
                  <Tooltip cursor={{stroke: '#f3f4f6', strokeWidth: 2}} contentStyle={{ borderRadius: '1.5rem', border: 'none', boxShadow: '0 10px 40px -10px rgba(0,0,0,0.1)', fontWeight: 'bold' }} />
                  <Line type="monotone" dataKey="revenue" stroke="#E23744" strokeWidth={4} dot={{r: 6, fill: '#E23744', strokeWidth: 3, stroke: '#fff'}} activeDot={{r: 8, strokeWidth: 0, fill: '#E23744'}} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
          
          <div className="bg-white rounded-[2.5rem] shadow-soft border border-gray-100 overflow-hidden flex flex-col h-full">
            <div className="p-8 border-b border-gray-50 flex justify-between items-center">
              <h3 className="text-xl font-bold text-dark flex items-center gap-3">
                <span className="relative flex h-4 w-4">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-4 w-4 bg-primary"></span>
                </span>
                Live Orders
              </h3>
            </div>
            <div className="overflow-y-auto flex-1 p-6 space-y-4 max-h-[350px] hide-scrollbar">
              {liveOrders.map(order => (
                <div key={order?._id || Math.random()} className="bg-gray-50 p-5 rounded-2xl border border-gray-100 hover:border-primary/30 transition-colors cursor-pointer group">
                  <div className="flex justify-between items-center mb-3">
                    <span className="font-black text-dark group-hover:text-primary transition-colors">Table {order?.table?.tableNumber || 'N/A'}</span>
                    <span className="px-3 py-1 text-[10px] font-bold rounded-full bg-blue-50 text-blue-600 uppercase tracking-widest border border-blue-100">
                      {order?.status || 'UNKNOWN'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="font-mono text-gray-400 font-bold">#{order?._id?.slice(-6)?.toUpperCase() || 'N/A'}</span>
                    <span className="font-black text-dark text-lg">{getCurrencySymbol()}{(order?.totalAmount || 0).toFixed(2)}</span>
                  </div>
                </div>
              ))}
              {liveOrders.length === 0 && (
                <div className="h-full flex flex-col items-center justify-center text-gray-300 p-8 text-center min-h-[250px]">
                  <Clock size={48} className="mb-4 opacity-20" />
                  <p className="font-medium">No active orders right now</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    );
  };

  const renderMenuManagement = () => (
    <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-white">
        <h3 className="text-xl font-bold text-dark">Menu Items</h3>
        <button onClick={() => setShowMenuForm(!showMenuForm)} className="bg-primary text-white px-4 py-2 rounded-xl flex items-center gap-2 text-sm font-bold">
          <Plus size={16}/> Add Item
        </button>
      </div>
      
      {showMenuForm && (
        <form onSubmit={handleMenuSubmit} className="p-6 bg-gray-50 border-b border-gray-100 grid grid-cols-1 md:grid-cols-2 gap-4">
          <input required type="text" placeholder="Name" className="p-3 rounded-xl border border-gray-200" value={menuFormData.name} onChange={e => setMenuFormData({...menuFormData, name: e.target.value})} />
          <input required type="number" placeholder="Price" step="0.01" className="p-3 rounded-xl border border-gray-200" value={menuFormData.price} onChange={e => setMenuFormData({...menuFormData, price: e.target.value})} />
          <div className="flex gap-2">
            <select required className="p-3 rounded-xl border border-gray-200 flex-1" value={menuFormData.categoryId} onChange={e => setMenuFormData({...menuFormData, categoryId: e.target.value})}>
              <option value="" disabled>Select Category</option>
              {categories.map(c => <option key={c._id} value={c._id}>{c.categoryName}</option>)}
            </select>
            <button type="button" onClick={() => { setActiveTab('categories'); setShowCategoryForm(true); }} className="bg-blue-50 text-blue-600 px-4 rounded-xl font-bold border border-blue-100 hover:bg-blue-100 transition whitespace-nowrap">
              + New
            </button>
          </div>
          <input type="text" placeholder="Description" className="p-3 rounded-xl border border-gray-200" value={menuFormData.description} onChange={e => setMenuFormData({...menuFormData, description: e.target.value})} />
          <input type="text" placeholder="Image URL (optional)" className="p-3 rounded-xl border border-gray-200" value={menuFormData.image} onChange={e => setMenuFormData({...menuFormData, image: e.target.value})} />
          <button type="submit" className="md:col-span-2 bg-dark text-white font-bold py-3 rounded-xl">Save Item</button>
        </form>
      )}

      <table className="w-full text-left">
        <thead>
          <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider">
            <th className="p-4">Name</th><th className="p-4">Category</th><th className="p-4">Price</th><th className="p-4">Availability</th><th className="p-4 text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {menuItems.map(item => (
            <tr key={item?._id || Math.random()} className="border-b border-gray-50">
              <td className="p-4 font-bold">
                {item?.name || 'Unnamed'}
                {!item?.isAvailable && <span className="ml-2 text-[10px] font-bold bg-red-100 text-red-600 px-2 py-0.5 rounded-full uppercase tracking-wider">Unavailable</span>}
              </td>
              <td className="p-4"><span className="bg-gray-100 text-gray-600 px-2 py-1 rounded text-xs font-bold">{item?.categoryName || item?.category || 'Uncategorized'}</span></td>
              <td className="p-4 font-bold text-primary">{getCurrencySymbol()}{(item?.price || 0).toFixed(2)}</td>
              <td className="p-4">
                <label className="flex items-center cursor-pointer">
                  <div className="relative">
                    <input type="checkbox" className="sr-only" checked={item?.isAvailable !== false} onChange={() => toggleMenuAvailability(item?._id)} />
                    <div className={`block w-10 h-6 rounded-full transition-colors ${item?.isAvailable !== false ? 'bg-green-500' : 'bg-red-500'}`}></div>
                    <div className={`dot absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition-transform ${item?.isAvailable !== false ? 'transform translate-x-4' : ''}`}></div>
                  </div>
                </label>
              </td>
              <td className="p-4 text-right">
                <button onClick={() => deleteMenu(item?._id)} className="text-red-500 p-2 hover:bg-red-50 rounded-lg"><Trash2 size={18}/></button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  const renderCategoriesManagement = () => (
    <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-white">
        <div>
          <h3 className="text-xl font-bold text-dark">Category Management</h3>
          <p className="text-sm text-gray-500 font-medium mt-1">Total Categories: {categories.length}</p>
        </div>
        <button onClick={() => setShowCategoryForm(!showCategoryForm)} className="bg-primary text-white px-4 py-2 rounded-xl flex items-center gap-2 text-sm font-bold">
          <Plus size={16}/> Add Category
        </button>
      </div>

      {showCategoryForm && (
        <form onSubmit={handleCategorySubmit} className="p-6 bg-gray-50 border-b border-gray-100 flex flex-col md:flex-row gap-4">
          <input required type="text" placeholder="Category Name (e.g. Starters, South Indian)" className="p-3 rounded-xl border border-gray-200 flex-1" value={categoryFormData.categoryName} onChange={e => setCategoryFormData({...categoryFormData, categoryName: e.target.value})} />
          <button type="submit" className="bg-dark text-white font-bold px-6 py-3 rounded-xl">Save Category</button>
        </form>
      )}

      <table className="w-full text-left">
        <thead>
          <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider">
            <th className="p-4">Category Name</th><th className="p-4">Created</th><th className="p-4 text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {categories.map(cat => (
            <tr key={cat._id} className="border-b border-gray-50">
              <td className="p-4 font-bold">{cat.categoryName}</td>
              <td className="p-4 text-sm text-gray-500">{new Date(cat.createdAt).toLocaleDateString()}</td>
              <td className="p-4 text-right">
                <button onClick={() => deleteCategory(cat._id)} className="text-red-500 p-2 hover:bg-red-50 rounded-lg" title="Delete Category"><Trash2 size={18}/></button>
              </td>
            </tr>
          ))}
          {categories.length === 0 && (
            <tr><td colSpan="3" className="p-8 text-center text-gray-500 font-medium">No categories found. Create one to get started.</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );

  const renderStaff = () => (
    <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-white">
        <h3 className="text-xl font-bold text-dark">Staff Directory</h3>
        <button onClick={() => setShowStaffForm(!showStaffForm)} className="bg-dark text-white px-4 py-2 rounded-xl flex items-center gap-2 text-sm font-bold">
          <Plus size={16}/> Add Staff
        </button>
      </div>

      {showStaffForm && (
        <form onSubmit={handleStaffSubmit} className="p-6 bg-gray-50 border-b border-gray-100 grid grid-cols-1 md:grid-cols-2 gap-4">
          <input required type="text" placeholder="Full Name" className="p-3 rounded-xl border border-gray-200" value={staffFormData.name} onChange={e => setStaffFormData({...staffFormData, name: e.target.value})} />
          <input required type="email" placeholder="Email Address" className="p-3 rounded-xl border border-gray-200" value={staffFormData.email} onChange={e => setStaffFormData({...staffFormData, email: e.target.value})} />
          <input required type="password" placeholder="Password" className="p-3 rounded-xl border border-gray-200" value={staffFormData.password} onChange={e => setStaffFormData({...staffFormData, password: e.target.value})} />
          <select className="p-3 rounded-xl border border-gray-200" value={staffFormData.role} onChange={e => setStaffFormData({...staffFormData, role: e.target.value})}>
            <option value="kitchen_staff">Kitchen Staff</option>
            <option value="admin">Admin</option>
          </select>
          <button type="submit" className="md:col-span-2 bg-primary text-white font-bold py-3 rounded-xl">Create Account</button>
        </form>
      )}

      <table className="w-full text-left">
        <thead>
          <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider">
            <th className="p-4">Name</th><th className="p-4">Email / Username</th><th className="p-4">Role</th><th className="p-4 text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {staff.map(user => (
            <tr key={user._id} className="border-b border-gray-50 hover:bg-gray-50 transition">
              <td className="p-4 font-bold">{user.name}</td>
              <td className="p-4 text-gray-500">{user.email || user.username}</td>
              <td className="p-4">
                <span className={`px-2 py-1 rounded text-xs font-bold ${user.role === 'admin' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
                  {user.role}
                </span>
              </td>
              <td className="p-4 text-right">
                <button 
                  onClick={() => deleteStaffMember(user._id)} 
                  disabled={deletingStaffId === user._id}
                  className="text-red-500 p-2 hover:bg-red-50 rounded-lg disabled:opacity-50 transition"
                  title="Delete Staff"
                >
                  {deletingStaffId === user._id ? <RefreshCw size={18} className="animate-spin" /> : <Trash2 size={18}/>}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  const renderTables = () => (
    <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-white">
        <h3 className="text-xl font-bold text-dark">Table & QR Management</h3>
        <button onClick={() => setShowTableForm(!showTableForm)} className="bg-primary text-white px-4 py-2 rounded-xl flex items-center gap-2 text-sm font-bold">
          <Plus size={16}/> Add Table
        </button>
      </div>

      {showTableForm && (
        <form onSubmit={handleTableSubmit} className="p-6 bg-gray-50 border-b border-gray-100 grid grid-cols-1 md:grid-cols-2 gap-4">
          <input required type="number" placeholder="Table Number" className="p-3 rounded-xl border border-gray-200" value={tableFormData.tableNumber} onChange={e => setTableFormData({...tableFormData, tableNumber: e.target.value})} />
          <input required type="number" placeholder="Capacity" className="p-3 rounded-xl border border-gray-200" value={tableFormData.capacity} onChange={e => setTableFormData({...tableFormData, capacity: e.target.value})} />
          <button type="submit" className="md:col-span-2 bg-dark text-white font-bold py-3 rounded-xl">Generate Table QR</button>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 p-6">
        {tables.map(table => (
          <div key={table._id} className="bg-gray-50 p-6 rounded-3xl border border-gray-200 flex flex-col items-center text-center relative hover:shadow-md transition">
            <span className={`absolute top-4 right-4 px-2 py-1 text-xs font-bold rounded-full ${table.status === 'occupied' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
              {table.status.toUpperCase()}
            </span>
            <div className="bg-white p-4 rounded-2xl shadow-sm mb-4 border border-gray-100">
              <QRCodeSVG value={getQRCodeUrl(table.qrCodeId)} size={120} />
            </div>
            <h3 className="text-2xl font-black text-dark mb-1">Table {table.tableNumber}</h3>
            <p className="text-xs font-bold text-gray-400 mb-4 break-all">{table.qrCodeId}</p>
            <a href={getQRCodeUrl(table.qrCodeId)} target="_blank" rel="noreferrer" className="w-full py-2 bg-white border border-gray-200 text-sm font-bold text-dark rounded-xl hover:bg-gray-100 transition flex items-center justify-center gap-2 mb-2">
              <QrCode size={16}/> Open Menu URL
            </a>
            <button onClick={() => deleteTable(table._id)} className="w-full py-2 bg-red-50 border border-red-100 text-sm font-bold text-red-500 rounded-xl hover:bg-red-100 transition flex items-center justify-center gap-2">
              <Trash2 size={14}/> Delete Table
            </button>
          </div>
        ))}
        {tables.length === 0 && <p className="col-span-full text-center text-gray-500 p-8">No tables configured. Please add tables to generate QR codes.</p>}
      </div>
    </div>
  );

  const renderAllOrders = () => (
    <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="p-6 border-b border-gray-100 bg-white">
        <h3 className="text-xl font-bold text-dark">Order History</h3>
      </div>
      <table className="w-full text-left">
        <thead>
          <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider">
            <th className="p-4">Date</th><th className="p-4">Order ID</th><th className="p-4">Table</th><th className="p-4">Amount</th><th className="p-4">Payment</th><th className="p-4">Status</th>
          </tr>
        </thead>
        <tbody>
          {allOrders.map(order => (
            <tr key={order?._id || Math.random()} className="border-b border-gray-50">
              <td className="p-4 text-sm text-gray-500">{order?.createdAt ? new Date(order.createdAt).toLocaleDateString() : 'N/A'}</td>
              <td className="p-4 text-sm font-mono text-gray-500">#{order?._id?.slice(-6)?.toUpperCase() || 'N/A'}</td>
              <td className="p-4 font-bold text-dark">Table {order?.table?.tableNumber || 'N/A'}</td>
              <td className="p-4 font-bold text-dark">{getCurrencySymbol()}{(order?.totalAmount || 0).toFixed(2)}</td>
              <td className="p-4 text-sm font-bold capitalize text-gray-600">{order?.paymentStatus || 'unpaid'}</td>
              <td className="p-4 text-sm font-bold capitalize text-gray-600">{order?.status || 'pending'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  const renderBilling = () => {
    const activeBills = allOrders.filter(o => o.paymentStatus !== 'paid');
    
    return (
      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-100 bg-white">
          <h3 className="text-xl font-bold text-dark">Active Bills</h3>
        </div>
        <table className="w-full text-left">
          <thead>
            <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider">
              <th className="p-4">Order ID</th><th className="p-4">Table</th><th className="p-4">Amount</th><th className="p-4">Status</th><th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {activeBills.map(order => (
              <tr key={order?._id || Math.random()} className="border-b border-gray-50 hover:bg-gray-50 transition">
                <td className="p-4 text-sm font-mono text-gray-500">#{order?._id?.slice(-6)?.toUpperCase() || 'N/A'}</td>
                <td className="p-4 font-bold text-dark">Table {order?.table?.tableNumber || 'N/A'}</td>
                <td className="p-4 font-bold text-dark">{getCurrencySymbol()}{(order?.totalAmount || 0).toFixed(2)}</td>
                <td className="p-4">
                  <span className="px-3 py-1 text-xs font-bold rounded-full bg-yellow-50 text-yellow-600 border border-yellow-100">
                    UNPAID
                  </span>
                </td>
                <td className="p-4 text-right">
                  <button onClick={() => markAsPaid(order._id)} className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-xl text-sm font-bold transition">
                    Mark as Paid
                  </button>
                </td>
              </tr>
            ))}
            {activeBills.length === 0 && (
              <tr><td colSpan="5" className="p-12 text-center text-gray-400 font-medium">No active bills currently.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    );
  };

  const renderFeedback = () => {
    const avgRating = feedbacks.length > 0 ? (feedbacks.reduce((sum, f) => sum + f.rating, 0) / feedbacks.length).toFixed(1) : 0;
    
    return (
      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-100 bg-white flex justify-between items-center">
          <h3 className="text-xl font-bold text-dark">Customer Feedback</h3>
          <div className="bg-yellow-50 text-yellow-700 px-4 py-2 rounded-xl font-bold flex items-center gap-2">
            ⭐ {avgRating} / 5.0 Average
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 p-6">
          {feedbacks.map(f => (
            <div key={f?._id || Math.random()} className="bg-gray-50 p-6 rounded-3xl border border-gray-100 flex flex-col gap-3">
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-bold text-dark">{f?.customerName || 'Guest'}</p>
                  <p className="text-xs text-gray-400">{f?.createdAt ? new Date(f.createdAt).toLocaleDateString() : 'N/A'}</p>
                </div>
                <div className="text-yellow-400 text-lg">{'★'.repeat(f?.rating || 0)}{'☆'.repeat(5 - (f?.rating || 0))}</div>
              </div>
              <p className="text-sm text-gray-600 italic">"{f?.comment || 'No comment provided.'}"</p>
            </div>
          ))}
          {feedbacks.length === 0 && (
            <div className="col-span-full text-center p-12 text-gray-400 font-medium">No feedback received yet.</div>
          )}
        </div>
      </div>
    );
  };

  const renderSettings = () => (
    <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden max-w-4xl">
      <div className="p-6 border-b border-gray-100 bg-white">
        <h3 className="text-xl font-bold text-dark">Advanced Settings</h3>
      </div>
      <form onSubmit={updateSettingsSubmit} className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-bold text-gray-600 mb-2">Restaurant Name</label>
          <input type="text" className="w-full p-4 rounded-xl border border-gray-200" value={settingsData.restaurantName} onChange={e => setSettingsData({...settingsData, restaurantName: e.target.value})} />
        </div>
        <div>
          <label className="block text-sm font-bold text-gray-600 mb-2">Admin Name</label>
          <input type="text" className="w-full p-4 rounded-xl border border-gray-200" value={settingsData.name} onChange={e => setSettingsData({...settingsData, name: e.target.value})} />
        </div>
        <div>
          <label className="block text-sm font-bold text-gray-600 mb-2">Email</label>
          <input type="email" className="w-full p-4 rounded-xl border border-gray-200" value={settingsData.email} onChange={e => setSettingsData({...settingsData, email: e.target.value})} />
        </div>
        <div>
          <label className="block text-sm font-bold text-gray-600 mb-2">Contact Number</label>
          <input type="text" className="w-full p-4 rounded-xl border border-gray-200" value={settingsData.contactNumber} onChange={e => setSettingsData({...settingsData, contactNumber: e.target.value})} />
        </div>
        <div className="md:col-span-2">
          <label className="block text-sm font-bold text-gray-600 mb-2">Address</label>
          <input type="text" className="w-full p-4 rounded-xl border border-gray-200" value={settingsData.address} onChange={e => setSettingsData({...settingsData, address: e.target.value})} />
        </div>
        <div>
          <label className="block text-sm font-bold text-gray-600 mb-2">Opening Time</label>
          <input type="time" className="w-full p-4 rounded-xl border border-gray-200" value={settingsData.openingTime} onChange={e => setSettingsData({...settingsData, openingTime: e.target.value})} />
        </div>
        <div>
          <label className="block text-sm font-bold text-gray-600 mb-2">Closing Time</label>
          <input type="time" className="w-full p-4 rounded-xl border border-gray-200" value={settingsData.closingTime} onChange={e => setSettingsData({...settingsData, closingTime: e.target.value})} />
        </div>
        <div>
          <label className="block text-sm font-bold text-gray-600 mb-2">Theme Color</label>
          <div className="flex items-center gap-4">
            <input type="color" className="p-1 rounded-xl h-14 w-14 cursor-pointer border border-gray-200" value={settingsData.themeColor} onChange={e => setSettingsData({...settingsData, themeColor: e.target.value})} />
            <span className="text-gray-500 font-mono">{settingsData.themeColor}</span>
          </div>
        </div>
        <div>
          <label className="block text-sm font-bold text-gray-600 mb-2">Display Currency</label>
          <select className="w-full p-4 rounded-xl border border-gray-200" value={settingsData.currency} onChange={e => setSettingsData({...settingsData, currency: e.target.value})}>
            <option value="INR">INR (₹)</option>
            <option value="USD">USD ($)</option>
            <option value="EUR">EUR (€)</option>
            <option value="GBP">GBP (£)</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-bold text-gray-600 mb-2">Logo URL (Optional)</label>
          <input type="text" className="w-full p-4 rounded-xl border border-gray-200" value={settingsData.logo} onChange={e => setSettingsData({...settingsData, logo: e.target.value})} placeholder="https://example.com/logo.png" />
        </div>
        <div>
          <label className="block text-sm font-bold text-gray-600 mb-2">Change Password (Leave blank to keep)</label>
          <input type="password" className="w-full p-4 rounded-xl border border-gray-200" value={settingsData.newPassword} onChange={e => setSettingsData({...settingsData, newPassword: e.target.value})} placeholder="New Password" />
        </div>
        <div className="flex items-center gap-4 p-4 border border-gray-200 rounded-xl bg-gray-50">
          <input type="checkbox" id="taxEnabled" className="w-5 h-5 text-primary rounded" checked={settingsData.taxEnabled} onChange={e => setSettingsData({...settingsData, taxEnabled: e.target.checked})} />
          <label htmlFor="taxEnabled" className="font-bold text-gray-700">Enable Tax</label>
          {settingsData.taxEnabled && (
            <input type="number" step="0.1" className="p-2 border border-gray-300 rounded-lg w-24 ml-auto" value={settingsData.taxRate} onChange={e => setSettingsData({...settingsData, taxRate: e.target.value})} placeholder="Tax %" />
          )}
        </div>
        <div className="flex items-center gap-4 p-4 border border-gray-200 rounded-xl bg-gray-50">
          <input type="checkbox" id="notifEnabled" className="w-5 h-5 text-primary rounded" checked={settingsData.notificationsEnabled} onChange={e => setSettingsData({...settingsData, notificationsEnabled: e.target.checked})} />
          <label htmlFor="notifEnabled" className="font-bold text-gray-700">Enable Notifications</label>
        </div>
        <div className="md:col-span-2">
          <button type="submit" className="w-full bg-dark text-white font-bold py-4 rounded-xl hover:bg-black transition">
            Save All Settings
          </button>
        </div>
      </form>
    </div>
  );

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-light">
        <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!adminInfo?.businessId && !isLoading) {
    return (
      <div className="min-h-screen bg-light flex flex-col items-center justify-center p-4">
        <div className="bg-white p-8 rounded-3xl shadow-xl max-w-md w-full text-center">
          <AlertTriangle className="w-16 h-16 text-yellow-500 mx-auto mb-4" />
          <h2 className="text-2xl font-black text-dark mb-2">Business Account Incomplete</h2>
          <p className="text-gray-500 mb-6">Your business account requires a Business ID. Please re-authenticate or contact support.</p>
          <button onClick={() => { localStorage.clear(); navigate('/admin/auth'); }} className="bg-dark text-white font-bold py-3 px-6 rounded-xl w-full">
            Back to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-light">
      <aside className="w-72 bg-dark text-white hidden md:flex flex-col relative m-4 rounded-[2.5rem] shadow-2xl overflow-hidden">
        <div className="absolute top-[-20%] left-[-20%] w-64 h-64 bg-primary/20 rounded-full blur-3xl pointer-events-none"></div>
        <div className="p-8 relative z-10">
          <div className="flex items-center gap-3 mb-6">
            <div className="bg-gradient-to-tr from-primary to-orange-500 p-3 rounded-2xl shadow-lg shadow-primary/30"><UtensilsCrossed className="text-white w-7 h-7" /></div>
            <h1 className="text-3xl font-black tracking-tighter">Table <span className="text-primary">Bite</span></h1>
          </div>
          <p className="text-xs text-gray-400 font-bold pl-2 uppercase tracking-widest">{adminInfo?.name || 'Admin'}</p>
          {adminInfo?.businessId && (
            <p className="text-sm text-primary font-black mt-2 pl-2">ID: {adminInfo.businessId}</p>
          )}
        </div>
        <nav className="flex-1 px-4 space-y-2 overflow-y-auto hide-scrollbar relative z-10 pb-24">
          {[
            { id: 'dashboard', icon: LayoutDashboard, label: 'Dashboard' },
            { id: 'orders', icon: Receipt, label: 'All Orders' },
            { id: 'categories', icon: List, label: 'Categories' },
            { id: 'menu', icon: UtensilsCrossed, label: 'Menu Items' },
            { id: 'tables', icon: GripHorizontal, label: 'Tables' },
            { id: 'billing', icon: CreditCard, label: 'Billing' },
            { id: 'feedback', icon: MessageSquare, label: 'Feedback' },
            { id: 'staff', icon: Users, label: 'Staff' },
            { id: 'settings', icon: Settings, label: 'Settings' }
          ].map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`w-full flex items-center justify-between px-4 py-4 rounded-2xl transition-all font-bold ${activeTab === tab.id ? 'bg-primary text-white shadow-lg shadow-primary/30' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}>
              <div className="flex items-center gap-3">
                <tab.icon size={20} className={activeTab === tab.id ? "text-white" : "text-gray-500"} /> 
                {tab.label}
              </div>
              {activeTab === tab.id && <ChevronRight size={16} className="opacity-50" />}
            </button>
          ))}
          <div className="my-6 border-t border-white/5 mx-4"></div>
          <a
            href={`/kitchen?restaurantId=${adminInfo?.restaurantId || ''}`}
            target="_blank"
            rel="noreferrer"
            className="w-full flex items-center gap-3 px-4 py-4 rounded-2xl transition-all font-bold text-gray-400 hover:text-white hover:bg-white/5"
          >
            <ChefHat size={20} className="text-orange-500" /> Kitchen View
          </a>
        </nav>
        <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-dark to-transparent z-10">
          <button onClick={() => { 
            console.log('AdminDashboard: Logging out...');
            localStorage.removeItem('token'); 
            localStorage.removeItem('adminRole'); 
            navigate('/admin/auth'); 
          }} className="w-full flex items-center justify-center gap-2 px-4 py-4 rounded-2xl transition-all font-bold text-red-400 hover:text-white bg-red-500/10 hover:bg-red-500">
            <LogOut size={18} /> Logout
          </button>
        </div>
      </aside>

      <main className="flex-1 p-8 overflow-y-auto">
        <header className="mb-8 flex justify-between items-center">
          <h2 className="text-3xl font-extrabold text-dark tracking-tight capitalize">{activeTab.replace('_', ' ')}</h2>
          {adminInfo?.businessId && (
            <div className="bg-white px-4 py-2 rounded-2xl border border-gray-100 text-sm font-bold text-gray-500 shadow-sm flex items-center gap-2">
              Business ID: <span className="text-primary font-extrabold">{adminInfo.businessId}</span>
            </div>
          )}
        </header>

        {activeTab === 'dashboard' && renderDashboard()}
        {activeTab === 'categories' && renderCategoriesManagement()}
        {activeTab === 'menu' && renderMenuManagement()}
        {activeTab === 'staff' && renderStaff()}
        {activeTab === 'tables' && renderTables()}
        {activeTab === 'orders' && renderAllOrders()}
        {activeTab === 'billing' && renderBilling()}
        {activeTab === 'feedback' && renderFeedback()}
        {activeTab === 'settings' && renderSettings()}
      </main>
    </div>
  );
};

export default AdminDashboard;
