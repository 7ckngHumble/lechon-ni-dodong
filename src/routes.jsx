import { createBrowserRouter } from "react-router-dom";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Products from "./pages/Products";
import AboutPage from "./pages/AboutPage";
import ContactPage from "./pages/ContactPage";
import ProductCustomize from "./pages/ProductCustomize";
import CartPage from "./pages/CartPage";
import OrderHistory from "./pages/OrderHistory";
import Profile from "./pages/Profile";
import ForgotPassword from "./pages/ForgotPassword";
import StaffLogin from "./pages/StaffLogin";
import StaffDashboard from "./pages/StaffDashboard";
import StaffOrdersUpcoming from "./pages/StaffOrdersUpcoming";
import StaffOrdersInProgress from "./pages/StaffOrdersInProgress";
import StaffOrdersCompleted from "./pages/StaffOrdersCompleted";
import StaffOrdersCancelled from "./pages/StaffOrdersCancelled";
import StaffProfile from "./pages/StaffProfile";
import StaffProducts from "./pages/StaffProducts";
import StaffAddProduct from "./pages/StaffAddProduct";
import AdminLogin from "./pages/AdminLogin";
import AdminDashboard from "./pages/AdminDashboard";
import AdminUsers from "./pages/AdminUsers";
import AdminStaff from "./pages/AdminStaff";
import AdminAbout from "./pages/AdminAbout";
import AdminProfile from "./pages/AdminProfile";
import AdminActivityLogs from "./pages/AdminActivityLogs";
const router = createBrowserRouter([
  {
    path: "/",
    Component: Login
  },
  {
    path: "/register",
    Component: Register
  },
  {
    path: "/forgot-password",
    Component: ForgotPassword
  },
  {
    path: "/dashboard",
    Component: Dashboard
  },
  {
    path: "/products",
    Component: Products
  },
  {
    path: "/about",
    Component: AboutPage
  },
  {
    path: "/contact",
    Component: ContactPage
  },
  {
    path: "/product/:productId",
    Component: ProductCustomize
  },
  {
    path: "/cart",
    Component: CartPage
  },
  {
    path: "/orders",
    Component: OrderHistory
  },
  {
    path: "/profile",
    Component: Profile
  },
  {
    path: "/staff/login",
    Component: StaffLogin
  },
  {
    path: "/staff/dashboard",
    Component: StaffDashboard
  },
  {
    path: "/staff/orders/upcoming",
    Component: StaffOrdersUpcoming
  },
  {
    path: "/staff/orders/in-progress",
    Component: StaffOrdersInProgress
  },
  {
    path: "/staff/orders/completed",
    Component: StaffOrdersCompleted
  },
  {
    path: "/staff/orders/cancelled",
    Component: StaffOrdersCancelled
  },
  {
    path: "/staff/profile",
    Component: StaffProfile
  },
  {
    path: "/staff/products",
    Component: StaffProducts
  },
  {
    path: "/staff/add-product",
    Component: StaffAddProduct
  },
  {
    path: "/admin/login",
    Component: AdminLogin
  },
  {
    path: "/admin/dashboard",
    Component: AdminDashboard
  },
  {
    path: "/admin/users",
    Component: AdminUsers
  },
  {
    path: "/admin/staff",
    Component: AdminStaff
  },
  {
    path: "/admin/about",
    Component: AdminAbout
  },
  {
    path: "/admin/profile",
    Component: AdminProfile
  },
  {
    path: "/admin/activity-logs",
    Component: AdminActivityLogs
  }
]);
export {
  router
};
