import { useEffect } from 'react';
import { X, Minus, Plus, ShoppingBag, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { useCurrency } from '../context/CurrencyContext';

const Cart = ({ cart, onClose, onUpdateQuantity, onCheckout, isPlacingOrder }) => {
  const { getCurrencySymbol } = useCurrency();
  const total = cart.reduce((sum, item) => sum + (item.menuItem.price * item.quantity), 0);

  // Prevent background scrolling when cart is open
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = 'auto';
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-dark/60 backdrop-blur-sm">
      <motion.div 
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col rounded-l-[2rem] overflow-hidden"
      >
        <div className="p-6 md:p-8 flex justify-between items-center bg-white relative z-10 shadow-sm">
          <h2 className="text-3xl font-black flex items-center gap-3 text-dark tracking-tighter">
            <div className="bg-primary/10 p-2.5 rounded-2xl text-primary"><ShoppingBag size={24} /></div> Your Order
          </h2>
          <button onClick={onClose} className="p-3 bg-gray-50 rounded-full hover:bg-gray-100 text-gray-500 transition-colors">
            <X size={20} strokeWidth={3} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 md:p-8 hide-scrollbar">
          {cart.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-gray-400">
              <ShoppingBag className="w-24 h-24 mb-6 opacity-20" />
              <p className="text-2xl font-black text-gray-300">Your cart is empty</p>
              <button onClick={onClose} className="mt-6 text-primary font-bold hover:underline">Continue Browsing</button>
            </div>
          ) : (
            <ul className="space-y-6">
              {cart.map((item) => (
                <li key={item.menuItem._id} className="flex gap-5 items-center group">
                  <div className="w-24 h-24 rounded-2xl overflow-hidden bg-gray-100 shrink-0 shadow-inner">
                    <img 
                      src={item.menuItem.image || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?ixlib=rb-4.0.3"} 
                      alt={item.menuItem.name}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    />
                  </div>
                  <div className="flex-1 flex flex-col justify-between py-1">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-bold text-dark text-lg leading-tight pr-2">{item.menuItem.name}</h3>
                      <span className="font-black text-primary">{getCurrencySymbol()}{(item.menuItem.price * item.quantity).toFixed(2)}</span>
                    </div>
                    <div className="flex items-center gap-4 bg-gray-50 w-fit p-1 rounded-full border border-gray-100">
                      <button 
                        onClick={() => onUpdateQuantity(item.menuItem._id, -1)}
                        className="w-8 h-8 flex items-center justify-center bg-white rounded-full shadow-sm hover:text-primary transition-colors text-dark"
                      >
                        <Minus size={16} strokeWidth={3} />
                      </button>
                      <span className="font-black w-4 text-center">{item.quantity}</span>
                      <button 
                        onClick={() => onUpdateQuantity(item.menuItem._id, 1)}
                        className="w-8 h-8 flex items-center justify-center bg-white rounded-full shadow-sm hover:text-primary transition-colors text-dark"
                      >
                        <Plus size={16} strokeWidth={3} />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {cart.length > 0 && (
          <div className="p-6 md:p-8 bg-white border-t border-gray-100 rounded-t-[2.5rem] shadow-[0_-10px_40px_rgba(0,0,0,0.05)] relative z-10">
            <div className="flex justify-between items-center mb-6 px-2">
              <span className="text-gray-500 font-bold uppercase tracking-widest text-sm">Total Amount</span>
              <span className="text-4xl font-black text-dark tracking-tighter">{getCurrencySymbol()}{total.toFixed(2)}</span>
            </div>
            <button 
              onClick={onCheckout}
              disabled={isPlacingOrder}
              className={`w-full font-black py-5 rounded-2xl shadow-xl transition-all flex justify-center items-center gap-3 text-lg uppercase tracking-wider ${
                isPlacingOrder ? 'bg-gray-200 text-gray-400 cursor-not-allowed shadow-none' : 'bg-primary hover:bg-orange-600 text-white hover:-translate-y-1 hover:shadow-primary/30'
              }`}
            >
              {isPlacingOrder ? (
                <>
                  <div className="w-6 h-6 border-4 border-gray-400 border-t-transparent rounded-full animate-spin"></div>
                  Placing Order...
                </>
              ) : (
                <>Place Order <ArrowRight size={20} strokeWidth={3} /></>
              )}
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default Cart;
