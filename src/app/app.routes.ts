import { Routes } from '@angular/router';
import { Home } from './pages/home/home';
import { Shop } from './pages/shop/shop';
import { ProductDetail } from './pages/product-detail/product-detail';
import { About } from './pages/about/about';
import { Contact } from './pages/contact/contact';

export const routes: Routes = [
  { path: '', component: Home, title: '15-11: Everything. Done Better. | Home' },
  { path: 'shop', component: Shop, title: 'Shop All Products | 15-11' },
  { path: 'product/:slug', component: ProductDetail, title: 'Product | 15-11' },
  { path: 'about', component: About, title: 'About Us | 15-11' },
  { path: 'contact', component: Contact, title: 'Contact Us | 15-11' },
  // anything unknown goes back home instead of showing a blank page
  { path: '**', redirectTo: '' },
];
