const swaggerJsdoc = require('swagger-jsdoc');

const swaggerDefinition = {
  openapi: '3.0.0',
  info: {
    title: 'TripMate – Smart Travel Planning & Booking System API',
    version: '1.0.0',
    description: 'RESTful API for personalized travel packages, custom trip planning, AI-assisted itineraries, booking, payments, reviews, and admin console.',
  },
  servers: [
    {
      url: '/api',
      description: 'API base path',
    },
  ],
  components: {
    securitySchemes: {
      cookieAuth: {
        type: 'apiKey',
        in: 'cookie',
        name: 'token',
      },
    },
  },
  paths: {
    '/health': {
      get: {
        summary: 'Server Health Check',
        responses: { 200: { description: 'Server is running' } },
      },
    },
    '/auth/register': {
      post: {
        summary: 'Register new traveler',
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
                  password: { type: 'string', minLength: 6 },
                  phone: { type: 'string' },
                },
              },
            },
          },
        },
        responses: { 201: { description: 'User registered' }, 400: { description: 'Validation error' } },
      },
    },
    '/auth/login': {
      post: {
        summary: 'User login',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string' },
                  password: { type: 'string' },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Login successful' }, 401: { description: 'Invalid credentials' } },
      },
    },
    '/auth/me': {
      get: {
        summary: 'Get current user profile',
        security: [{ cookieAuth: [] }],
        responses: { 200: { description: 'Current user data' }, 401: { description: 'Unauthorized' } },
      },
    },
    '/destinations': {
      get: {
        summary: 'List and search destinations',
        parameters: [
          { name: 'search', in: 'query', schema: { type: 'string' } },
          { name: 'region', in: 'query', schema: { type: 'string' } },
          { name: 'maxPrice', in: 'query', schema: { type: 'number' } },
          { name: 'minRating', in: 'query', schema: { type: 'number' } },
        ],
        responses: { 200: { description: 'List of destinations' } },
      },
    },
    '/destinations/{slug}': {
      get: {
        summary: 'Get destination details by slug',
        parameters: [{ name: 'slug', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Destination details' }, 404: { description: 'Not found' } },
      },
    },
    '/packages': {
      get: {
        summary: 'List travel packages with filters and sorting',
        parameters: [
          { name: 'destinationSlug', in: 'query', schema: { type: 'string' } },
          { name: 'maxPrice', in: 'query', schema: { type: 'number' } },
          { name: 'sort', in: 'query', schema: { type: 'string' } },
        ],
        responses: { 200: { description: 'List of packages' } },
      },
    },
    '/packages/compare': {
      post: {
        summary: 'Compare up to 3 packages side by side',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  packageIds: { type: 'array', items: { type: 'integer' } },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Comparison data' } },
      },
    },
    '/itineraries/calculate-budget': {
      post: {
        summary: 'Calculate itemized travel budget & group per-person split',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['budget'],
                properties: {
                  budget: { type: 'number' },
                  travelType: { type: 'string', enum: ['SOLO', 'COUPLE', 'GROUP'] },
                  groupSize: { type: 'integer' },
                  durationDays: { type: 'integer' },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Itemized estimate and group split' } },
      },
    },
    '/itineraries/generate': {
      post: {
        summary: 'AI / Rule-based day-wise itinerary generation',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['budget'],
                properties: {
                  destinationId: { type: 'integer' },
                  budget: { type: 'number' },
                  travelType: { type: 'string' },
                  days: { type: 'integer' },
                  interests: { type: 'array', items: { type: 'string' } },
                  groupSize: { type: 'integer' },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Generated day-wise itinerary' } },
      },
    },
    '/bookings': {
      post: {
        summary: 'Create trip booking',
        security: [{ cookieAuth: [] }],
        responses: { 201: { description: 'Booking created with PENDING_PAYMENT status' } },
      },
      get: {
        summary: 'List user bookings',
        security: [{ cookieAuth: [] }],
        responses: { 200: { description: 'User bookings' } },
      },
    },
    '/payments': {
      post: {
        summary: 'Process payment with idempotency key',
        security: [{ cookieAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['bookingId', 'idempotencyKey', 'method'],
                properties: {
                  bookingId: { type: 'integer' },
                  idempotencyKey: { type: 'string' },
                  method: { type: 'string', enum: ['UPI', 'CARD', 'NET_BANKING'] },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Payment successful, booking CONFIRMED' } },
      },
    },
    '/reviews': {
      post: {
        summary: 'Submit rating and review for completed booking',
        security: [{ cookieAuth: [] }],
        responses: { 201: { description: 'Review created' } },
      },
    },
    '/admin/stats': {
      get: {
        summary: 'Get admin overview statistics',
        security: [{ cookieAuth: [] }],
        responses: { 200: { description: 'Dashboard metrics' } },
      },
    },
  },
};

const swaggerSpec = swaggerJsdoc({
  definition: swaggerDefinition,
  apis: [],
});

module.exports = swaggerSpec;
