import AuthProvider from './auth/AuthProvider'
import WishlistProvider from './auth/WishlistProvider'
import { BrowserRouter, Outlet, Route, Routes } from 'react-router-dom'
import Footer from './components/Footer'
import Header from './components/Header'
import AuthPage from './pages/AuthPage'
import CheckoutPage from './pages/CheckoutPage'
import HomePage from './pages/HomePage'
import OrderDetailPage from './pages/OrderDetailPage'
import OrdersPage from './pages/OrdersPage'
import ProductPage from './pages/ProductPage'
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
      <Routes>
        <Route element={<ShopLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/store" element={<StorePage key="store" />} />
          <Route path="/wishlist" element={<StorePage key="wishlist" variant="wishlist" />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/orders/:id" element={<OrderDetailPage />} />
          <Route path="/product/:id" element={<ProductPage />} />
        </Route>
        {/* Checkout has its own minimal header */}
        <Route path="/checkout" element={<CheckoutPage />} />
        {/* Auth pages use a standalone splash layout */}
        <Route path="/registration" element={<AuthPage key="register" mode="register" />} />
        <Route path="/login" element={<AuthPage key="login" mode="login" />} />
      </Routes>
    </BrowserRouter>
    </WishlistProvider>
    </AuthProvider>
  )
}
