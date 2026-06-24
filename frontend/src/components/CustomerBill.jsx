import { useState, useEffect } from 'react';
import axios from 'axios';
import { X, CheckCircle, Receipt, DollarSign, Star, UtensilsCrossed } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useCurrency } from '../context/CurrencyContext';

const API_URL = import.meta.env.VITE_API_URL || `${window.location.protocol}//${window.location.hostname}:5000/api`;

const CustomerBill = ({ tableId, restaurantId, onClose, socket }) => {
  const [billData, setBillData] = useState(null);
  const { getCurrencySymbol } = useCurrency();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [feedback, setFeedback] = useState({ rating: 5, comment: '', customerName: '' });
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);

  const fetchBill = async () => {
    try {
      const res = await axios.get(`${API_URL}/orders/table/${tableId}/bill`);
      setBillData(res.data.order);
      setError(null);
      if (res.data.order.paymentStatus === 'paid') {
        setShowFeedback(true);
        sessionStorage.removeItem(`session_${tableId}`);
      }
    } catch (error) {
      if (error.response && error.response.status === 404) {
        setError('No active bill found for this table.');
      } else {
        setError('Failed to load bill.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchBill();

    if (socket) {
      socket.on('order_updated', (updatedOrder) => {
        if (billData && updatedOrder._id === billData._id) {
          setBillData(updatedOrder);
        }
      });
      socket.on('payment_confirmed', (updatedOrder) => {
        if (billData && updatedOrder._id === billData._id) {
          setBillData(updatedOrder);
          setShowFeedback(true);
          sessionStorage.removeItem(`session_${tableId}`);
        }
      });
      socket.on('session_cleared', () => {
        sessionStorage.removeItem(`session_${tableId}`);
      });
    }

    // Prevent scrolling
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = 'auto';
      if (socket) {
        socket.off('order_updated');
        socket.off('payment_confirmed');
        socket.off('session_cleared');
      }
    };
  }, [tableId, socket, billData?._id]);

  const submitFeedback = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_URL}/feedback`, {
        restaurantId,
        orderId: billData._id,
        ...feedback
      });
      setFeedbackSubmitted(true);
    } catch (err) {
      alert('Failed to submit feedback');
    }
  };

  return (
    <div className="fixed inset-0 bg-dark/60 backdrop-blur-sm z-50 flex justify-center items-end sm:items-center">
      <motion.div 
        initial={{ y: '100%', opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className="bg-white w-full sm:w-[500px] rounded-t-[2.5rem] sm:rounded-[2.5rem] h-[90vh] sm:h-auto sm:max-h-[90vh] flex flex-col overflow-hidden shadow-2xl relative"
      >
        <div className="p-6 md:p-8 flex justify-between items-center bg-white relative z-10 shadow-sm">
          <h2 className="text-3xl font-black flex items-center gap-3 text-dark tracking-tighter">
            <div className="bg-primary/10 p-2.5 rounded-2xl text-primary"><Receipt size={24} /></div> Digital Bill
          </h2>
          <button onClick={onClose} className="p-3 bg-gray-50 rounded-full hover:bg-gray-100 text-gray-500 transition-colors">
            <X size={20} strokeWidth={3} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 md:p-8 bg-gray-50 hide-scrollbar">
          {isLoading ? (
            <div className="flex flex-col justify-center items-center h-48">
              <div className="w-10 h-10 border-4 border-gray-200 border-t-primary rounded-full animate-spin mb-4"></div>
              <p className="text-gray-400 font-bold tracking-widest uppercase text-xs animate-pulse">Generating Receipt</p>
            </div>
          ) : error ? (
            <div className="text-center py-16 flex flex-col items-center">
              <Receipt size={64} className="text-gray-300 mb-6" />
              <p className="text-xl font-bold text-gray-400 max-w-xs">{error}</p>
            </div>
          ) : billData ? (
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
              <AnimatePresence mode="wait">
                {!showFeedback ? (
                  <motion.div 
                    key="bill"
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, y: -20 }}
                  >
                    <div className="text-center mb-8 pb-8 border-b border-dashed border-gray-200">
                      <UtensilsCrossed size={32} className="text-gray-300 mx-auto mb-2" />
                      <p className="text-sm text-gray-400 font-bold uppercase tracking-widest">Order Receipt</p>
                      <p className="text-xs text-gray-400 mt-1 font-mono">#{billData._id.slice(-6).toUpperCase()}</p>
                    </div>
                    
                    <div className="space-y-5 mb-8">
                      {billData.items.map((item, index) => (
                        <div key={index} className="flex justify-between items-start">
                          <div className="flex gap-4">
                            <div className="w-8 h-8 bg-gray-50 rounded-xl flex items-center justify-center font-black text-sm text-dark border border-gray-100 shrink-0">
                              {item.quantity}x
                            </div>
                            <div>
                              <p className="font-bold text-dark text-lg leading-tight">{item.menuItem?.name || 'Item'}</p>
                              <p className="text-sm text-gray-400 font-bold">{getCurrencySymbol()}{item.menuItem?.price}</p>
                            </div>
                          </div>
                          <p className="font-black text-dark text-lg">{getCurrencySymbol()}{(item.quantity * (item.menuItem?.price || 0)).toFixed(2)}</p>
                        </div>
                      ))}
                    </div>
                    
                    <div className="border-t-[3px] border-dotted border-gray-200 pt-6 mt-6">
                      <div className="flex justify-between items-center text-xl font-black mb-1">
                        <span className="text-dark">Total Amount</span>
                        <span className="text-4xl text-primary tracking-tighter">{getCurrencySymbol()}{billData.totalAmount.toFixed(2)}</span>
                      </div>
                    </div>
                    
                    {billData.paymentStatus === 'unpaid' && (
                      <div className="mt-8 bg-blue-50/50 p-5 rounded-2xl border border-blue-100">
                        <p className="text-blue-600 text-sm font-bold text-center flex flex-col sm:flex-row items-center justify-center gap-2">
                          <DollarSign size={20} className="bg-blue-100 p-1 rounded-full" /> 
                          Please pay at the counter or to the staff.
                        </p>
                      </div>
                    )}
                  </motion.div>
                ) : (
                  <motion.div 
                    key="feedback"
                    initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                  >
                    <div className="text-center mb-8">
                      <div className="w-20 h-20 bg-green-50 text-green-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner shadow-green-500/20">
                        <CheckCircle size={40} strokeWidth={3} />
                      </div>
                      <h3 className="text-3xl font-black text-dark tracking-tight">Payment Confirmed!</h3>
                      <p className="text-gray-500 font-medium mt-2">Thank you for dining with us.</p>
                    </div>
                    
                    {!feedbackSubmitted ? (
                      <form onSubmit={submitFeedback} className="bg-gray-50 p-6 rounded-[2rem] border border-gray-100 shadow-inner">
                        <h4 className="font-black mb-6 text-center text-dark">Rate your experience</h4>
                        <div className="flex justify-center gap-3 mb-8">
                          {[1, 2, 3, 4, 5].map(star => (
                            <button
                              type="button"
                              key={star}
                              onClick={() => setFeedback({ ...feedback, rating: star })}
                              className={`p-1 transition-transform hover:scale-125 ${feedback.rating >= star ? 'text-yellow-400' : 'text-gray-200'}`}
                            >
                              <Star fill="currentColor" size={40} />
                            </button>
                          ))}
                        </div>
                        <input
                          type="text"
                          placeholder="Your Name (Optional)"
                          className="w-full p-4 rounded-2xl border border-gray-200 mb-4 font-bold text-dark focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all"
                          value={feedback.customerName}
                          onChange={e => setFeedback({ ...feedback, customerName: e.target.value })}
                        />
                        <textarea
                          placeholder="Tell us what you loved... (Optional)"
                          className="w-full p-4 rounded-2xl border border-gray-200 mb-6 h-32 font-medium text-dark focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all resize-none"
                          value={feedback.comment}
                          onChange={e => setFeedback({ ...feedback, comment: e.target.value })}
                        ></textarea>
                        <button type="submit" className="w-full bg-dark text-white font-black py-4 rounded-2xl hover:bg-black transition-all shadow-lg hover:-translate-y-1 uppercase tracking-widest">
                          Submit Feedback
                        </button>
                      </form>
                    ) : (
                      <motion.div 
                        initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
                        className="bg-green-50 p-8 rounded-[2rem] border border-green-100 text-center shadow-inner"
                      >
                        <Star className="text-green-500 w-12 h-12 mx-auto mb-4" fill="currentColor" />
                        <p className="font-black text-2xl text-green-700 mb-2">Feedback Received!</p>
                        <p className="font-medium text-green-600/70">We appreciate your response. Have a great day!</p>
                      </motion.div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : null}
        </div>
      </motion.div>
    </div>
  );
};

export default CustomerBill;
