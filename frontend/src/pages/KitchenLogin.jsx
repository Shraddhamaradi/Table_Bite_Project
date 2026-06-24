import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { ChefHat, AlertCircle, Lock, User, Briefcase, RefreshCw } from 'lucide-react';
import { useCurrency } from '../context/CurrencyContext';

const KitchenLogin = () => {
  const [formData, setFormData] = useState({ businessId: '', email: '', password: '' });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();
  const { setCurrency } = useCurrency();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const res = await api.post('/kitchen/login', formData);
      if (res.data.success) {
        localStorage.setItem('token', res.data.token);
        localStorage.setItem('adminRole', res.data.kitchenStaff.role);
        localStorage.setItem('businessId', res.data.kitchenStaff.businessId);
        localStorage.setItem('restaurantId', res.data.kitchenStaff.restaurant);
        if (res.data.currency) {
          setCurrency(res.data.currency);
        }
        
        navigate('/kitchen');
      } else {
        setError(res.data.message || 'Login failed');
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Login failed. Please check your credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-gray-100 p-8">
        <div className="text-center mb-8">
          <div className="w-20 h-20 bg-orange-100 text-orange-500 rounded-3xl flex items-center justify-center mx-auto mb-4 shadow-inner">
            <ChefHat size={40} />
          </div>
          <h2 className="text-3xl font-extrabold text-dark tracking-tight">Kitchen Staff Login</h2>
          <p className="text-sm text-gray-500 font-medium mt-1">Enter your assigned business ID and staff credentials</p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-100 text-red-600 rounded-2xl flex items-center gap-3 text-sm font-semibold animate-shake">
            <AlertCircle size={20} className="flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Business ID</label>
            <div className="relative flex items-center">
              <Briefcase size={20} className="absolute left-4 text-gray-400" />
              <input
                required
                type="text"
                placeholder="e.g. BIZ_DEMO_123"
                value={formData.businessId}
                onChange={(e) => setFormData({ ...formData, businessId: e.target.value })}
                className="w-full pl-12 pr-4 py-4 bg-gray-50 border border-gray-200 rounded-2xl text-dark font-medium focus:bg-white focus:border-orange-500 focus:outline-none transition"
              />
            </div>
            <p className="text-xs text-gray-400 mt-1 pl-1">Demo Business ID: BIZ_DEMO_123</p>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Staff Email or Username</label>
            <div className="relative flex items-center">
              <User size={20} className="absolute left-4 text-gray-400" />
              <input
                required
                type="text"
                placeholder="e.g. kitchen@tablebite.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full pl-12 pr-4 py-4 bg-gray-50 border border-gray-200 rounded-2xl text-dark font-medium focus:bg-white focus:border-orange-500 focus:outline-none transition"
              />
            </div>
            <p className="text-xs text-gray-400 mt-1 pl-1">Demo Email: kitchen@tablebite.com</p>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Password</label>
            <div className="relative flex items-center">
              <Lock size={20} className="absolute left-4 text-gray-400" />
              <input
                required
                type="password"
                placeholder="••••••••"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="w-full pl-12 pr-4 py-4 bg-gray-50 border border-gray-200 rounded-2xl text-dark font-medium focus:bg-white focus:border-orange-500 focus:outline-none transition"
              />
            </div>
            <p className="text-xs text-gray-400 mt-1 pl-1">Demo Password: demo123</p>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-4 bg-orange-500 hover:bg-orange-600 active:bg-orange-700 text-white font-bold rounded-2xl shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:pointer-events-none"
          >
            {isLoading ? <RefreshCw size={20} className="animate-spin" /> : <ChefHat size={20} />}
            {isLoading ? 'Authenticating...' : 'Access Kitchen Dashboard'}
          </button>
        </form>

        <div className="mt-8 text-center border-t border-gray-100 pt-6">
          <a href="/" className="text-sm font-bold text-gray-500 hover:text-dark transition">
            ← Back to Landing Page
          </a>
        </div>
      </div>
    </div>
  );
};

export default KitchenLogin;
