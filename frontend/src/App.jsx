import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import Layout from './components/Layout.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import EquipmentList from './pages/EquipmentList.jsx';
import EquipmentDetail from './pages/EquipmentDetail.jsx';
import MyBookings from './pages/MyBookings.jsx';
import AdminRequests from './pages/AdminRequests.jsx';
import AdminEquipment from './pages/AdminEquipment.jsx';
import Landing from './pages/Landing.jsx';

function RequireAuth({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <p className="loading" style={{ padding: 32 }}>Loading</p>;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  return children;
}

function RequireAdmin({ children }) {
  const { user } = useAuth();
  return user.role === 'ADMIN' ? children : <Navigate to="/equipment" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route element={<RequireAuth><Layout /></RequireAuth>}>
        <Route path="/equipment" element={<EquipmentList />} />
        <Route path="/equipment/:id" element={<EquipmentDetail />} />
        <Route path="/bookings" element={<MyBookings />} />
        <Route path="/admin" element={<RequireAdmin><AdminRequests /></RequireAdmin>} />
        <Route path="/admin/equipment" element={<RequireAdmin><AdminEquipment /></RequireAdmin>} />
      </Route>
      <Route path="*" element={<Navigate to="/equipment" replace />} />
    </Routes>
  );
}
