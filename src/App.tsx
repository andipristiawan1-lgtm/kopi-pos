import { BrowserRouter, Routes, Route } from "react-router-dom";
import PublicLayout from "./components/layouts/PublicLayout";
import AdminLayout from "./components/layouts/AdminLayout"; // <-- Import Layout Baru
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
        
        <Route path="/booking" element={<Booking />} />
        <Route path="/login" element={<Login />} />

        {/* Rute Kasir (POS) */}
        <Route path="/pos" element={<RequireAuth><PosDashboard /></RequireAuth>} />
        <Route path="/pos/history" element={<RequireAuth><OrderHistory /></RequireAuth>} />
        <Route
          path="/pos/kitchen-display"
          element={
            <RequireAuth>
              <KitchenDisplay />
            </RequireAuth>
          }
        />
         <Route
          path="/kitchen"
          element={
            <RequireAuth>
              <KitchenDisplay />
            </RequireAuth>
          }
        />

        {/* ======================================================== */}
        {/* RUTE ADMIN (Dengan Sidebar Layout) */}
        {/* ======================================================== */}
        <Route 
          path="/admin" 
          element={
            <RequireAuth>
              <AdminLayout /> {/* <-- Semua halaman di bawah ini akan punya Sidebar */}
            </RequireAuth>
          }
        >
          {/* Ini adalah halaman default saat buka /admin */}
          <Route index element={<AdminDashboard />} />
          
          {/* Halaman lainnya */}
          <Route path="menu" element={<MenuManager />} />
          <Route path="profile" element={<StoreProfile />} />
           <Route
          path="inventory"
          element={
            <RequireAuth>
              <InventoryManager />
            </RequireAuth>
          }
        />
          <Route path="tables" element={<TableManager />} />
          <Route path="booking" element={<BookingSettings />} />
          <Route path="users" element={<UserManager />} />
          <Route path="categories" element={<CategoryManager />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}