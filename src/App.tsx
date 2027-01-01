import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import PublicLayout from "./components/layouts/PublicLayout";
import AdminLayout from "./components/layouts/AdminLayout";

import Home from "./pages/landing/Home";
import Menu from "./pages/landing/Menu";
import Order from "./pages/landing/Order";
import OrderSuccess from "./pages/landing/OrderSuccess";
import CustomerOrderHistory from "./pages/landing/CustomerOrderHistory";
import PosDashboard from "./pages/pos/PosDashboard";
import Login from "./pages/auth/Login";
import RequireAuth from "./components/RequireAuth";
import RequireOwner from "./components/RequireOwner";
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
import AttendanceManager from "./pages/admin/AttendanceManager";
import AttendanceScan from "./pages/admin/AttendanceScan";
import PaymentLogs from "./pages/admin/PaymentLogs";
import PrinterSettings from "./pages/admin/PrinterSettings";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Rute Publik (dengan Navbar + Footer + BottomNav) */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/menu" element={<Menu />} />
          <Route path="/order" element={<Order />} />
          <Route path="/order/success/:orderNumber" element={<OrderSuccess />} />
          <Route path="/order/history" element={<CustomerOrderHistory />} />
          <Route path="/booking" element={<Booking />} />
        </Route>

        {/* Login (tanpa layout publik) */}
        <Route path="/login" element={<Login />} />

        {/* Rute Admin (dengan Sidebar Layout) */}
        <Route
          path="/admin"
          element={
            <RequireAuth>
              <AdminLayout />
            </RequireAuth>
          }
        >
          {/* Rute Khusus Owner */}
          <Route
            index
            element={
              <RequireOwner>
                <AdminDashboard />
              </RequireOwner>
            }
          />
          <Route
            path="menu"
            element={
              <RequireOwner>
                <MenuManager />
              </RequireOwner>
            }
          />
          <Route
            path="profile"
            element={
              <RequireOwner>
                <StoreProfile />
              </RequireOwner>
            }
          />
          <Route
            path="inventory"
            element={
              <RequireOwner>
                <InventoryManager />
              </RequireOwner>
            }
          />
          <Route
            path="tables"
            element={
              <RequireOwner>
                <TableManager />
              </RequireOwner>
            }
          />
          <Route
            path="booking"
            element={
              <RequireOwner>
                <BookingSettings />
              </RequireOwner>
            }
          />
          <Route
            path="users"
            element={
              <RequireOwner>
                <UserManager />
              </RequireOwner>
            }
          />
          <Route
            path="categories"
            element={
              <RequireOwner>
                <CategoryManager />
              </RequireOwner>
            }
          />
          <Route
            path="absensi"
            element={
              <RequireOwner>
                <AttendanceManager />
              </RequireOwner>
            }
          />
          <Route
            path="payments"
            element={
              <RequireOwner>
                <PaymentLogs />
              </RequireOwner>
            }
          />
          <Route path="absensi/scan" element={<AttendanceScan />} />

          {/* Rute Kasir (Owner & Cashier bisa akses) */}
          <Route path="pos" element={<PosDashboard />} />
          <Route path="riwayat" element={<OrderHistory />} />
          <Route path="dapur" element={<KitchenDisplay />} />
          <Route path="printer" element={<PrinterSettings />} />
        </Route>

        {/* Redirect path lama ke path baru */}
        <Route path="/pos" element={<Navigate to="/admin/pos" replace />} />
        <Route
          path="/pos/history"
          element={<Navigate to="/admin/riwayat" replace />}
        />
        <Route path="/kitchen" element={<Navigate to="/admin/dapur" replace />} />
        <Route
          path="/pos/kitchen-display"
          element={<Navigate to="/admin/dapur" replace />}
        />
      </Routes>
    </BrowserRouter>
  );
}