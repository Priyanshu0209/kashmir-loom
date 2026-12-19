// Catalogue seed data, copied from the storefront's product service so the
// API and the frontend show exactly the same 14 categories and 28 products.
// Author: Priyanshu Pal

export const seedCategories = [
  {
    "slug": "shirts",
    "name": "Shirts",
    "blurb": "Crisp cottons & everyday classics",
    "palette": [
      "#7a4b2a",
      "#c99a5b"
    ],
    "image": "https://a.storyblok.com/f/238293/1590x1800/32e7723e64/linen-beautiful-4.jpg"
  },
  {
    "slug": "kurtas",
    "name": "Kurtas",
    "blurb": "Hand-finished festive staples",
    "palette": [
      "#8c2f39",
      "#d98a94"
    ],
    "image": "https://images-static.nykaa.com/media/catalog/product/e/4/e456b5aNL_KISAH00003986_1.jpg"
  },
  {
    "slug": "shawls",
    "name": "Shawls",
    "blurb": "Pure pashmina, woven in Kashmir",
    "palette": [
      "#5b3a6e",
      "#a583c4"
    ],
    "image": "https://www.kashmirbox.com/cdn/shop/files/DSC_0479_dde24738-6b60-4290-8e66-9ac546dcf63a.jpg?v=1739682218"
  },
  {
    "slug": "ethnic",
    "name": "Ethnic",
    "blurb": "Celebration-ready traditional wear",
    "palette": [
      "#a03d2d",
      "#e09a6c"
    ],
    "image": "https://kalistastudio.in/cdn/shop/files/LH-158_2_8_e5d211f6-d76b-49cd-9cff-f54b89bc7d5c_900x.jpg?v=1737978961"
  },
  {
    "slug": "formal",
    "name": "Formal",
    "blurb": "Sharp fits for work & occasions",
    "palette": [
      "#26324b",
      "#5f7195"
    ],
    "image": "https://i.pinimg.com/736x/04/cf/71/04cf7118a092024ca073ea02fbbb97de.jpg"
  },
  {
    "slug": "casual",
    "name": "Casual",
    "blurb": "Relaxed tees, denims & layers",
    "palette": [
      "#3f6212",
      "#84a94e"
    ],
    "image": "https://images.squarespace-cdn.com/content/v1/579c97c244024362ebfb62c7/1469923603568-RN4RPK8A2HRK4THHL10Z/Screen+Shot+2016-07-30+at+8.05.57+PM.png?format=1000w"
  },
  {
    "slug": "winter",
    "name": "Winter",
    "blurb": "Woollens that actually keep you warm",
    "palette": [
      "#374151",
      "#8b98a9"
    ],
    "image": "https://i.pinimg.com/originals/ff/b2/2e/ffb22e7b5db962d0fce5afcc6eb5462b.jpg"
  },
  {
    "slug": "western",
    "name": "Western",
    "blurb": "Dresses, co-ords & modern cuts",
    "palette": [
      "#9d2c4f",
      "#e08bb0"
    ],
    "image": "https://i.pinimg.com/originals/36/a9/7c/36a97cf7b50d5ab847e230a0dea7a31d.jpg"
  },
  {
    "slug": "accessories",
    "name": "Accessories",
    "blurb": "Belts, caps, scarves & more",
    "palette": [
      "#6b4f2e",
      "#b8935a"
    ],
    "image": "https://g-images-process.voghion.com/?bucket=voghion&resize=%7B%22width%22%3A800%7D&image=productImages%2Fba156927eefcd6c5720272924005a8b1_voghion800x800.jpg&fe=20250304"
  },
  {
    "slug": "jewellery",
    "name": "Jewellery",
    "blurb": "Certified handcrafted pieces",
    "palette": [
      "#8a6d1f",
      "#d9b64a"
    ],
    "image": "https://www.kushals.com/cdn/shop/files/kundan-necklace-kundan-necklace-182305-1171373898.jpg?v=1748974985&width=900"
  },
  {
    "slug": "bags",
    "name": "Bags",
    "blurb": "Totes, slings & travel picks",
    "palette": [
      "#704214",
      "#b98a56"
    ],
    "image": "https://i.etsystatic.com/32918064/r/il/4c5a95/7929432471/il_600x600.7929432471_kow4.jpg"
  },
  {
    "slug": "kids",
    "name": "Kids",
    "blurb": "Soft, sturdy & playful",
    "palette": [
      "#0e7490",
      "#5fc3d8"
    ],
    "image": "https://assets.myntassets.com/h_1440,q_75,w_1080/v1/assets/images/2025/JULY/24/HVH7d65g_6472e4f6afc7473b8a9a3ef6ba23dd8c.jpg"
  },
  {
    "slug": "footwear",
    "name": "Footwear",
    "blurb": "Mojaris, sneakers & sandals",
    "palette": [
      "#57534e",
      "#a8a29e"
    ],
    "image": "https://www.korakari.com/cdn/shop/files/Jutti-Men-05_5.jpg?v=1721992815&width=700"
  },
  {
    "slug": "watches",
    "name": "Watches",
    "blurb": "Timeless dials, honest prices",
    "palette": [
      "#1c2b33",
      "#52707e"
    ],
    "image": "https://framerusercontent.com/images/Ft212nb1RQ4snMG7S0UkYZJ3n8.jpg?width=1024&height=1024"
  }
];

