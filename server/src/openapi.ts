// Hand-written OpenAPI description of the API. Served as JSON at
// /api/v1/openapi.json and as browsable Swagger UI at /api-docs.
// Author: Priyanshu Pal

const errorResponse = {
  description: 'Error',
  content: {
    'application/json': {
      schema: { type: 'object', properties: { error: { type: 'string' } } },
    },
  },
};

const ok = (description: string) => ({ description });

export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Kashmir Loom API',
    version: '1.0.0',
    description:
      'Backend for Kashmir Loom. Every product carries a Craft Passport ' +
      '(maker, technique, origin, makingDays). Prices are whole rupees. ' +
      'Authenticated routes need an "Authorization: Bearer <token>" header.',
    contact: { name: 'Priyanshu Pal' },
  },
  servers: [{ url: '/api/v1' }],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
  },
  paths: {
    '/health': { get: { summary: 'Health check (database connectivity included)', responses: { 200: ok('Server is up') } } },
    '/categories': { get: { summary: 'List categories with product counts', responses: { 200: ok('Categories') } } },
    '/products': {
      get: {
        summary: 'List products (search, filter, sort, paginate)',
        parameters: [
          { name: 'search', in: 'query', schema: { type: 'string' } },
          { name: 'category', in: 'query', schema: { type: 'string' }, description: 'Category slug' },
          { name: 'minPrice', in: 'query', schema: { type: 'integer' } },
          { name: 'maxPrice', in: 'query', schema: { type: 'integer' } },
          { name: 'minRating', in: 'query', schema: { type: 'number' } },
          { name: 'inStock', in: 'query', schema: { type: 'string', enum: ['true', 'false'] } },
          {
            name: 'sort',
            in: 'query',
            schema: { type: 'string', enum: ['price-asc', 'price-desc', 'discount', 'rating', 'newest', 'popular'] },
          },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 12, maximum: 48 } },
        ],
        responses: { 200: ok('Paginated products'), 400: errorResponse },
      },
    },
    '/products/{slug}': {
      get: {
        summary: 'Product detail',
        parameters: [{ name: 'slug', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: ok('Product'), 404: errorResponse },
      },
    },
    '/products/{slug}/related': {
      get: {
        summary: 'Related products',
        parameters: [{ name: 'slug', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: ok('Related products'), 404: errorResponse },
      },
    },
    '/products/{slug}/reviews': {
      get: {
        summary: 'List reviews for a product',
        parameters: [{ name: 'slug', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: ok('Reviews'), 404: errorResponse },
      },
      post: {
        summary: 'Write or update your review (login required)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'slug', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['rating'],
                properties: {
                  rating: { type: 'integer', minimum: 1, maximum: 5 },
                  title: { type: 'string' },
                  body: { type: 'string' },
                },
              },
            },
          },
        },
        responses: { 201: ok('Saved review'), 400: errorResponse, 401: errorResponse },
      },
    },
    '/auth/register': {
      post: {
        summary: 'Create an account',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'email', 'password'],
                properties: {
                  name: { type: 'string' },
                  email: { type: 'string', format: 'email' },
                  password: { type: 'string', minLength: 8 },
                },
              },
            },
          },
        },
        responses: { 201: ok('Token and user'), 400: errorResponse, 409: errorResponse },
      },
    },
    '/auth/login': {
      post: {
        summary: 'Log in',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: { email: { type: 'string' }, password: { type: 'string' } },
              },
            },
          },
        },
        responses: { 200: ok('Token and user'), 401: errorResponse },
      },
    },
    '/auth/me': {
      get: { summary: 'Current user', security: [{ bearerAuth: [] }], responses: { 200: ok('User'), 401: errorResponse } },
    },
    '/auth/logout': {
      post: { summary: 'Log out (client discards token)', security: [{ bearerAuth: [] }], responses: { 200: ok('Message') } },
    },
    '/auth/forgot-password': {
      post: { summary: 'Request a password reset link', responses: { 200: ok('Generic message') } },
    },
    '/auth/reset-password': {
      post: { summary: 'Reset password with the emailed token', responses: { 200: ok('Message'), 400: errorResponse } },
    },
    '/cart': {
      get: { summary: 'Your cart', security: [{ bearerAuth: [] }], responses: { 200: ok('Cart'), 401: errorResponse } },
    },
    '/cart/items': {
      post: {
        summary: 'Add an item to the cart',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['productSlug', 'size'],
                properties: {
                  productSlug: { type: 'string' },
                  size: { type: 'string' },
                  quantity: { type: 'integer', default: 1 },
                },
              },
            },
          },
        },
        responses: { 201: ok('Updated cart'), 400: errorResponse, 404: errorResponse },
      },
    },
    '/cart/items/{id}': {
      patch: { summary: 'Change quantity', security: [{ bearerAuth: [] }], responses: { 200: ok('Updated cart') } },
      delete: { summary: 'Remove item', security: [{ bearerAuth: [] }], responses: { 200: ok('Updated cart') } },
    },
    '/cart/merge': {
      post: {
        summary: 'Merge a guest cart after login (capped by stock)',
        security: [{ bearerAuth: [] }],
        responses: { 200: ok('Updated cart') },
      },
    },
    '/wishlist': {
      get: { summary: 'Your wishlist', security: [{ bearerAuth: [] }], responses: { 200: ok('Wishlist products') } },
      post: { summary: 'Add to wishlist', security: [{ bearerAuth: [] }], responses: { 201: ok('Message') } },
    },
    '/wishlist/{slug}': {
      delete: { summary: 'Remove from wishlist', security: [{ bearerAuth: [] }], responses: { 200: ok('Message') } },
    },
    '/addresses': {
      get: { summary: 'Your saved addresses', security: [{ bearerAuth: [] }], responses: { 200: ok('Addresses') } },
      post: { summary: 'Save an address', security: [{ bearerAuth: [] }], responses: { 201: ok('Address') } },
    },
    '/addresses/{id}': {
      patch: { summary: 'Edit an address', security: [{ bearerAuth: [] }], responses: { 200: ok('Address') } },
      delete: { summary: 'Delete an address', security: [{ bearerAuth: [] }], responses: { 200: ok('Message') } },
    },
    '/coupons/validate': {
      post: {
        summary: 'Preview a coupon against your cart',
        security: [{ bearerAuth: [] }],
        responses: { 200: ok('Discount preview'), 400: errorResponse },
      },
    },
    '/orders': {
      get: { summary: 'Your orders', security: [{ bearerAuth: [] }], responses: { 200: ok('Orders') } },
      post: {
        summary: 'Place an order from your cart (COD or Razorpay online; total recalculated server-side, online returns a payment session)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  addressId: { type: 'integer' },
                  address: {
                    type: 'object',
                    properties: {
                      fullName: { type: 'string' },
                      phone: { type: 'string' },
                      line1: { type: 'string' },
                      line2: { type: 'string' },
                      city: { type: 'string' },
                      state: { type: 'string' },
                      pincode: { type: 'string' },
                    },
                  },
                  couponCode: { type: 'string' },
                  paymentMethod: { type: 'string', enum: ['COD', 'UPI', 'CARD', 'NETBANKING', 'WALLET'] },
                },
              },
            },
          },
        },
        responses: { 201: ok('Placed order'), 400: errorResponse },
      },
    },
    '/orders/{id}': {
      get: { summary: 'One order (yours, or any if admin)', security: [{ bearerAuth: [] }], responses: { 200: ok('Order'), 404: errorResponse } },
    },
    '/orders/{id}/cancel': {
      post: { summary: 'Cancel your order (placed/confirmed only, restocks)', security: [{ bearerAuth: [] }], responses: { 200: ok('Cancelled order'), 400: errorResponse } },
    },
    '/makers': {
      get: { summary: 'Karigar list with dukaan stats (place filter, paginated)', responses: { 200: ok('Makers') } },
    },
    '/makers/{slug}': {
      get: { summary: 'One karigar with their products', responses: { 200: ok('Maker'), 404: errorResponse } },
    },
    '/places': {
      get: { summary: 'Places the catalogue comes from (Safar map)', responses: { 200: ok('Places') } },
    },
    '/payments/config': {
      get: { summary: 'Online payment on/off + Razorpay key id (secret kabhi nahi)', responses: { 200: ok('Payment config') } },
    },
    '/payments/verify': {
      post: {
        summary: 'Verify Razorpay signature and mark the order paid',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { type: 'object', properties: {
            razorpay_order_id: { type: 'string' },
            razorpay_payment_id: { type: 'string' },
            razorpay_signature: { type: 'string' },
          } } } },
        },
        responses: { 200: ok('Verified order'), 400: errorResponse },
      },
    },
    '/payments/orders/{id}/retry': {
      post: { summary: 'Fresh Razorpay order for an unpaid online order', security: [{ bearerAuth: [] }], responses: { 200: ok('Payment session'), 400: errorResponse, 404: errorResponse } },
    },
    '/payments/webhook': {
      post: { summary: 'Razorpay webhook (signature + idempotent event log)', responses: { 200: ok('Received'), 400: errorResponse } },
    },
    '/newsletter': { post: { summary: 'Subscribe to the newsletter', responses: { 201: ok('Message'), 200: ok('Already subscribed') } } },
    '/contact': { post: { summary: 'Send a contact message', responses: { 201: ok('Message') } } },
    '/admin/stats': {
      get: { summary: 'Dashboard numbers (admin)', security: [{ bearerAuth: [] }], responses: { 200: ok('Stats'), 403: errorResponse } },
    },
    '/admin/orders': {
      get: { summary: 'All orders (admin)', security: [{ bearerAuth: [] }], responses: { 200: ok('Orders') } },
    },
    '/admin/orders/{id}/status': {
      patch: { summary: 'Update order status (admin)', security: [{ bearerAuth: [] }], responses: { 200: ok('Order'), 400: errorResponse } },
    },
    '/admin/products': {
      post: { summary: 'Create a product (admin)', security: [{ bearerAuth: [] }], responses: { 201: ok('Product') } },
    },
    '/admin/products/{id}': {
      patch: { summary: 'Edit a product (admin)', security: [{ bearerAuth: [] }], responses: { 200: ok('Product') } },
      delete: { summary: 'Remove a product from the shop, soft delete (admin)', security: [{ bearerAuth: [] }], responses: { 200: ok('Message') } },
    },
    '/admin/products/{id}/stock': {
      patch: { summary: 'Set stock for one size (admin)', security: [{ bearerAuth: [] }], responses: { 200: ok('Variant stock') } },
    },
  },
};
