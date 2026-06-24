import { BrowserRouter, Routes, Route, Navigate, Link } from "react-router-dom";

import AdminAuth from "./pages/AdminAuth";
import AdminDashboard from "./pages/AdminDashboard";
import KitchenLogin from "./pages/KitchenLogin";
import KitchenView from "./pages/KitchenView";
import MenuPage from "./pages/MenuPage";
import CustomerView from "./pages/CustomerView";
import { CurrencyProvider } from "./context/CurrencyContext";
import ProtectedRoute from "./components/ProtectedRoute";
function Home() {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden text-center p-8">
        <h1 className="text-4xl font-black text-dark mb-4">Table Bite</h1>
        <p className="text-gray-500 mb-8 font-medium">Smart Restaurant Management & Digital Menu</p>

        <div className="flex flex-col gap-4 w-full">
          <Link to="/admin/auth" className="bg-primary text-white text-center py-4 rounded-xl font-bold hover:bg-opacity-90 transition shadow-md">
            Admin Portal
          </Link>
          <Link to="/kitchen/login" className="bg-dark text-white text-center py-4 rounded-xl font-bold hover:bg-opacity-90 transition shadow-md">
            Kitchen Portal
          </Link>
        </div>
      </div>
    </div>
  );
}

function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50">
      <h2 className="text-4xl font-black text-dark mb-4">404</h2>
      <p className="text-gray-500 font-medium mb-6">Page Not Found</p>
      <Link to="/" className="bg-primary text-white px-6 py-3 rounded-xl font-bold hover:bg-opacity-90 transition">
        Go Home
      </Link>
    </div>
  );
}

function App() {
  return (
    <CurrencyProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />

          {/* Admin Routes */}
          <Route path="/admin/auth" element={<AdminAuth />} />
          <Route path="/login" element={<Navigate to="/admin/auth" replace />} />
          <Route path="/register" element={<Navigate to="/admin/auth" replace />} />
          <Route path="/admin" element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminDashboard />
            </ProtectedRoute>
          } />

          {/* Kitchen Routes */}
          <Route path="/kitchen/login" element={<KitchenLogin />} />
          <Route path="/kitchen" element={
            <ProtectedRoute allowedRoles={['kitchen', 'kitchen_staff']}>
              <KitchenView />
            </ProtectedRoute>
          } />

          {/* Customer Routes */}
          <Route path="/table/:tableId" element={<MenuPage />} />
          <Route path="/menu" element={<MenuPage />} />
          <Route path="/customer/:tableId" element={<CustomerView />} />

          {/* Fallback */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </CurrencyProvider>
  );
}

export default App;