export const seedProducts = [
  {
    "id": 1,
    "slug": "kashmiri-pashmina-shawl",
    "name": "Handwoven Pashmina Shawl",
    "category": "shawls",
    "price": 4499,
    "mrp": 11999,
    "rating": 4.9,
    "reviews": 412,
    "isNew": false,
    "isTrending": true,
    "description": "Pure pashmina handwoven by Kashmiri artisans on traditional wooden looms. Feather-light, warm, and finished with a hand-knotted fringe.",
    "highlights": [
      "100% pure pashmina wool",
      "Handwoven in Kashmir",
      "Certified authentic craft",
      "Dry clean only"
    ],
    "sizes": [
      "One Size"
    ],
    "palette": [
      "#5b3a6e",
      "#a583c4"
    ],
    "image": "https://www.angelajey.com/cdn/shop/files/pashmina-blog-post-hero.png?v=1790331954&width=1100"
  },
  {
    "id": 2,
    "slug": "chikankari-cotton-kurta",
    "name": "Chikankari Cotton Kurta",
    "category": "kurtas",
    "price": 1299,
    "mrp": 1999,
    "rating": 4.6,
    "reviews": 238,
    "isNew": true,
    "isTrending": true,
    "description": "Breathable mulmul cotton kurta with delicate hand embroidery. An easy festive staple that also works for everyday wear.",
    "highlights": [
      "Mulmul cotton",
      "Hand embroidery",
      "Side slits, regular fit",
      "Machine wash gentle"
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL",
      "XXL"
    ],
    "palette": [
      "#8c2f39",
      "#d98a94"
    ],
    "image": "https://images-static.nykaa.com/media/catalog/product/e/4/e456b5aNL_KISAH00003986_1.jpg"
  },
  {
    "id": 3,
    "slug": "oxford-formal-shirt",
    "name": "Oxford Formal Shirt",
    "category": "formal",
    "price": 1099,
    "mrp": 1699,
    "rating": 4.5,
    "reviews": 521,
    "isNew": false,
    "isTrending": true,
    "description": "A sharp oxford-weave shirt with a structured collar and wrinkle-resistant finish. Made for long workdays.",
    "highlights": [
      "Cotton-rich oxford weave",
      "Wrinkle resistant",
      "Slim fit",
      "Single chest pocket"
    ],
    "sizes": [
      "38",
      "40",
      "42",
      "44",
      "46"
    ],
    "palette": [
      "#26324b",
      "#5f7195"
    ],
    "image": "https://i.pinimg.com/736x/04/cf/71/04cf7118a092024ca073ea02fbbb97de.jpg"
  },
  {
    "id": 4,
    "slug": "linen-casual-shirt",
    "name": "Breezy Linen Casual Shirt",
    "category": "shirts",
    "price": 999,
    "mrp": 1499,
    "rating": 4.4,
    "reviews": 187,
    "isNew": true,
    "isTrending": false,
    "description": "Airy European flax linen shirt with a relaxed camp collar. Gets softer with every wash.",
    "highlights": [
      "100% flax linen",
      "Camp collar",
      "Relaxed fit",
      "Natural shell buttons"
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL"
    ],
    "palette": [
      "#7a4b2a",
      "#c99a5b"
    ],
    "image": "https://a.storyblok.com/f/238293/1590x1800/32e7723e64/linen-beautiful-4.jpg"
  },
  {
    "id": 5,
    "slug": "embroidered-ethnic-kurta-set",
    "name": "Embroidered Ethnic Kurta Set",
    "category": "ethnic",
    "price": 2499,
    "mrp": 4199,
    "rating": 4.7,
    "reviews": 156,
    "isNew": true,
    "isTrending": true,
    "description": "Festive kurta-pyjama set with fine thread embroidery on the placket and cuffs. Ready for weddings and celebrations.",
    "highlights": [
      "Art silk blend",
      "Kurta + pyjama set",
      "Thread embroidery",
      "Regular fit"
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL",
      "XXL"
    ],
    "palette": [
      "#a03d2d",
      "#e09a6c"
    ],
    "image": "https://cdn.shopify.com/s/files/1/0606/5864/7273/files/TMKB0185MGR_1_c22fe095-c184-4ac2-b102-e2d8deff0bf3.jpg?v=1742806602"
  },
  {
    "id": 6,
    "slug": "merino-wool-sweater",
    "name": "Merino Wool Crew Sweater",
    "category": "winter",
    "price": 1799,
    "mrp": 2799,
    "rating": 4.8,
    "reviews": 324,
    "isNew": false,
    "isTrending": true,
    "description": "Fine-gauge merino sweater that layers over shirts without bulk. Naturally warm and odour resistant.",
    "highlights": [
      "100% merino wool",
      "Fine 14-gauge knit",
      "Ribbed cuffs & hem",
      "Hand wash cold"
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL"
    ],
    "palette": [
      "#374151",
      "#8b98a9"
    ],
    "image": "https://i.pinimg.com/originals/ff/b2/2e/ffb22e7b5db962d0fce5afcc6eb5462b.jpg"
  },
  {
    "id": 7,
    "slug": "floral-western-dress",
    "name": "Floral Midi Western Dress",
    "category": "western",
    "price": 1599,
    "mrp": 2699,
    "rating": 4.5,
    "reviews": 203,
    "isNew": true,
    "isTrending": false,
    "description": "Flowy midi dress in a soft floral print with a smocked back for an easy fit. Pockets included, obviously.",
    "highlights": [
      "Rayon crepe",
      "Smocked back panel",
      "Side pockets",
      "Midi length"
    ],
    "sizes": [
      "XS",
      "S",
      "M",
      "L",
      "XL"
    ],
    "palette": [
      "#9d2c4f",
      "#e08bb0"
    ],
    "image": "https://i.pinimg.com/originals/36/a9/7c/36a97cf7b50d5ab847e230a0dea7a31d.jpg"
  },
  {
    "id": 8,
    "slug": "graphic-crew-tee",
    "name": "Everyday Graphic Crew Tee",
    "category": "casual",
    "price": 599,
    "mrp": 999,
    "rating": 4.3,
    "reviews": 640,
    "isNew": false,
    "isTrending": false,
    "description": "240 GSM combed cotton tee with a minimal chest print. Pre-shrunk, so the fit you buy is the fit you keep.",
    "highlights": [
      "240 GSM combed cotton",
      "Pre-shrunk fabric",
      "Ribbed crew neck",
      "Regular fit"
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL",
      "XXL"
    ],
    "palette": [
      "#3f6212",
      "#84a94e"
    ],
    "image": "https://down-tw.img.susercontent.com/file/22900dd8ba71f688c10bb19a42099ed4@resize_w1200_nl"
  },
  {
    "id": 9,
    "slug": "kundan-jewellery-set",
    "name": "Handcrafted Kundan Jewellery Set",
    "category": "jewellery",
    "price": 2999,
    "mrp": 9999,
    "rating": 4.8,
    "reviews": 98,
    "isNew": true,
    "isTrending": true,
    "description": "Necklace and earring set made by hand with kundan stones on a gold-toned base. Comes with an authenticity certificate.",
    "highlights": [
      "Handcrafted kundan work",
      "Gold-toned finish",
      "Certificate of authenticity",
      "Gift box included"
    ],
    "sizes": [
      "One Size"
    ],
    "palette": [
      "#8a6d1f",
      "#d9b64a"
    ],
    "image": "https://www.kushals.com/cdn/shop/files/kundan-necklace-kundan-necklace-182305-1171373898.jpg?v=1748974985&width=900"
  },
  {
    "id": 10,
    "slug": "leather-tote-bag",
    "name": "Structured Leather Tote Bag",
    "category": "bags",
    "price": 2199,
    "mrp": 3499,
    "rating": 4.6,
    "reviews": 142,
    "isNew": false,
    "isTrending": true,
    "description": "Full-grain leather tote that fits a 14-inch laptop, with a zipped inner pocket and magnetic closure.",
    "highlights": [
      "Full-grain leather",
      "Fits 14-inch laptop",
      "Zipped inner pocket",
      "Cotton lining"
    ],
    "sizes": [
      "One Size"
    ],
    "palette": [
      "#704214",
      "#b98a56"
    ],
    "image": "https://i.etsystatic.com/32918064/r/il/4c5a95/7929432471/il_600x600.7929432471_kow4.jpg"
  },
  {
    "id": 11,
    "slug": "kids-cotton-festive-set",
    "name": "Kids Cotton Festive Set",
    "category": "kids",
    "price": 899,
    "mrp": 1399,
    "rating": 4.7,
    "reviews": 264,
    "isNew": true,
    "isTrending": false,
    "description": "Soft cotton kurta set for kids with skin-friendly dyes and easy buttons. Festive look, zero itch.",
    "highlights": [
      "100% cotton",
      "Skin-friendly dyes",
      "Easy front buttons",
      "2-piece set"
    ],
    "sizes": [
      "2-3Y",
      "4-5Y",
      "6-7Y",
      "8-9Y"
    ],
    "palette": [
      "#0e7490",
      "#5fc3d8"
    ],
    "image": "https://assets.myntassets.com/h_1440,q_75,w_1080/v1/assets/images/2025/JULY/24/HVH7d65g_6472e4f6afc7473b8a9a3ef6ba23dd8c.jpg"
  },
  {
    "id": 12,
    "slug": "handcrafted-leather-mojari",
    "name": "Handcrafted Leather Mojari",
    "category": "footwear",
    "price": 1199,
    "mrp": 1899,
    "rating": 4.5,
    "reviews": 176,
    "isNew": false,
    "isTrending": false,
    "description": "Traditional mojari juttis in soft leather with cushioned insoles, so they look festive and feel wearable all day.",
    "highlights": [
      "Genuine leather upper",
      "Cushioned insole",
      "Hand-stitched",
      "Pairs with ethnic & fusion"
    ],
    "sizes": [
      "UK 6",
      "UK 7",
      "UK 8",
      "UK 9",
      "UK 10"
    ],
    "palette": [
      "#57534e",
      "#a8a29e"
    ],
    "image": "https://www.korakari.com/cdn/shop/files/Jutti-Men-05_5.jpg?v=1721992815&width=700"
  },
  {
    "id": 13,
    "slug": "minimal-analog-watch",
    "name": "Minimal Analog Watch",
    "category": "watches",
    "price": 1899,
    "mrp": 2999,
    "rating": 4.6,
    "reviews": 219,
    "isNew": true,
    "isTrending": true,
    "description": "Clean 40mm dial, Japanese quartz movement and a genuine leather strap. Understated on purpose.",
    "highlights": [
      "Japanese quartz movement",
      "40mm steel case",
      "Genuine leather strap",
      "5ATM water resistant"
    ],
    "sizes": [
      "One Size"
    ],
    "palette": [
      "#1c2b33",
      "#52707e"
    ],
    "image": "https://framerusercontent.com/images/Ft212nb1RQ4snMG7S0UkYZJ3n8.jpg?width=1024&height=1024"
  },
  {
    "id": 14,
    "slug": "wool-scarf-stole",
    "name": "Wool Scarf & Stole",
    "category": "accessories",
    "price": 799,
    "mrp": 1099,
    "rating": 4.4,
    "reviews": 131,
    "isNew": false,
    "isTrending": false,
    "description": "Warm wool-blend stole in a woven check pattern. Works as a scarf, wrap or travel layer.",
    "highlights": [
      "Wool blend",
      "Woven check pattern",
      "Generous 70 x 200 cm size",
      "Fringed ends"
    ],
    "sizes": [
      "One Size"
    ],
    "palette": [
      "#6b4f2e",
      "#b8935a"
    ],
    "image": "https://g-images-process.voghion.com/?bucket=voghion&resize=%7B%22width%22%3A800%7D&image=productImages%2Fba156927eefcd6c5720272924005a8b1_voghion800x800.jpg&fe=20250304"
  },
  {
    "id": 15,
    "slug": "silk-blend-saree-shawl",
    "name": "Silk Blend Ceremonial Shawl",
    "category": "shawls",
    "price": 3299,
    "mrp": 5499,
    "rating": 4.8,
    "reviews": 87,
    "isNew": true,
    "isTrending": false,
    "description": "Silk-blend shawl with a woven zari border, made for ceremonies and gifting. Drapes beautifully over ethnic wear.",
    "highlights": [
      "Silk blend with zari border",
      "Hand-finished edges",
      "Gift-ready packaging",
      "Dry clean only"
    ],
    "sizes": [
      "One Size"
    ],
    "palette": [
      "#7c2d4e",
      "#c47a9a"
    ],
    "image": "https://www.kashmirbox.com/cdn/shop/files/901977.jpg?v=1699943292&width=900"
  },
  {
    "id": 16,
    "slug": "checked-flannel-shirt",
    "name": "Checked Flannel Shirt",
    "category": "shirts",
    "price": 899,
    "mrp": 1499,
    "rating": 4.4,
    "reviews": 298,
    "isNew": false,
    "isTrending": true,
    "description": "Brushed flannel shirt in a yarn-dyed check. Warm enough to double up as a light overshirt.",
    "highlights": [
      "Brushed cotton flannel",
      "Yarn-dyed checks",
      "Two flap pockets",
      "Regular fit"
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL",
      "XXL"
    ],
    "palette": [
      "#7a2e2e",
      "#c47a5a"
    ],
    "image": "https://www.hancockfashion.com/cdn/shop/files/30812175_9676_Black-White_copy.jpg?v=1783163150&width=900"
  },
  {
    "id": 17,
    "slug": "nehru-jacket",
    "name": "Classic Nehru Jacket",
    "category": "ethnic",
    "price": 1999,
    "mrp": 3299,
    "rating": 4.7,
    "reviews": 143,
    "isNew": false,
    "isTrending": true,
    "description": "Structured Nehru jacket that instantly lifts a plain kurta. Fully lined with wooden buttons.",
    "highlights": [
      "Fully lined",
      "Wooden buttons",
      "Two inner pockets",
      "Tailored fit"
    ],
    "sizes": [
      "38",
      "40",
      "42",
      "44"
    ],
    "palette": [
      "#33424f",
      "#7a8b99"
    ],
    "image": "https://images-static.nykaa.com/media/catalog/product/9/3/93627a1KISAH00005288_3.jpg"
  },
  {
    "id": 18,
    "slug": "single-breasted-blazer",
    "name": "Single-Breasted Formal Blazer",
    "category": "formal",
    "price": 3499,
    "mrp": 5999,
    "rating": 4.6,
    "reviews": 112,
    "isNew": true,
    "isTrending": false,
    "description": "Half-canvassed blazer with a natural shoulder line. Works with trousers at work and denims after.",
    "highlights": [
      "Half-canvassed front",
      "Two-button closure",
      "Four inner pockets",
      "Tailored fit"
    ],
    "sizes": [
      "38",
      "40",
      "42",
      "44",
      "46"
    ],
    "palette": [
      "#1f2937",
      "#4b5a6a"
    ],
    "image": "https://i.pinimg.com/originals/14/b8/62/14b862c91ef0c652ceadab090974f31c.jpg"
  },
  {
    "id": 19,
    "slug": "denim-trucker-jacket",
    "name": "Denim Trucker Jacket",
    "category": "casual",
    "price": 1699,
    "mrp": 2799,
    "rating": 4.5,
    "reviews": 231,
    "isNew": false,
    "isTrending": false,
    "description": "12 oz denim trucker with metal shank buttons. Breaks in nicely and goes with almost everything.",
    "highlights": [
      "12 oz cotton denim",
      "Metal shank buttons",
      "Four pockets",
      "Regular fit"
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL"
    ],
    "palette": [
      "#2b4a67",
      "#6b8cae"
    ],
    "image": "https://pedrodelhierro.com/dw/image/v2/AAYL_PRD/on/demandware.static/-/Sites-gc-ctf-master-catalog/default/dwa5c18efb/images/hi-res/P_831210712D3.jpg?sw=800&sh=1200&sm=fit&q=90"
  },
  {
    "id": 20,
    "slug": "quilted-winter-jacket",
    "name": "Quilted Winter Jacket",
    "category": "winter",
    "price": 2799,
    "mrp": 4699,
    "rating": 4.7,
    "reviews": 198,
    "isNew": true,
    "isTrending": true,
    "description": "Quilted jacket with recycled fill, a high collar and a water-repellent shell. Rated for proper north-India winters.",
    "highlights": [
      "Recycled insulation fill",
      "Water-repellent shell",
      "High collar with chin guard",
      "Two-way zip"
    ],
    "sizes": [
      "M",
      "L",
      "XL",
      "XXL"
    ],
    "palette": [
      "#40372b",
      "#8a7a5c"
    ],
    "image": "https://img01.ztat.net/article/spp-media-p1/f1cd96023b134c87950838d584de3958/d67dfcaca42d4e1591f2fe425e429d37.jpg?imwidth=762"
  },
  {
    "id": 21,
    "slug": "co-ord-western-set",
    "name": "Ribbed Co-ord Western Set",
    "category": "western",
    "price": 1899,
    "mrp": 2999,
    "rating": 4.4,
    "reviews": 167,
    "isNew": true,
    "isTrending": true,
    "description": "Matching ribbed-knit top and skirt set. Wear together or split them up with the rest of your wardrobe.",
    "highlights": [
      "Ribbed knit fabric",
      "Top + skirt set",
      "Stretch fit",
      "Mix & match friendly"
    ],
    "sizes": [
      "XS",
      "S",
      "M",
      "L"
    ],
    "palette": [
      "#6d4c2f",
      "#c49a6c"
    ],
    "image": "https://www.grace-aura.com/cdn/shop/files/Knitted-Co-Ord-Womens-Rib-Knit-Loungewear-Two-Piece-Set-Grace-Aura-2_1800x1800.jpg?v=1749109240"
  },
  {
    "id": 22,
    "slug": "oxidised-jhumka-earrings",
    "name": "Oxidised Silver Jhumka Earrings",
    "category": "jewellery",
    "price": 699,
    "mrp": 1199,
    "rating": 4.5,
    "reviews": 342,
    "isNew": false,
    "isTrending": false,
    "description": "Lightweight oxidised jhumkas that pair with kurtas and sarees alike. Nickel-free hooks.",
    "highlights": [
      "Oxidised silver finish",
      "Nickel-free hooks",
      "Lightweight (18g pair)",
      "Handcrafted"
    ],
    "sizes": [
      "One Size"
    ],
    "palette": [
      "#4a4a52",
      "#9a9aa5"
    ],
    "image": "https://joolkart-prod-bucket.s3-ap-south-1.amazonaws.com/uploads/products/img_600/1672766928Elegant_Silver_Oxdised_Jhumka.jpeg"
  },
  {
    "id": 23,
    "slug": "canvas-sling-bag",
    "name": "Canvas Crossbody Sling Bag",
    "category": "bags",
    "price": 999,
    "mrp": 1699,
    "rating": 4.3,
    "reviews": 256,
    "isNew": false,
    "isTrending": false,
    "description": "Waxed canvas sling with an adjustable strap and three organised pockets. Built for daily carry.",
    "highlights": [
      "Waxed canvas body",
      "Adjustable strap",
      "3 pockets",
      "Water resistant"
    ],
    "sizes": [
      "One Size"
    ],
    "palette": [
      "#4c5537",
      "#8f9c6d"
    ],
    "image": "https://assets.dc-onesource.com/b/1/b14e5cbbdc7a1d0ec385713e72e7fb15.jpg"
  },
  {
    "id": 24,
    "slug": "kids-running-sneakers",
    "name": "Kids Light-Up Running Sneakers",
    "category": "kids",
    "price": 1099,
    "mrp": 1899,
    "rating": 4.6,
    "reviews": 189,
    "isNew": true,
    "isTrending": false,
    "description": "Feather-light sneakers with velcro straps kids can manage themselves, and soles that light up with every step.",
    "highlights": [
      "Velcro straps",
      "LED light-up sole",
      "Breathable mesh",
      "Anti-skid outsole"
    ],
    "sizes": [
      "UK 8C",
      "UK 10C",
      "UK 12C",
      "UK 1",
      "UK 2"
    ],
    "palette": [
      "#b3541e",
      "#e09a5a"
    ],
    "image": "https://img.kilimall.com/c/obs/seller/100002683/goods_image/250209184158_6d8696fb9db95cee8ecd6507f5bae76e.jpg"
  },
  {
    "id": 25,
    "slug": "running-sports-shoes",
    "name": "Flex Running Sports Shoes",
    "category": "footwear",
    "price": 1499,
    "mrp": 2499,
    "rating": 4.4,
    "reviews": 433,
    "isNew": false,
    "isTrending": true,
    "description": "Knit-upper running shoes with a responsive foam midsole. Good for morning runs and all-day wear.",
    "highlights": [
      "Knit breathable upper",
      "Foam cushioned midsole",
      "High-grip outsole",
      "Only 280g per shoe"
    ],
    "sizes": [
      "UK 6",
      "UK 7",
      "UK 8",
      "UK 9",
      "UK 10",
      "UK 11"
    ],
    "palette": [
      "#274156",
      "#5b84a8"
    ],
    "image": "https://ae01.alicdn.com/kf/H9dd43e427453417cbed09308e3b399464.jpg"
  },
  {
    "id": 26,
    "slug": "leather-strap-chronograph",
    "name": "Leather Strap Chronograph",
    "category": "watches",
    "price": 2799,
    "mrp": 4999,
    "rating": 4.7,
    "reviews": 94,
    "isNew": false,
    "isTrending": false,
    "description": "Chronograph dials, a brushed steel case and a stitched leather strap. Looks far more expensive than it is.",
    "highlights": [
      "Working chronograph dials",
      "Brushed steel case",
      "Stitched leather strap",
      "1-year warranty"
    ],
    "sizes": [
      "One Size"
    ],
    "palette": [
      "#3d2b1f",
      "#8a6642"
    ],
    "image": "https://trendha.co.uk/cdn/shop/files/1623995308286.jpg?v=1733661213&width=720"
  },
  {
    "id": 27,
    "slug": "festive-kurta-men",
    "name": "Festive Silk Kurta",
    "category": "kurtas",
    "price": 1899,
    "mrp": 2999,
    "rating": 4.6,
    "reviews": 178,
    "isNew": false,
    "isTrending": false,
    "description": "Art-silk kurta with a subtle woven texture and mandarin collar. A Diwali-and-wedding season regular.",
    "highlights": [
      "Art silk fabric",
      "Mandarin collar",
      "Woven texture",
      "Side pockets"
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL",
      "XXL"
    ],
    "palette": [
      "#7a5c14",
      "#c4a24a"
    ],
    "image": "https://www.fashionsootra.com/featured/2026/06/02/hnoxwntm-4f1b4fd03f514dfcb4111278dfa017ae-1780380254.jpg"
  },
  {
    "id": 28,
    "slug": "leather-belt-combo",
    "name": "Leather Belt & Wallet Combo",
    "category": "accessories",
    "price": 899,
    "mrp": 1599,
    "rating": 4.4,
    "reviews": 387,
    "isNew": true,
    "isTrending": false,
    "description": "Reversible leather belt plus a bi-fold wallet with RFID-safe lining. An easy, safe gift pick.",
    "highlights": [
      "Genuine leather",
      "Reversible belt buckle",
      "RFID-safe wallet lining",
      "Gift box included"
    ],
    "sizes": [
      "32",
      "34",
      "36",
      "38"
    ],
    "palette": [
      "#4a3220",
      "#96683e"
    ],
    "image": "https://5.imimg.com/data5/TF/ID/NX/SELLER-96942137/set-1404-brn-1000x1000.jpg"
  }
];
