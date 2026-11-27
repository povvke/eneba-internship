import AuthProvider from './auth/AuthProvider'
import WishlistProvider from './auth/WishlistProvider'
import CartProvider from './cart/CartProvider'
import { BrowserRouter, Outlet, Route, Routes } from 'react-router-dom'
import Footer from './components/Footer'
import Header from './components/Header'
import AuthPage from './pages/AuthPage'
import CartPage from './pages/CartPage'
import HomePage from './pages/HomePage'
import OrderDetailPage from './pages/OrderDetailPage'
import OrdersPage from './pages/OrdersPage'
import PaymentPage from './pages/PaymentPage'
import ProductPage from './pages/ProductPage'
import ReviewPage from './pages/ReviewPage'
import StorePage from './pages/StorePage'

function ShopLayout() {
  return (
    <>
      <Header />
      <Outlet />
      <Footer />
    </>
  )
}

export default function App() {
  return (
    <AuthProvider>
    <WishlistProvider>
    <BrowserRouter>
      <CartProvider>
      <Routes>
        <Route element={<ShopLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/store" element={<StorePage key="store" />} />
          <Route path="/wishlist" element={<StorePage key="wishlist" variant="wishlist" />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/orders/:id" element={<OrderDetailPage />} />
          <Route path="/product/:id" element={<ProductPage />} />
          <Route path="/product/:id/review" element={<ReviewPage />} />
        </Route>
        {/* Cart and checkout have their own minimal headers (no search or nav) */}
        <Route path="/checkout" element={<CartPage />} />
        <Route path="/checkout/payment" element={<PaymentPage />} />
        {/* Auth pages use a standalone splash layout */}
        <Route path="/registration" element={<AuthPage key="register" mode="register" />} />
        <Route path="/login" element={<AuthPage key="login" mode="login" />} />
      </Routes>
      </CartProvider>
    </BrowserRouter>
    </WishlistProvider>
    </AuthProvider>
  )
}
