import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { UtensilsCrossed, ArrowRight, UserPlus, LogIn, AlertCircle } from 'lucide-react';
import { useCurrency } from '../context/CurrencyContext';

const AdminAuth = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    restaurantName: ''
  });
  const [error, setError] = useState('');
  const [registeredId, setRegisteredId] = useState('');
  const navigate = useNavigate();
  const { setCurrency } = useCurrency();

  React.useEffect(() => {
    const token = localStorage.getItem('token');
    console.log('AdminAuth: Checking existing token:', token ? 'Found' : 'Not found');
    if (token && !registeredId) {
      navigate('/admin');
    }
  }, [navigate, registeredId]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (isLogin) {
        console.log('Attempting admin login...');
        const res = await api.post('/auth/admin/login', {
          email: formData.email,
          password: formData.password
        });
        console.log('Login successful, saving credentials');
        localStorage.setItem('token', res.data.token);
        localStorage.setItem('adminRole', res.data.role);
        if (res.data.businessId) {
          localStorage.setItem('businessId', res.data.businessId);
        }
        if (res.data.currency) {
          setCurrency(res.data.currency);
        }
        navigate('/admin');
      } else {
        console.log('Attempting admin registration...');
        const res = await api.post('/auth/admin/register', formData);
        console.log('Registration response:', res.data);
        
        if (res.data && res.data.token) {
          console.log('Registration successful, saving credentials');
          localStorage.setItem('token', res.data.token);
          localStorage.setItem('adminRole', res.data.admin?.role || 'admin');
          if (res.data.currency) {
            setCurrency(res.data.currency);
          }
          if (res.data.businessId) {
            localStorage.setItem('businessId', res.data.businessId);
            setRegisteredId(res.data.businessId);
          } else {
            navigate('/admin');
          }
        } else {
          console.error('Registration failed: No token received in response');
          setError('Registration failed. Please try logging in.');
          setIsLogin(true);
        }
      }
    } catch (err) {
      console.error('Auth error:', err.response?.data || err.message);
      setError(err.response?.data?.message || 'An error occurred. Please try again.');
    }
  };

  if (registeredId) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden">
          <div className="bg-primary p-8 text-center text-white">
            <div className="w-16 h-16 bg-white bg-opacity-20 rounded-2xl mx-auto flex items-center justify-center mb-4 shadow-lg rotate-12">
              <UserPlus className="text-white w-8 h-8 -rotate-12" />
            </div>
            <h2 className="text-3xl font-black mb-2">Account Created!</h2>
            <p className="text-white text-opacity-80 font-medium">Your Table Bite restaurant is ready.</p>
          </div>
          
          <div className="p-8 text-center bg-white">
            <p className="text-gray-500 font-bold mb-4">
              Here is your automatically generated unique Business ID:
            </p>
            
            <div className="bg-gray-50 border border-gray-200 rounded-2xl p-6 mb-6 shadow-inner">
              <span className="text-4xl font-extrabold text-primary tracking-widest">{registeredId}</span>
            </div>

            <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4 mb-6 text-left flex items-start gap-3">
              <AlertCircle size={24} className="text-amber-600 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-amber-700 font-semibold leading-relaxed">
                Please save this Business ID. Your kitchen staff will need it along with their email/name and password to log in.
              </p>
            </div>

            <button 
              onClick={() => {
                setRegisteredId('');
                navigate('/admin');
              }}
              className="w-full py-4 bg-dark text-white rounded-xl font-bold text-lg flex items-center justify-center gap-2 hover:bg-opacity-90 transition shadow-md hover:shadow-lg"
            >
              Go to Dashboard <ArrowRight size={20} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden">
        <div className="bg-dark p-8 text-center">
          <div className="w-16 h-16 bg-primary rounded-2xl mx-auto flex items-center justify-center mb-4 shadow-lg rotate-12">
            <UtensilsCrossed className="text-white w-8 h-8 -rotate-12" />
          </div>
          <h2 className="text-3xl font-black text-white mb-2">Table Bite Admin</h2>
          <p className="text-gray-400 font-medium">{isLogin ? 'Welcome back! Login to your dashboard.' : 'Create your restaurant account.'}</p>
        </div>
        
        <div className="p-8 bg-white">
          {error && (
            <div className="bg-red-50 text-red-600 p-4 rounded-xl mb-6 text-sm font-bold text-center border border-red-100">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">Full Name</label>
                  <input required type="text" name="name" value={formData.name} onChange={handleChange} className="w-full p-4 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition" placeholder="John Doe" />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">Restaurant Name</label>
                  <input required type="text" name="restaurantName" value={formData.restaurantName} onChange={handleChange} className="w-full p-4 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition" placeholder="Bite Bistro" />
                </div>
              </>
            )}
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">Email Address</label>
              <input required type="email" name="email" value={formData.email} onChange={handleChange} className="w-full p-4 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition" placeholder="admin@example.com" />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">Password</label>
              <input required type="password" name="password" value={formData.password} onChange={handleChange} className="w-full p-4 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition" placeholder="••••••••" />
            </div>

            <button type="submit" className="w-full py-4 bg-primary text-white rounded-xl font-bold text-lg flex items-center justify-center gap-2 hover:bg-opacity-90 transition mt-6 shadow-md hover:shadow-lg">
              {isLogin ? <><LogIn size={20} /> Login</> : <><UserPlus size={20} /> Create Account</>}
            </button>
          </form>

          <div className="mt-8 text-center">
            <button onClick={() => {setIsLogin(!isLogin); setError('');}} className="text-gray-500 hover:text-dark font-medium text-sm transition flex items-center justify-center gap-1 mx-auto">
              {isLogin ? "Don't have an account? Register" : "Already have an account? Login"} <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminAuth;
