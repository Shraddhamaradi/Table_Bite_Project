
import { Plus } from 'lucide-react';
import { motion } from 'framer-motion';
import { useCurrency } from '../context/CurrencyContext';

const MenuCard = ({ item, onAdd }) => {
  const { getCurrencySymbol } = useCurrency();
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={item.isAvailable !== false ? { y: -5 } : {}}
      className={`bg-white rounded-[2rem] shadow-soft transition-all border border-gray-100 overflow-hidden flex flex-col group relative ${item.isAvailable !== false ? 'hover:shadow-xl' : 'opacity-70 grayscale-[50%]'}`}
    >
      <div className="w-full h-56 bg-gray-100 relative overflow-hidden">
        <img 
          src={item.image || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80"} 
          alt={item.name} 
          className={`w-full h-full object-cover transition-transform duration-700 ${item.isAvailable !== false ? 'group-hover:scale-110' : ''}`}
        />
        <div className="absolute top-4 left-4 flex gap-2">
          <div className="bg-white/80 backdrop-blur-md px-3 py-1 rounded-full text-xs font-bold text-dark shadow-sm">
            {item.categoryName || item.category || 'Category'}
          </div>
          {item.isAvailable === false && (
            <div className="bg-red-500/90 backdrop-blur-md px-3 py-1 rounded-full text-xs font-black text-white shadow-sm uppercase tracking-widest">
              Sold Out
            </div>
          )}
        </div>
      </div>
      <div className="p-6 flex flex-col flex-grow bg-white relative z-10 rounded-t-[2rem] -mt-6">
        <div className="flex justify-between items-start mb-2">
          <h3 className="text-xl font-black text-dark pr-4">{item.name}</h3>
          <span className="font-black text-xl text-primary shrink-0">{getCurrencySymbol()}{item.price.toFixed(2)}</span>
        </div>
        <p className="text-gray-500 font-medium mb-6 line-clamp-2">{item.description}</p>
        <div className="mt-auto">
          <button 
            onClick={item.isAvailable !== false ? onAdd : undefined}
            disabled={item.isAvailable === false}
            className={`w-full flex items-center justify-center gap-2 px-6 py-4 rounded-2xl font-bold transition-all duration-300 ${
              item.isAvailable !== false 
                ? 'bg-gray-50 hover:bg-primary text-dark hover:text-white border border-gray-100 group/btn' 
                : 'bg-gray-200 text-gray-400 cursor-not-allowed'
            }`}
          >
            {item.isAvailable !== false && <Plus className="w-5 h-5 text-primary group-hover/btn:text-white transition-colors" />}
            {item.isAvailable !== false ? 'Add to Order' : 'Unavailable'}
          </button>
        </div>
      </div>
    </motion.div>
  );
};

export default MenuCard;
