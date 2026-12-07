import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext.tsx';
import { Layout } from './components/Layout.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { CatalogPage } from './pages/CatalogPage.tsx';
import { CategoriesPage } from './pages/CategoriesPage.tsx';
import { ProductDetailsPage } from './pages/ProductDetailsPage.tsx';
import { FavoritesPage } from './pages/FavoritesPage.tsx';
import { MessagesPage } from './pages/MessagesPage.tsx';
import { ProfilePage } from './pages/ProfilePage.tsx';
import { LoginPage, RegisterPage, SellerProfilePage } from './pages/AuthPages.tsx';
import { CreateListingPage } from './pages/CreateListingPage.tsx';
import { MyProductsPage } from './pages/MyProductsPage.tsx';
import { AdminDashboardPage } from './pages/AdminDashboardPage.tsx';

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <Layout>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/catalog" element={<CatalogPage />} />
            <Route path="/categories" element={<CategoriesPage />} />
            <Route path="/products/:id" element={<ProductDetailsPage />} />
            <Route path="/favorites" element={<FavoritesPage />} />
            <Route path="/messages" element={<MessagesPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/sellers/:id" element={<SellerProfilePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/sell" element={<CreateListingPage />} />
            <Route path="/my-products" element={<MyProductsPage />} />
            <Route path="/admin" element={<AdminDashboardPage />} />
          </Routes>
        </Layout>
      </AppProvider>
    </BrowserRouter>
  );
}
