'use strict';

module.exports = {
  openapi: '3.0.3',
  info: {
    title: 'PocketLedger Assessment API',
    version: '1.0.0',
    description: `
## PocketLedger — React Native Technical Assessment API

This API supports **Section 2 — State Management & API Integration** of the PocketLedger React Native assessment.

### Authentication
All endpoints except \`/auth/login\` and \`/auth/refresh\` require a valid JWT access token in the \`Authorization\` header:
\`\`\`
Authorization: Bearer <accessToken>
\`\`\`

### Test credentials
| Email | Password | Plan |
|-------|----------|------|
| alex@pocketledger.dev | Test1234! | premium |
| sam@pocketledger.dev | Test1234! | free |
| test@test.com | password123 | free |

### Network simulation
Add these query params to any request for testing error handling and retry logic:
- \`?_delay=<ms>\` — force a specific delay in ms (e.g. \`?_delay=3000\`)
- \`?_slow=true\` — force a 2 000 ms delay
- \`?_fail=true\` — force a 503 error (for testing retry logic)

### Cursor-based pagination
The \`GET /transactions\` endpoint uses cursor-based pagination. Pass the \`nextCursor\` from a response as the \`cursor\` query param in the next request.
    `,
    contact: { name: 'PocketLedger Assessment', email: 'assessment@pocketledger.dev' },
  },
  servers: [
    { url: '/api', description: 'Current server' },
    { url: 'http://localhost:3000/api', description: 'Local development' },
  ],
  tags: [
    { name: 'Auth',         description: 'Authentication and token management' },
    { name: 'Transactions', description: 'Transaction CRUD with pagination, search, and filtering' },
    { name: 'Dashboard',    description: 'Financial summary data' },
    { name: 'Profile',      description: 'User profile management' },
    { name: 'Health',       description: 'Service health check' },
  ],
  components: {
    securitySchemes: {
      BearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'JWT access token obtained from POST /auth/login',
      },
    },
    schemas: {
      UserProfile: {
        type: 'object',
        properties: {
          userId:          { type: 'string', example: 'usr_alex_001' },
          email:           { type: 'string', example: 'alex@pocketledger.dev' },
          fullName:        { type: 'string', example: 'Alex Johnson' },
          phone:           { type: 'string', nullable: true, example: '+1-555-0101' },
          avatarUrl:       { type: 'string', nullable: true, example: null },
          plan:            { type: 'string', enum: ['free', 'premium'], example: 'premium' },
          currency:        { type: 'string', example: 'USD' },
          locale:          { type: 'string', example: 'en-US' },
          theme:           { type: 'string', enum: ['system', 'light', 'dark'], example: 'system' },
          biometricEnabled:{ type: 'boolean', example: false },
        },
      },
      Transaction: {
        type: 'object',
        properties: {
          id:            { type: 'string', example: 'txn_0001_a3f8c2d1' },
          merchant:      { type: 'string', example: 'Starbucks' },
          amount:        { type: 'number', description: 'Negative = debit, positive = credit', example: -4.75 },
          currency:      { type: 'string', example: 'USD' },
          category:      { type: 'string', enum: ['Food', 'Transport', 'Housing', 'Health', 'Income', 'Other'], example: 'Food' },
          date:          { type: 'string', format: 'date-time', example: '2024-05-08T09:14:00.000Z' },
          reviewed:      { type: 'boolean', example: false },
          status:        { type: 'string', enum: ['pending', 'settled', 'failed'], example: 'settled' },
          paymentMethod: { type: 'string', example: 'Visa ••4521' },
          reference:     { type: 'string', example: 'REF7291034' },
          description:   { type: 'string', nullable: true, example: 'Morning coffee' },
          cursor:        { type: 'string', description: 'Same as id — used as pagination cursor', example: 'txn_0001_a3f8c2d1' },
          hasMore:       { type: 'boolean', description: 'Included in list response meta only' },
        },
      },
      TransactionsResponse: {
        type: 'object',
        properties: {
          data:       { type: 'array', items: { '$ref': '#/components/schemas/Transaction' } },
          nextCursor: { type: 'string', nullable: true, example: 'txn_0020_b7d1e4f2', description: 'Pass as cursor in next request. Null when hasMore is false.' },
          hasMore:    { type: 'boolean', example: true },
          meta: {
            type: 'object',
            properties: {
              total:    { type: 'integer', example: 160 },
              returned: { type: 'integer', example: 20 },
              limit:    { type: 'integer', example: 20 },
              cursor:   { type: 'string', nullable: true },
            },
          },
        },
      },
      DashboardSummary: {
        type: 'object',
        properties: {
          totalBalance:       { type: 'number', example: 12480.50 },
          monthlySpend:       { type: 'number', example: 2140.00 },
          budgetLimit:        { type: 'number', example: 4000.00 },
          budgetRemaining:    { type: 'number', example: 1860.00 },
          categoryBreakdown:  {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                category: { type: 'string', example: 'Food' },
                amount:   { type: 'number', example: 340.50 },
                color:    { type: 'string', example: '#2E86AB' },
              },
            },
          },
          recentTransactions: { type: 'array', items: { '$ref': '#/components/schemas/Transaction' } },
          currency:           { type: 'string', example: 'USD' },
          updatedAt:          { type: 'string', format: 'date-time' },
        },
      },
      Error: {
        type: 'object',
        properties: {
          error:   { type: 'string', example: 'Invalid credentials' },
          code:    { type: 'string', example: 'TokenExpiredError' },
          details: { type: 'array', items: { type: 'string' } },
        },
      },
    },
  },
  paths: {
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Authenticate a user',
        description: 'Returns an access token (15 min) and refresh token (30 days).',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email:    { type: 'string', example: 'alex@pocketledger.dev' },
                  password: { type: 'string', example: 'Test1234!' },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Login successful',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    accessToken:  { type: 'string' },
                    refreshToken: { type: 'string' },
                    user:         { '$ref': '#/components/schemas/UserProfile' },
                  },
                },
              },
            },
          },
          400: { description: 'Missing email or password', content: { 'application/json': { schema: { '$ref': '#/components/schemas/Error' } } } },
          401: { description: 'Invalid credentials',      content: { 'application/json': { schema: { '$ref': '#/components/schemas/Error' } } } },
        },
      },
    },
    '/auth/refresh': {
      post: {
        tags: ['Auth'],
        summary: 'Exchange a refresh token for a new access token',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['refreshToken'],
                properties: { refreshToken: { type: 'string' } },
              },
            },
          },
        },
        responses: {
          200: { description: 'New access token issued', content: { 'application/json': { schema: { type: 'object', properties: { accessToken: { type: 'string' } } } } } },
          401: { description: 'Invalid or expired refresh token', content: { 'application/json': { schema: { '$ref': '#/components/schemas/Error' } } } },
        },
      },
    },
    '/auth/logout': {
      post: {
        tags: ['Auth'],
        summary: 'Logout and revoke the refresh token',
        security: [{ BearerAuth: [] }],
        requestBody: {
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: { refreshToken: { type: 'string' } },
              },
            },
          },
        },
        responses: {
          204: { description: 'Logged out successfully' },
          401: { description: 'Unauthorized', content: { 'application/json': { schema: { '$ref': '#/components/schemas/Error' } } } },
        },
      },
    },
    '/transactions': {
      get: {
        tags: ['Transactions'],
        summary: 'List transactions with cursor-based pagination',
        description: `Returns a paginated list of transactions sorted newest-first.

**Pagination**: Pass \`nextCursor\` from the previous response as \`cursor\` to get the next page. When \`hasMore\` is \`false\`, you have reached the end.

**Testing retry logic**: Add \`?_fail=true\` to simulate a 503 error, or \`?_delay=3000\` to simulate a slow network.`,
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'cursor',   in: 'query', schema: { type: 'string' },  description: 'Pagination cursor (the id of the last item from the previous page)' },
          { name: 'limit',    in: 'query', schema: { type: 'integer', default: 20, minimum: 1, maximum: 50 }, description: 'Number of items per page' },
          { name: 'q',        in: 'query', schema: { type: 'string' },  description: 'Search term. Matches merchant name, reference, and description' },
          { name: 'category', in: 'query', schema: { type: 'string', enum: ['Food', 'Transport', 'Housing', 'Health', 'Income', 'Other'] }, description: 'Filter by category' },
          { name: 'status',   in: 'query', schema: { type: 'string', enum: ['pending', 'settled', 'failed'] }, description: 'Filter by transaction status' },
          { name: '_delay',   in: 'query', schema: { type: 'integer' }, description: 'Force delay in ms (testing)' },
          { name: '_slow',    in: 'query', schema: { type: 'boolean' }, description: 'Force 2000 ms delay (testing)' },
          { name: '_fail',    in: 'query', schema: { type: 'boolean' }, description: 'Force 503 failure (retry testing)' },
        ],
        responses: {
          200: { description: 'Paginated transaction list', content: { 'application/json': { schema: { '$ref': '#/components/schemas/TransactionsResponse' } } } },
          401: { description: 'Unauthorized', content: { 'application/json': { schema: { '$ref': '#/components/schemas/Error' } } } },
          503: { description: 'Simulated failure (when ?_fail=true)', content: { 'application/json': { schema: { '$ref': '#/components/schemas/Error' } } } },
        },
      },
    },
    '/transactions/{id}': {
      patch: {
        tags: ['Transactions'],
        summary: 'Update a transaction',
        description: 'Update `reviewed` status and/or `description`. Used for the optimistic update + rollback test in the assessment.',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  reviewed:    { type: 'boolean', example: true },
                  description: { type: 'string',  nullable: true, example: 'Weekly grocery run' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Updated transaction', content: { 'application/json': { schema: { '$ref': '#/components/schemas/Transaction' } } } },
          400: { description: 'Validation error',   content: { 'application/json': { schema: { '$ref': '#/components/schemas/Error' } } } },
          404: { description: 'Transaction not found', content: { 'application/json': { schema: { '$ref': '#/components/schemas/Error' } } } },
        },
      },
      delete: {
        tags: ['Transactions'],
        summary: 'Delete a transaction',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          204: { description: 'Transaction deleted' },
          404: { description: 'Transaction not found', content: { 'application/json': { schema: { '$ref': '#/components/schemas/Error' } } } },
        },
      },
    },
    '/dashboard/summary': {
      get: {
        tags: ['Dashboard'],
        summary: 'Get financial summary for the dashboard screen',
        security: [{ BearerAuth: [] }],
        responses: {
          200: { description: 'Dashboard summary', content: { 'application/json': { schema: { '$ref': '#/components/schemas/DashboardSummary' } } } },
          401: { description: 'Unauthorized', content: { 'application/json': { schema: { '$ref': '#/components/schemas/Error' } } } },
        },
      },
    },
    '/users/me': {
      get: {
        tags: ['Profile'],
        summary: 'Get the authenticated user profile',
        security: [{ BearerAuth: [] }],
        responses: {
          200: { description: 'User profile', content: { 'application/json': { schema: { '$ref': '#/components/schemas/UserProfile' } } } },
          401: { description: 'Unauthorized', content: { 'application/json': { schema: { '$ref': '#/components/schemas/Error' } } } },
        },
      },
      patch: {
        tags: ['Profile'],
        summary: 'Update user preferences',
        description: 'Update `currency`, `locale`, `theme`, `fullName`, or `biometricEnabled`.',
        security: [{ BearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  currency:         { type: 'string', enum: ['USD', 'GBP', 'EUR', 'AUD', 'CAD', 'JPY', 'CHF', 'SGD', 'INR'], example: 'GBP' },
                  locale:           { type: 'string', enum: ['en-US', 'en-GB', 'en-AU', 'fr-FR', 'de-DE', 'ja-JP', 'es-ES'], example: 'en-GB' },
                  theme:            { type: 'string', enum: ['system', 'light', 'dark'], example: 'dark' },
                  fullName:         { type: 'string', example: 'Alex Johnson' },
                  biometricEnabled: { type: 'boolean', example: true },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Updated user profile', content: { 'application/json': { schema: { '$ref': '#/components/schemas/UserProfile' } } } },
          400: { description: 'Validation error',      content: { 'application/json': { schema: { '$ref': '#/components/schemas/Error' } } } },
          401: { description: 'Unauthorized',           content: { 'application/json': { schema: { '$ref': '#/components/schemas/Error' } } } },
        },
      },
    },
  },
};
