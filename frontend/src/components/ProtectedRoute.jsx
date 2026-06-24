
import { Navigate } from 'react-router-dom';

const decodeToken = (token) => {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
        return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
    }).join(''));
    return JSON.parse(jsonPayload);
  } catch (_) {
    return null;
  }
};

const ProtectedRoute = ({ children, allowedRoles }) => {
  const token = localStorage.getItem('token');
  
  if (!token) {
    if (allowedRoles.includes('admin')) {
      return <Navigate to="/admin/auth" replace />;
    }
    return <Navigate to="/kitchen/login" replace />;
  }

  const decoded = decodeToken(token);
  const role = decoded?.role || localStorage.getItem('adminRole');

  if (!role || !allowedRoles.includes(role)) {
    if (role === 'admin') {
      return <Navigate to="/admin" replace />;
    } else if (role === 'kitchen' || role === 'kitchen_staff') {
      return <Navigate to="/kitchen" replace />;
    }
    return <Navigate to="/" replace />;
  }

  return children;
};

export default ProtectedRoute;
