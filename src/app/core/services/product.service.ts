import { inject, Injectable } from '@angular/core';
import { map, Observable, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { Category, CraftPassport, discountPercent, Product, ProductVariant, SortOption } from '../models/product.model';
import { Review } from '../models/shop.model';
import { ApiError, ApiService } from './api.service';

// The built-in catalogue. It is the fallback that keeps browsing
// (home, shop, search, product pages) working on the public site
// while no backend is hosted yet: every catalogue call tries the API
// first and quietly uses this list when the API cannot be reached.
// Prices are in rupees, mrp is the strike-through price shown on the
// site. Photos point to free stock photos that match each product;
// if a photo ever fails to load, cards fall back to the palette tint,
// so nothing ever renders as a broken box.

const CATEGORIES: Category[] = [
  { slug: 'shirts',    name: 'Shirts',      blurb: 'Crisp cottons & everyday classics',   palette: ['#7a4b2a', '#c99a5b'], image: 'https://a.storyblok.com/f/238293/1590x1800/32e7723e64/linen-beautiful-4.jpg' },
  { slug: 'kurtas',    name: 'Kurtas',      blurb: 'Hand-finished festive staples',       palette: ['#8c2f39', '#d98a94'], image: 'https://images-static.nykaa.com/media/catalog/product/e/4/e456b5aNL_KISAH00003986_1.jpg' },
  { slug: 'shawls',    name: 'Shawls',      blurb: 'Pure pashmina, woven in Kashmir',      palette: ['#5b3a6e', '#a583c4'], image: 'https://www.kashmirbox.com/cdn/shop/files/DSC_0479_dde24738-6b60-4290-8e66-9ac546dcf63a.jpg?v=1739682218' },
  { slug: 'ethnic',    name: 'Ethnic',      blurb: 'Celebration-ready traditional wear',  palette: ['#a03d2d', '#e09a6c'], image: 'https://kalistastudio.in/cdn/shop/files/LH-158_2_8_e5d211f6-d76b-49cd-9cff-f54b89bc7d5c_900x.jpg?v=1737978961' },
  { slug: 'formal',    name: 'Formal',      blurb: 'Sharp fits for work & occasions',     palette: ['#26324b', '#5f7195'], image: 'https://i.pinimg.com/736x/04/cf/71/04cf7118a092024ca073ea02fbbb97de.jpg' },
  { slug: 'casual',    name: 'Casual',      blurb: 'Relaxed tees, denims & layers',       palette: ['#3f6212', '#84a94e'], image: 'https://images.squarespace-cdn.com/content/v1/579c97c244024362ebfb62c7/1469923603568-RN4RPK8A2HRK4THHL10Z/Screen+Shot+2016-07-30+at+8.05.57+PM.png?format=1000w' },
  { slug: 'winter',    name: 'Winter',      blurb: 'Woollens that actually keep you warm', palette: ['#374151', '#8b98a9'], image: 'https://i.pinimg.com/originals/ff/b2/2e/ffb22e7b5db962d0fce5afcc6eb5462b.jpg' },
  { slug: 'western',   name: 'Western',     blurb: 'Dresses, co-ords & modern cuts',      palette: ['#9d2c4f', '#e08bb0'], image: 'https://i.pinimg.com/originals/36/a9/7c/36a97cf7b50d5ab847e230a0dea7a31d.jpg' },
  { slug: 'accessories', name: 'Accessories', blurb: 'Belts, caps, scarves & more',       palette: ['#6b4f2e', '#b8935a'], image: 'https://g-images-process.voghion.com/?bucket=voghion&resize=%7B%22width%22%3A800%7D&image=productImages%2Fba156927eefcd6c5720272924005a8b1_voghion800x800.jpg&fe=20250304' },
  { slug: 'jewellery', name: 'Jewellery',   blurb: 'Certified handcrafted pieces',        palette: ['#8a6d1f', '#d9b64a'], image: 'https://www.kushals.com/cdn/shop/files/kundan-necklace-kundan-necklace-182305-1171373898.jpg?v=1748974985&width=900' },
  { slug: 'bags',      name: 'Bags',        blurb: 'Totes, slings & travel picks',        palette: ['#704214', '#b98a56'], image: 'https://i.etsystatic.com/32918064/r/il/4c5a95/7929432471/il_600x600.7929432471_kow4.jpg' },
  { slug: 'kids',      name: 'Kids',        blurb: 'Soft, sturdy & playful',              palette: ['#0e7490', '#5fc3d8'], image: 'https://assets.myntassets.com/h_1440,q_75,w_1080/v1/assets/images/2025/JULY/24/HVH7d65g_6472e4f6afc7473b8a9a3ef6ba23dd8c.jpg' },
  { slug: 'footwear',  name: 'Footwear',    blurb: 'Mojaris, sneakers & sandals',         palette: ['#57534e', '#a8a29e'], image: 'https://www.korakari.com/cdn/shop/files/Jutti-Men-05_5.jpg?v=1721992815&width=700' },
  { slug: 'watches',   name: 'Watches',     blurb: 'Timeless dials, honest prices',       palette: ['#1c2b33', '#52707e'], image: 'https://framerusercontent.com/images/Ft212nb1RQ4snMG7S0UkYZJ3n8.jpg?width=1024&height=1024' },
];

const PRODUCTS: Product[] = [
  { id: 1, slug: 'kashmiri-pashmina-shawl', name: 'Dal Lake Pashmina Shawl', category: 'shawls', price: 4499, mrp: 11999, rating: 4.9, reviews: 412, isNew: false, isTrending: true,
    description: 'Pure pashmina handwoven by Kashmiri artisans on traditional wooden looms. Feather-light, warm, and finished with a hand-knotted fringe.',
    highlights: ['100% pure pashmina wool', 'Handwoven in Kashmir', 'Certified authentic craft', 'Dry clean only'], sizes: ['One Size'], palette: ['#5b3a6e', '#a583c4'], image: 'https://www.angelajey.com/cdn/shop/files/pashmina-blog-post-hero.png?v=1790331954&width=1100', craftPassport: { maker: 'Ghulam Nabi Dar', craft: 'Pashmina handloom', origin: 'Srinagar', makingDays: 18 } },
  { id: 2, slug: 'chikankari-cotton-kurta', name: 'Meadow Chikankari Kurta', category: 'kurtas', price: 1299, mrp: 1999, rating: 4.6, reviews: 238, isNew: true, isTrending: true,
    description: 'Breathable mulmul cotton kurta with delicate hand embroidery. An easy festive staple that also works for everyday wear.',
    highlights: ['Mulmul cotton', 'Hand embroidery', 'Side slits, regular fit', 'Machine wash gentle'], sizes: ['S', 'M', 'L', 'XL', 'XXL'], palette: ['#8c2f39', '#d98a94'], image: 'https://images-static.nykaa.com/media/catalog/product/e/4/e456b5aNL_KISAH00003986_1.jpg', craftPassport: { maker: 'Shabana Bano', craft: 'Chikankari hand embroidery', origin: 'Lucknow', makingDays: 6 } },
  { id: 3, slug: 'oxford-formal-shirt', name: 'Jhelum Oxford Shirt', category: 'formal', price: 1099, mrp: 1699, rating: 4.5, reviews: 521, isNew: false, isTrending: true,
    description: 'A sharp oxford-weave shirt with a structured collar and wrinkle-resistant finish. Made for long workdays.',
    highlights: ['Cotton-rich oxford weave', 'Wrinkle resistant', 'Slim fit', 'Single chest pocket'], sizes: ['38', '40', '42', '44', '46'], palette: ['#26324b', '#5f7195'], image: 'https://i.pinimg.com/736x/04/cf/71/04cf7118a092024ca073ea02fbbb97de.jpg', craftPassport: { maker: 'Rafiq Ahmad', craft: 'Oxford weave, hand-finished collar', origin: 'Srinagar', makingDays: 2 } },
  { id: 4, slug: 'linen-casual-shirt', name: 'Wular Linen Shirt', category: 'shirts', price: 999, mrp: 1499, rating: 4.4, reviews: 187, isNew: true, isTrending: false,
    description: 'Airy European flax linen shirt with a relaxed camp collar. Gets softer with every wash.',
    highlights: ['100% flax linen', 'Camp collar', 'Relaxed fit', 'Natural shell buttons'], sizes: ['S', 'M', 'L', 'XL'], palette: ['#7a4b2a', '#c99a5b'], image: 'https://a.storyblok.com/f/238293/1590x1800/32e7723e64/linen-beautiful-4.jpg', craftPassport: { maker: 'Mehraj-ud-Din', craft: 'Linen weave, garment washed', origin: 'Baramulla', makingDays: 2 } },
  { id: 5, slug: 'embroidered-ethnic-kurta-set', name: 'Chinar Embroidered Kurta Set', category: 'ethnic', price: 2499, mrp: 4199, rating: 4.7, reviews: 156, isNew: true, isTrending: true,
    description: 'Festive kurta-pyjama set with fine thread embroidery on the placket and cuffs. Ready for weddings and celebrations.',
    highlights: ['Art silk blend', 'Kurta + pyjama set', 'Thread embroidery', 'Regular fit'], sizes: ['S', 'M', 'L', 'XL', 'XXL'], palette: ['#a03d2d', '#e09a6c'], image: 'https://cdn.shopify.com/s/files/1/0606/5864/7273/files/TMKB0185MGR_1_c22fe095-c184-4ac2-b102-e2d8deff0bf3.jpg?v=1742806602', craftPassport: { maker: 'Farooq Ahmad Bhat', craft: 'Aari thread embroidery', origin: 'Srinagar', makingDays: 9 } },
  { id: 6, slug: 'merino-wool-sweater', name: 'Pahalgam Merino Sweater', category: 'winter', price: 1799, mrp: 2799, rating: 4.8, reviews: 324, isNew: false, isTrending: true,
    description: 'Fine-gauge merino sweater that layers over shirts without bulk. Naturally warm and odour resistant.',
    highlights: ['100% merino wool', 'Fine 14-gauge knit', 'Ribbed cuffs & hem', 'Hand wash cold'], sizes: ['S', 'M', 'L', 'XL'], palette: ['#374151', '#8b98a9'], image: 'https://i.pinimg.com/originals/ff/b2/2e/ffb22e7b5db962d0fce5afcc6eb5462b.jpg', craftPassport: { maker: 'Hajira Begum', craft: 'Fine-gauge hand-linked knit', origin: 'Anantnag', makingDays: 5 } },
  { id: 7, slug: 'floral-western-dress', name: 'Gulmarg Meadow Dress', category: 'western', price: 1599, mrp: 2699, rating: 4.5, reviews: 203, isNew: true, isTrending: false,
    description: 'Flowy midi dress in a soft floral print with a smocked back for an easy fit. Pockets included, obviously.',
    highlights: ['Rayon crepe', 'Smocked back panel', 'Side pockets', 'Midi length'], sizes: ['XS', 'S', 'M', 'L', 'XL'], palette: ['#9d2c4f', '#e08bb0'], image: 'https://i.pinimg.com/originals/36/a9/7c/36a97cf7b50d5ab847e230a0dea7a31d.jpg', craftPassport: { maker: 'Sana Mir', craft: 'Smocked-back hand finishing', origin: 'Srinagar', makingDays: 3 } },
  { id: 8, slug: 'graphic-crew-tee', name: 'Old City Graphic Tee', category: 'casual', price: 599, mrp: 999, rating: 4.3, reviews: 640, isNew: false, isTrending: false,
    description: '240 GSM combed cotton tee with a minimal chest print. Pre-shrunk, so the fit you buy is the fit you keep.',
    highlights: ['240 GSM combed cotton', 'Pre-shrunk fabric', 'Ribbed crew neck', 'Regular fit'], sizes: ['S', 'M', 'L', 'XL', 'XXL'], palette: ['#3f6212', '#84a94e'], image: 'https://down-tw.img.susercontent.com/file/22900dd8ba71f688c10bb19a42099ed4@resize_w1200_nl', craftPassport: { maker: 'Aaqib Rashid', craft: 'Combed cotton, chest print', origin: 'Srinagar', makingDays: 1 } },
  { id: 9, slug: 'kundan-jewellery-set', name: 'Hazratbal Kundan Set', category: 'jewellery', price: 2999, mrp: 9999, rating: 4.8, reviews: 98, isNew: true, isTrending: true,
    description: 'Necklace and earring set made by hand with kundan stones on a gold-toned base. Comes with an authenticity certificate.',
    highlights: ['Handcrafted kundan work', 'Gold-toned finish', 'Certificate of authenticity', 'Gift box included'], sizes: ['One Size'], palette: ['#8a6d1f', '#d9b64a'], image: 'https://www.kushals.com/cdn/shop/files/kundan-necklace-kundan-necklace-182305-1171373898.jpg?v=1748974985&width=900', craftPassport: { maker: 'Mohd. Ashraf', craft: 'Kundan stone setting', origin: 'Srinagar', makingDays: 11 } },
  { id: 10, slug: 'leather-tote-bag', name: 'Bund Leather Tote', category: 'bags', price: 2199, mrp: 3499, rating: 4.6, reviews: 142, isNew: false, isTrending: true,
    description: 'Full-grain leather tote that fits a 14-inch laptop, with a zipped inner pocket and magnetic closure.',
    highlights: ['Full-grain leather', 'Fits 14-inch laptop', 'Zipped inner pocket', 'Cotton lining'], sizes: ['One Size'], palette: ['#704214', '#b98a56'], image: 'https://i.etsystatic.com/32918064/r/il/4c5a95/7929432471/il_600x600.7929432471_kow4.jpg', craftPassport: { maker: 'Bilal Ahmad Wani', craft: 'Full-grain leather, saddle stitch', origin: 'Srinagar', makingDays: 4 } },
  { id: 11, slug: 'kids-cotton-festive-set', name: 'Little Chinar Festive Set', category: 'kids', price: 899, mrp: 1399, rating: 4.7, reviews: 264, isNew: true, isTrending: false,
    description: 'Soft cotton kurta set for kids with skin-friendly dyes and easy buttons. Festive look, zero itch.',
    highlights: ['100% cotton', 'Skin-friendly dyes', 'Easy front buttons', '2-piece set'], sizes: ['2-3Y', '4-5Y', '6-7Y', '8-9Y'], palette: ['#0e7490', '#5fc3d8'], image: 'https://assets.myntassets.com/h_1440,q_75,w_1080/v1/assets/images/2025/JULY/24/HVH7d65g_6472e4f6afc7473b8a9a3ef6ba23dd8c.jpg', craftPassport: { maker: 'Rubeena Akhtar', craft: 'Soft cotton, hand-finished placket', origin: 'Pulwama', makingDays: 2 } },
  { id: 12, slug: 'handcrafted-leather-mojari', name: 'Srinagar Leather Mojari', category: 'footwear', price: 1199, mrp: 1899, rating: 4.5, reviews: 176, isNew: false, isTrending: false,
    description: 'Traditional mojari juttis in soft leather with cushioned insoles, so they look festive and feel wearable all day.',
    highlights: ['Genuine leather upper', 'Cushioned insole', 'Hand-stitched', 'Pairs with ethnic & fusion'], sizes: ['UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10'], palette: ['#57534e', '#a8a29e'], image: 'https://www.korakari.com/cdn/shop/files/Jutti-Men-05_5.jpg?v=1721992815&width=700', craftPassport: { maker: 'Nazir Ahmad', craft: 'Hand-stitched mojari', origin: 'Srinagar', makingDays: 3 } },
  { id: 13, slug: 'minimal-analog-watch', name: 'Jhelum Minimal Watch', category: 'watches', price: 1899, mrp: 2999, rating: 4.6, reviews: 219, isNew: true, isTrending: true,
    description: 'Clean 40mm dial, Japanese quartz movement and a genuine leather strap. Understated on purpose.',
    highlights: ['Japanese quartz movement', '40mm steel case', 'Genuine leather strap', '5ATM water resistant'], sizes: ['One Size'], palette: ['#1c2b33', '#52707e'], image: 'https://framerusercontent.com/images/Ft212nb1RQ4snMG7S0UkYZJ3n8.jpg?width=1024&height=1024', craftPassport: { maker: 'Umar Farooq', craft: 'Hand-assembled dial and strap', origin: 'Srinagar', makingDays: 2 } },
  { id: 14, slug: 'wool-scarf-stole', name: 'Kani Check Wool Stole', category: 'accessories', price: 799, mrp: 1099, rating: 4.4, reviews: 131, isNew: false, isTrending: false,
    description: 'Warm wool-blend stole in a woven check pattern. Works as a scarf, wrap or travel layer.',
    highlights: ['Wool blend', 'Woven check pattern', 'Generous 70 x 200 cm size', 'Fringed ends'], sizes: ['One Size'], palette: ['#6b4f2e', '#b8935a'], image: 'https://g-images-process.voghion.com/?bucket=voghion&resize=%7B%22width%22%3A800%7D&image=productImages%2Fba156927eefcd6c5720272924005a8b1_voghion800x800.jpg&fe=20250304', craftPassport: { maker: 'Zahoor Ahmad', craft: 'Woven check on a pit loom', origin: 'Budgam', makingDays: 4 } },
  { id: 15, slug: 'silk-blend-saree-shawl', name: 'Zari Border Ceremonial Shawl', category: 'shawls', price: 3299, mrp: 5499, rating: 4.8, reviews: 87, isNew: true, isTrending: false,
    description: 'Silk-blend shawl with a woven zari border, made for ceremonies and gifting. Drapes beautifully over ethnic wear.',
    highlights: ['Silk blend with zari border', 'Hand-finished edges', 'Gift-ready packaging', 'Dry clean only'], sizes: ['One Size'], palette: ['#7c2d4e', '#c47a9a'], image: 'https://www.kashmirbox.com/cdn/shop/files/901977.jpg?v=1699943292&width=900', craftPassport: { maker: 'Ghulam Rasool', craft: 'Silk blend with zari border', origin: 'Srinagar', makingDays: 12 } },
  { id: 16, slug: 'checked-flannel-shirt', name: 'Pinewood Flannel Shirt', category: 'shirts', price: 899, mrp: 1499, rating: 4.4, reviews: 298, isNew: false, isTrending: true,
    description: 'Brushed flannel shirt in a yarn-dyed check. Warm enough to double up as a light overshirt.',
    highlights: ['Brushed cotton flannel', 'Yarn-dyed checks', 'Two flap pockets', 'Regular fit'], sizes: ['S', 'M', 'L', 'XL', 'XXL'], palette: ['#7a2e2e', '#c47a5a'], image: 'https://www.hancockfashion.com/cdn/shop/files/30812175_9676_Black-White_copy.jpg?v=1783163150&width=900', craftPassport: { maker: 'Tanveer Ahmad', craft: 'Yarn-dyed flannel check', origin: 'Baramulla', makingDays: 2 } },
  { id: 17, slug: 'nehru-jacket', name: 'Chinar Nehru Jacket', category: 'ethnic', price: 1999, mrp: 3299, rating: 4.7, reviews: 143, isNew: false, isTrending: true,
    description: 'Structured Nehru jacket that instantly lifts a plain kurta. Fully lined with wooden buttons.',
    highlights: ['Fully lined', 'Wooden buttons', 'Two inner pockets', 'Tailored fit'], sizes: ['38', '40', '42', '44'], palette: ['#33424f', '#7a8b99'], image: 'https://images-static.nykaa.com/media/catalog/product/9/3/93627a1KISAH00005288_3.jpg', craftPassport: { maker: 'Manzoor Ahmad', craft: 'Hand-finished bandhgala tailoring', origin: 'Srinagar', makingDays: 4 } },
  { id: 18, slug: 'single-breasted-blazer', name: 'Boulevard Formal Blazer', category: 'formal', price: 3499, mrp: 5999, rating: 4.6, reviews: 112, isNew: true, isTrending: false,
    description: 'Half-canvassed blazer with a natural shoulder line. Works with trousers at work and denims after.',
    highlights: ['Half-canvassed front', 'Two-button closure', 'Four inner pockets', 'Tailored fit'], sizes: ['38', '40', '42', '44', '46'], palette: ['#1f2937', '#4b5a6a'], image: 'https://i.pinimg.com/originals/14/b8/62/14b862c91ef0c652ceadab090974f31c.jpg', craftPassport: { maker: 'Showkat Ahmad', craft: 'Half-canvassed tailoring', origin: 'Srinagar', makingDays: 6 } },
  { id: 19, slug: 'denim-trucker-jacket', name: 'Riverfront Denim Trucker', category: 'casual', price: 1699, mrp: 2799, rating: 4.5, reviews: 231, isNew: false, isTrending: false,
    description: '12 oz denim trucker with metal shank buttons. Breaks in nicely and goes with almost everything.',
    highlights: ['12 oz cotton denim', 'Metal shank buttons', 'Four pockets', 'Regular fit'], sizes: ['S', 'M', 'L', 'XL'], palette: ['#2b4a67', '#6b8cae'], image: 'https://pedrodelhierro.com/dw/image/v2/AAYL_PRD/on/demandware.static/-/Sites-gc-ctf-master-catalog/default/dwa5c18efb/images/hi-res/P_831210712D3.jpg?sw=800&sh=1200&sm=fit&q=90', craftPassport: { maker: 'Irfan Ahmad', craft: '12 oz denim, metal shank buttons', origin: 'Srinagar', makingDays: 3 } },
  { id: 20, slug: 'quilted-winter-jacket', name: 'Sonamarg Quilted Jacket', category: 'winter', price: 2799, mrp: 4699, rating: 4.7, reviews: 198, isNew: true, isTrending: true,
    description: 'Quilted jacket with recycled fill, a high collar and a water-repellent shell. Rated for proper north-India winters.',
    highlights: ['Recycled insulation fill', 'Water-repellent shell', 'High collar with chin guard', 'Two-way zip'], sizes: ['M', 'L', 'XL', 'XXL'], palette: ['#40372b', '#8a7a5c'], image: 'https://img01.ztat.net/article/spp-media-p1/f1cd96023b134c87950838d584de3958/d67dfcaca42d4e1591f2fe425e429d37.jpg?imwidth=762', craftPassport: { maker: 'Arshid Ahmad', craft: 'Channel quilting, hand-bound seams', origin: 'Anantnag', makingDays: 4 } },
  { id: 21, slug: 'co-ord-western-set', name: 'Nishat Ribbed Co-ord Set', category: 'western', price: 1899, mrp: 2999, rating: 4.4, reviews: 167, isNew: true, isTrending: true,
    description: 'Matching ribbed-knit top and skirt set. Wear together or split them up with the rest of your wardrobe.',
    highlights: ['Ribbed knit fabric', 'Top + skirt set', 'Stretch fit', 'Mix & match friendly'], sizes: ['XS', 'S', 'M', 'L'], palette: ['#6d4c2f', '#c49a6c'], image: 'https://www.grace-aura.com/cdn/shop/files/Knitted-Co-Ord-Womens-Rib-Knit-Loungewear-Two-Piece-Set-Grace-Aura-2_1800x1800.jpg?v=1749109240', craftPassport: { maker: 'Insha Jan', craft: 'Ribbed knit, linked seams', origin: 'Srinagar', makingDays: 3 } },
  { id: 22, slug: 'oxidised-jhumka-earrings', name: 'Old City Jhumka Earrings', category: 'jewellery', price: 699, mrp: 1199, rating: 4.5, reviews: 342, isNew: false, isTrending: false,
    description: 'Lightweight oxidised jhumkas that pair with kurtas and sarees alike. Nickel-free hooks.',
    highlights: ['Oxidised silver finish', 'Nickel-free hooks', 'Lightweight (18g pair)', 'Handcrafted'], sizes: ['One Size'], palette: ['#4a4a52', '#9a9aa5'], image: 'https://joolkart-prod-bucket.s3-ap-south-1.amazonaws.com/uploads/products/img_600/1672766928Elegant_Silver_Oxdised_Jhumka.jpeg', craftPassport: { maker: 'Mohd. Yousuf', craft: 'Oxidised silver filigree', origin: 'Srinagar', makingDays: 5 } },
  { id: 23, slug: 'canvas-sling-bag', name: 'Shikara Canvas Sling', category: 'bags', price: 999, mrp: 1699, rating: 4.3, reviews: 256, isNew: false, isTrending: false,
    description: 'Waxed canvas sling with an adjustable strap and three organised pockets. Built for daily carry.',
    highlights: ['Waxed canvas body', 'Adjustable strap', '3 pockets', 'Water resistant'], sizes: ['One Size'], palette: ['#4c5537', '#8f9c6d'], image: 'https://assets.dc-onesource.com/b/1/b14e5cbbdc7a1d0ec385713e72e7fb15.jpg', craftPassport: { maker: 'Javid Ahmad', craft: 'Waxed canvas, riveted straps', origin: 'Budgam', makingDays: 2 } },
  { id: 24, slug: 'kids-running-sneakers', name: 'Little Runner Light-Up Sneakers', category: 'kids', price: 1099, mrp: 1899, rating: 4.6, reviews: 189, isNew: true, isTrending: false,
    description: 'Feather-light sneakers with velcro straps kids can manage themselves, and soles that light up with every step.',
    highlights: ['Velcro straps', 'LED light-up sole', 'Breathable mesh', 'Anti-skid outsole'], sizes: ['UK 8C', 'UK 10C', 'UK 12C', 'UK 1', 'UK 2'], palette: ['#b3541e', '#e09a5a'], image: 'https://img.kilimall.com/c/obs/seller/100002683/goods_image/250209184158_6d8696fb9db95cee8ecd6507f5bae76e.jpg', craftPassport: { maker: 'Suhail Ahmad', craft: 'Hand-lasted knit upper', origin: 'Srinagar', makingDays: 2 } },
  { id: 25, slug: 'running-sports-shoes', name: 'Boulevard Flex Runners', category: 'footwear', price: 1499, mrp: 2499, rating: 4.4, reviews: 433, isNew: false, isTrending: true,
    description: 'Knit-upper running shoes with a responsive foam midsole. Good for morning runs and all-day wear.',
    highlights: ['Knit breathable upper', 'Foam cushioned midsole', 'High-grip outsole', 'Only 280g per shoe'], sizes: ['UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10', 'UK 11'], palette: ['#274156', '#5b84a8'], image: 'https://ae01.alicdn.com/kf/H9dd43e427453417cbed09308e3b399464.jpg', craftPassport: { maker: 'Fayaz Ahmad', craft: 'Knit upper, bonded foam sole', origin: 'Srinagar', makingDays: 2 } },
  { id: 26, slug: 'leather-strap-chronograph', name: 'Jhelum Chronograph', category: 'watches', price: 2799, mrp: 4999, rating: 4.7, reviews: 94, isNew: false, isTrending: false,
    description: 'Chronograph dials, a brushed steel case and a stitched leather strap. Looks far more expensive than it is.',
    highlights: ['Working chronograph dials', 'Brushed steel case', 'Stitched leather strap', '1-year warranty'], sizes: ['One Size'], palette: ['#3d2b1f', '#8a6642'], image: 'https://trendha.co.uk/cdn/shop/files/1623995308286.jpg?v=1733661213&width=720', craftPassport: { maker: 'Umar Farooq', craft: 'Chronograph assembly, stitched strap', origin: 'Srinagar', makingDays: 3 } },
  { id: 27, slug: 'festive-kurta-men', name: 'Eidgah Festive Silk Kurta', category: 'kurtas', price: 1899, mrp: 2999, rating: 4.6, reviews: 178, isNew: false, isTrending: false,
    description: 'Art-silk kurta with a subtle woven texture and mandarin collar. A Diwali-and-wedding season regular.',
    highlights: ['Art silk fabric', 'Mandarin collar', 'Woven texture', 'Side pockets'], sizes: ['S', 'M', 'L', 'XL', 'XXL'], palette: ['#7a5c14', '#c4a24a'], image: 'https://www.fashionsootra.com/featured/2026/06/02/hnoxwntm-4f1b4fd03f514dfcb4111278dfa017ae-1780380254.jpg', craftPassport: { maker: 'Farooq Ahmad Bhat', craft: 'Woven-texture art silk', origin: 'Srinagar', makingDays: 5 } },
  { id: 28, slug: 'leather-belt-combo', name: 'Bund Belt & Wallet Combo', category: 'accessories', price: 899, mrp: 1599, rating: 4.4, reviews: 387, isNew: true, isTrending: false,
    description: 'Reversible leather belt plus a bi-fold wallet with RFID-safe lining. An easy, safe gift pick.',
    highlights: ['Genuine leather', 'Reversible belt buckle', 'RFID-safe wallet lining', 'Gift box included'], sizes: ['32', '34', '36', '38'], palette: ['#4a3220', '#96683e'], image: 'https://5.imimg.com/data5/TF/ID/NX/SELLER-96942137/set-1404-brn-1000x1000.jpg', craftPassport: { maker: 'Bilal Ahmad Wani', craft: 'Vegetable-tanned leather goods', origin: 'Srinagar', makingDays: 2 } },
];

/** Filters the shop / search pages can ask for. Mirrors the API query. */
export interface ProductQuery {
  search?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  inStock?: boolean;
  sort?: SortOption;
  page?: number;
  limit?: number;
}

/** One page of products. `fromApi` is false when the fallback list was used. */
export interface MakerProfile {
  name: string;
  slug: string;
  craft: string;
  origin: string;
  yearsExperience: number;
  bio: string;
  note: string;
  pieces: number;
  slowestDays: number;
  fromPrice: number | null;
  onLoom: { productName: string; productSlug: string; makingDays: number } | null;
}

export interface ProductPage {
  items: Product[];
  total: number;
  page: number;
  totalPages: number;
  fromApi: boolean;
}

interface ApiProductPage {
  items: Record<string, unknown>[];
  total: number;
  page: number;
  totalPages: number;
}

@Injectable({ providedIn: 'root' })
export class ProductService {
  private api = inject(ApiService);

  // ---- built-in catalogue (instant, offline-safe) -------------------

  getCategories(): Category[] {
    return CATEGORIES;
  }

  getCategory(slug: string): Category | undefined {
    return CATEGORIES.find(c => c.slug === slug);
  }

  getProducts(): Product[] {
    return PRODUCTS;
  }

  getProduct(slug: string): Product | undefined {
    return PRODUCTS.find(p => p.slug === slug);
  }

  getTrending(): Product[] {
    return PRODUCTS.filter(p => p.isTrending);
  }

  getNewArrivals(): Product[] {
    return PRODUCTS.filter(p => p.isNew);
  }

  getByCategory(slug: string): Product[] {
    return PRODUCTS.filter(p => p.category === slug);
  }

  // "You may also like" — same category first, then other trending items
  getRelated(product: Product, count = 4): Product[] {
    const sameCategory = PRODUCTS.filter(p => p.category === product.category && p.slug !== product.slug);
    const others = PRODUCTS.filter(p => p.category !== product.category && p.isTrending);
    return [...sameCategory, ...others].slice(0, count);
  }

  countByCategory(slug: string): number {
    return PRODUCTS.filter(p => p.category === slug).length;
  }

  /** Name/category text search over the built-in list (search overlay). */
  searchLocal(query: string, limit = 6): Product[] {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return PRODUCTS.filter(p => this.matchesSearch(p, q)).slice(0, limit);
  }

  // ---- API-first calls with catalogue fallback ----------------------
  // Browsing must never break on the public site, so each of these
  // falls back to the built-in list when the API is unreachable and
  // says so via `fromApi`, letting pages show a subtle honest note.

  listProducts(query: ProductQuery): Observable<ProductPage> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 12;
    return this.api
      .get<ApiProductPage>('/products', {
        search: query.search,
        category: query.category,
        minPrice: query.minPrice,
        maxPrice: query.maxPrice,
        minRating: query.minRating,
        inStock: query.inStock ? 'true' : undefined,
        sort: query.sort && query.sort !== 'featured' ? query.sort : undefined,
        page,
        limit,
      }, 15000)
      .pipe(
        map(res => ({
          items: (res.items ?? []).map(item => this.normaliseProduct(item)),
          total: res.total ?? (res.items ?? []).length,
          page: res.page ?? page,
          totalPages: res.totalPages ?? 1,
          fromApi: true,
        })),
        catchError(() => of(this.filterLocal(query, page, limit))),
      );
  }

  /** Karigar ki dukaan — makers API se, fallback local catalogue se. */
  getMakers(limit = 6): Observable<{ items: MakerProfile[]; fromApi: boolean }> {
    return this.api
      .get<{ items: Record<string, unknown>[] }>('/makers', { limit: 48 }, 15000)
      .pipe(
        map(res => ({
          items: (res.items ?? []).map(raw => this.normaliseMaker(raw))
            .sort((a, b) => b.slowestDays - a.slowestDays).slice(0, limit),
          fromApi: true,
        })),
        catchError(() => of({ items: [], fromApi: false })),
      );
  }

  private normaliseMaker(raw: Record<string, unknown>): MakerProfile {
    const onLoom = raw['currentlyOnLoom'] as Record<string, unknown> | null;
    return {
      name: String(raw['name'] ?? ''),
      slug: String(raw['slug'] ?? ''),
      craft: String(raw['craft'] ?? ''),
      origin: String(raw['place'] ?? ''),
      yearsExperience: Number(raw['yearsExperience'] ?? 0),
      bio: String(raw['bio'] ?? ''),
      note: String(raw['note'] ?? ''),
      pieces: Number(raw['productCount'] ?? 0),
      slowestDays: Number(raw['slowestDays'] ?? 0),
      fromPrice: raw['fromPrice'] != null ? Number(raw['fromPrice']) : null,
      onLoom: onLoom
        ? { productName: String(onLoom['productName'] ?? ''), productSlug: String(onLoom['productSlug'] ?? ''), makingDays: Number(onLoom['makingDays'] ?? 0) }
        : null,
    };
  }

  getCategoriesAsync(): Observable<{ items: Category[]; fromApi: boolean }> {
    return this.api.get<{ items: Record<string, unknown>[] }>('/categories', undefined, 15000).pipe(
      map(res => ({ items: (res.items ?? []).map(c => this.normaliseCategory(c)), fromApi: true })),
      catchError(() => of({ items: CATEGORIES, fromApi: false })),
    );
  }

  /**
   * One product. A real 404 from the API means the product is gone,
   * so we only fall back when the API could not be reached at all.
   */
  getProductDetail(slug: string): Observable<{ product: Product | undefined; fromApi: boolean }> {
    return this.api.get<Record<string, unknown>>(`/products/${encodeURIComponent(slug)}`, undefined, 15000).pipe(
      map(raw => ({ product: this.normaliseProduct(unwrap(raw, 'product')), fromApi: true })),
      catchError((err: unknown) => {
        if (err instanceof ApiError && err.status === 404) {
          return of({ product: undefined, fromApi: true });
        }
        return of({ product: this.getProduct(slug), fromApi: false });
      }),
    );
  }

  getRelatedAsync(product: Product, count = 4): Observable<{ items: Product[]; fromApi: boolean }> {
    return this.api
      .get<{ items: Record<string, unknown>[] }>(`/products/${encodeURIComponent(product.slug)}/related`, undefined, 15000)
      .pipe(
        map(res => ({
          items: (res.items ?? []).map(item => this.normaliseProduct(item)).slice(0, count),
          fromApi: true,
        })),
        catchError(() => of({ items: this.getRelated(product, count), fromApi: false })),
      );
  }

  /** Bestsellers for the home rail — top rated from the API, trending locally. */
  getBestsellers(count = 8): Observable<{ items: Product[]; fromApi: boolean }> {
    return this.listProducts({ sort: 'rating', page: 1, limit: count }).pipe(
      map(page => page.fromApi
        ? { items: page.items, fromApi: true }
        : { items: this.getTrending().slice(0, count), fromApi: false }),
    );
  }

  // ---- reviews (no local fallback data — pages say so honestly) -----

  getReviews(slug: string): Observable<Review[]> {
    return this.api
      .get<{ items: Record<string, unknown>[] }>(`/products/${encodeURIComponent(slug)}/reviews`, undefined, 15000)
      .pipe(map(res => (res.items ?? []).map(r => this.normaliseReview(r))));
  }

  postReview(slug: string, rating: number, title: string, comment: string): Observable<Review> {
    return this.api
      .post<Record<string, unknown>>(`/products/${encodeURIComponent(slug)}/reviews`, { rating, title, comment })
      .pipe(map(raw => this.normaliseReview(unwrap(raw, 'review'))));
  }

  // ---- local filtering, same rules the API applies ------------------

  private filterLocal(query: ProductQuery, page: number, limit: number): ProductPage {
    let list = [...PRODUCTS];
    if (query.category && query.category !== 'all') {
      list = list.filter(p => p.category === query.category);
    }
    const q = (query.search ?? '').trim().toLowerCase();
    if (q) list = list.filter(p => this.matchesSearch(p, q));
    if (query.minPrice != null) list = list.filter(p => p.price >= query.minPrice!);
    if (query.maxPrice != null) list = list.filter(p => p.price <= query.maxPrice!);
    if (query.minRating != null) list = list.filter(p => p.rating >= query.minRating!);
    // the built-in list has no stock data, so "in stock only" cannot
    // honestly filter anything out here — everything listed is buyable

    switch (query.sort) {
      case 'price-asc': list.sort((a, b) => a.price - b.price); break;
      case 'price-desc': list.sort((a, b) => b.price - a.price); break;
      case 'discount': list.sort((a, b) => discountPercent(b) - discountPercent(a)); break;
      case 'rating': list.sort((a, b) => b.rating - a.rating); break;
      default: break; // featured = catalogue order
    }

    const total = list.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    return {
      items: list.slice((safePage - 1) * limit, safePage * limit),
      total,
      page: safePage,
      totalPages,
      fromApi: false,
    };
  }

  private matchesSearch(product: Product, q: string): boolean {
    const categoryName = this.getCategory(product.category)?.name ?? '';
    const passport = product.craftPassport;
    return product.name.toLowerCase().includes(q)
      || product.category.toLowerCase().includes(q)
      || categoryName.toLowerCase().includes(q)
      || product.description.toLowerCase().includes(q)
      || (passport?.maker.toLowerCase().includes(q) ?? false)
      || (passport?.craft.toLowerCase().includes(q) ?? false)
      || (passport?.origin.toLowerCase().includes(q) ?? false);
  }

  // ---- API payload -> our models ------------------------------------
  // Kept forgiving: the catalogue should render even if the API omits
  // a decorative field like the palette or sends category as an object.

  private normaliseProduct(raw: Record<string, unknown>): Product {
    const local = typeof raw['slug'] === 'string' ? this.getProduct(raw['slug']) : undefined;
    const categoryRaw = raw['category'];
    const category = typeof categoryRaw === 'string'
      ? categoryRaw
      : String((categoryRaw as Record<string, unknown> | null)?.['slug'] ?? local?.category ?? '');
    const variants = Array.isArray(raw['variants'])
      ? (raw['variants'] as Record<string, unknown>[]).map<ProductVariant>(v => ({
          id: (v['id'] as string | number) ?? String(v['size'] ?? ''),
          size: String(v['size'] ?? ''),
          stock: Number(v['stock'] ?? 0),
        }))
      : undefined;
    const palette = Array.isArray(raw['palette']) && raw['palette'].length >= 2
      ? [String(raw['palette'][0]), String(raw['palette'][1])] as [string, string]
      : (local?.palette ?? this.getCategory(category)?.palette ?? ['#8c2f39', '#d98a94']);
    return {
      id: (raw['id'] as string | number) ?? local?.id ?? String(raw['slug'] ?? ''),
      slug: String(raw['slug'] ?? ''),
      name: String(raw['name'] ?? local?.name ?? ''),
      category,
      price: Number(raw['price'] ?? local?.price ?? 0),
      mrp: Number(raw['mrp'] ?? local?.mrp ?? raw['price'] ?? 0),
      rating: Number(raw['rating'] ?? local?.rating ?? 0),
      reviews: Number(raw['reviews'] ?? local?.reviews ?? 0),
      isNew: Boolean(raw['isNew'] ?? local?.isNew ?? false),
      isTrending: Boolean(raw['isTrending'] ?? local?.isTrending ?? false),
      description: String(raw['description'] ?? local?.description ?? ''),
      highlights: Array.isArray(raw['highlights'])
        ? (raw['highlights'] as unknown[]).map(String)
        : (local?.highlights ?? []),
      sizes: Array.isArray(raw['sizes']) && raw['sizes'].length
        ? (raw['sizes'] as unknown[]).map(String)
        : (variants?.map(v => v.size) ?? local?.sizes ?? ['One Size']),
      palette,
      image: String(raw['image'] ?? local?.image ?? ''),
      variants,
      craftPassport: this.normalisePassport(raw['craftPassport']) ?? local?.craftPassport,
      stock: raw['stock'] != null ? Number(raw['stock']) : undefined,
    };
  }

  private normalisePassport(raw: unknown): CraftPassport | undefined {
    if (!raw || typeof raw !== 'object') return undefined;
    const p = raw as Record<string, unknown>;
    if (!p['maker'] && !p['craft']) return undefined;
    return {
      maker: String(p['maker'] ?? ''),
      craft: String(p['craft'] ?? ''),
      origin: String(p['origin'] ?? ''),
      makingDays: Number(p['makingDays'] ?? 0),
    };
  }

  private normaliseCategory(raw: Record<string, unknown>): Category {
    const slug = String(raw['slug'] ?? '');
    const local = this.getCategory(slug);
    const palette = Array.isArray(raw['palette']) && raw['palette'].length >= 2
      ? [String(raw['palette'][0]), String(raw['palette'][1])] as [string, string]
      : (local?.palette ?? ['#8c2f39', '#d98a94']);
    return {
      slug,
      name: String(raw['name'] ?? local?.name ?? slug),
      blurb: String(raw['blurb'] ?? raw['description'] ?? local?.blurb ?? ''),
      palette,
      image: String(raw['image'] ?? local?.image ?? ''),
      productCount: raw['productCount'] != null
        ? Number(raw['productCount'])
        : (raw['count'] != null ? Number(raw['count']) : undefined),
    };
  }

  private normaliseReview(raw: Record<string, unknown>): Review {
    const user = raw['user'] as Record<string, unknown> | undefined;
    return {
      id: (raw['id'] as string | number) ?? Math.random().toString(36).slice(2),
      authorName: String(raw['authorName'] ?? raw['name'] ?? user?.['name'] ?? 'Verified buyer'),
      rating: Number(raw['rating'] ?? 0),
      title: raw['title'] ? String(raw['title']) : undefined,
      comment: String(raw['comment'] ?? raw['text'] ?? raw['body'] ?? ''),
      createdAt: raw['createdAt'] ? String(raw['createdAt']) : undefined,
    };
  }
}

/** Some endpoints wrap the payload ({ product: {...} }), some do not. */
function unwrap(raw: Record<string, unknown>, key: string): Record<string, unknown> {
  const inner = raw?.[key];
  return inner && typeof inner === 'object' ? (inner as Record<string, unknown>) : raw;
}
