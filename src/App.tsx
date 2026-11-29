
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import PublicLayout from "./components/layouts/PublicLayout";
import AdminLayout from "./components/layouts/AdminLayout";
import Home from "./pages/landing/Home";
import Menu from "./pages/landing/Menu";
import Order from "./pages/landing/Order";
import OrderSuccess from "./pages/landing/OrderSuccess";
import PosDashboard from "./pages/pos/PosDashboard";
import Login from "./pages/auth/Login";
import RequireAuth from "./components/RequireAuth";
import MenuManager from "./pages/admin/MenuManager";
import AdminDashboard from "./pages/admin/AdminDashboard";
import StoreProfile from "./pages/admin/StoreProfile";
import OrderHistory from "./pages/pos/OrderHistory";
import TableManager from "./pages/admin/TableManager";
import Booking from "./pages/landing/Booking";
import BookingSettings from "./pages/admin/BookingSettings";
import UserManager from "./pages/admin/UserManager";
import CategoryManager from "./pages/admin/CategoryManager";
import KitchenDisplay from "./pages/pos/KitchenDisplay";
import InventoryManager from "./pages/admin/InventoryManager";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Rute Publik */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/menu" element={<Menu />} />
          <Route path="/order" element={<Order />} />
          <Route path="/order/success/:orderNumber" element={<OrderSuccess />} />
        </Route>

        <Route path="/login" element={<Login />} />
        <Route path="/booking" element={<Booking />} />

        {/* RUTE ADMIN (Dengan Sidebar Layout) */}
        <Route path="/admin" element={<RequireAuth><AdminLayout /></RequireAuth>}>
          <Route index element={<AdminDashboard />} />
          <Route path="menu" element={<MenuManager />} />
          <Route path="profile" element={<StoreProfile />} />
          <Route path="inventory" element={<InventoryManager />} />
          <Route path="tables" element={<TableManager />} />
          <Route path="booking" element={<BookingSettings />} />
          <Route path="users" element={<UserManager />} />
          <Route path="categories" element={<CategoryManager />} />

          {/* POS / Kasir — hidup di dalam layout admin */}
          <Route path="pos" element={<PosDashboard />} />
          <Route path="riwayat" element={<OrderHistory />} />
          <Route path="dapur" element={<KitchenDisplay />} />
        </Route>

        {/* Redirect path lama → path baru (biar link/bookmark lama nggak mati) */}
        <Route path="/pos" element={<Navigate to="/admin/pos" replace />} />
        <Route path="/pos/history" element={<Navigate to="/admin/riwayat" replace />} />
        <Route path="/kitchen" element={<Navigate to="/admin/dapur" replace />} />
        <Route path="/pos/kitchen-display" element={<Navigate to="/admin/dapur" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
```
