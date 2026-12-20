import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

/**
 * Every page is lazy-loaded (loadComponent) so the first download
 * stays small and each route brings only the code it needs.
 * Account-only pages sit behind authGuard, which sends guests to
 * /login with a returnUrl so they land back where they wanted.
 */
export const routes: Routes = [
  {
    path: '',
    title: '15-11: Everything. Done Better.',
    loadComponent: () => import('./pages/home/home').then(m => m.Home),
  },
  {
    path: 'shop',
    title: 'Shop All Products | 15-11',
    loadComponent: () => import('./pages/shop/shop').then(m => m.Shop),
  },
  {
    // category landing page — the shop with that category pre-selected
    path: 'category/:slug',
    title: 'Shop by Category | 15-11',
    loadComponent: () => import('./pages/shop/shop').then(m => m.Shop),
  },
  {
    path: 'product/:slug',
    title: 'Product | 15-11',
    loadComponent: () => import('./pages/product-detail/product-detail').then(m => m.ProductDetail),
  },
  {
    path: 'search',
    title: 'Search Results | 15-11',
    loadComponent: () => import('./pages/search/search').then(m => m.Search),
  },
  {
    path: 'cart',
    title: 'Your Bag | 15-11',
    loadComponent: () => import('./pages/cart/cart').then(m => m.Cart),
  },
  {
    path: 'wishlist',
    title: 'Your Wishlist | 15-11',
    loadComponent: () => import('./pages/wishlist/wishlist').then(m => m.Wishlist),
  },
  {
    path: 'checkout',
    title: 'Checkout | 15-11',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/checkout/checkout').then(m => m.Checkout),
  },
  {
    path: 'login',
    title: 'Sign In | 15-11',
    loadComponent: () => import('./pages/auth/login').then(m => m.Login),
  },
  {
    path: 'register',
    title: 'Create Account | 15-11',
    loadComponent: () => import('./pages/auth/register').then(m => m.Register),
  },
  {
    path: 'forgot-password',
    title: 'Forgot Password | 15-11',
    loadComponent: () => import('./pages/auth/forgot-password').then(m => m.ForgotPassword),
  },
  {
    path: 'reset-password',
    title: 'Reset Password | 15-11',
    loadComponent: () => import('./pages/auth/reset-password').then(m => m.ResetPassword),
  },
  {
    path: 'account',
    title: 'Your Account | 15-11',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/account/account').then(m => m.Account),
  },
  {
    path: 'orders',
    title: 'Your Orders | 15-11',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/orders/orders').then(m => m.Orders),
  },
  {
    path: 'orders/:id',
    title: 'Order Details | 15-11',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/orders/order-detail').then(m => m.OrderDetail),
  },
  {
    path: 'admin/orders',
    title: 'Admin — All Orders | 15-11',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/admin/admin-orders').then(m => m.AdminOrders),
  },
  {
    path: 'about',
    title: 'About Us | 15-11',
    loadComponent: () => import('./pages/about/about').then(m => m.About),
  },
  {
    path: 'contact',
    title: 'Contact Us | 15-11',
    loadComponent: () => import('./pages/contact/contact').then(m => m.Contact),
  },
  {
    path: 'faq',
    title: 'Frequently Asked Questions | 15-11',
    data: { page: 'faq' },
    loadComponent: () => import('./pages/info/info').then(m => m.Info),
  },
  {
    path: 'shipping-returns',
    title: 'Shipping & Returns | 15-11',
    data: { page: 'shipping-returns' },
    loadComponent: () => import('./pages/info/info').then(m => m.Info),
  },
  {
    path: 'privacy',
    title: 'Privacy Policy | 15-11',
    data: { page: 'privacy' },
    loadComponent: () => import('./pages/info/info').then(m => m.Info),
  },
  {
    path: 'terms',
    title: 'Terms of Use | 15-11',
    data: { page: 'terms' },
    loadComponent: () => import('./pages/info/info').then(m => m.Info),
  },
  {
    // a real 404 page with search and popular categories, not a silent redirect
    path: '**',
    title: 'Page Not Found | 15-11',
    loadComponent: () => import('./pages/not-found/not-found').then(m => m.NotFound),
  },
];
