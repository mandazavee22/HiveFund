# 🐝 HiveFund Backend API

A comprehensive NestJS backend for HiveFund - a community-powered insurance and investment platform for Zimbabwe's informal sector. This API transforms traditional community savings groups (mukando/fushai) into a digital financial ecosystem where insurance protection meets investment opportunity.

## 🎯 Features

- **Authentication & Authorization** - JWT-based auth with refresh tokens
- **Group Management** - Create and manage savings groups with member invitations
- **Pool Management** - Track group funds with transparent transactions
- **Contributions** - Monthly contribution tracking and confirmation
- **Business Marketplace** - List and verify businesses seeking investment
- **Investment Engine** - Invest pool funds and track returns with automated profit distribution
- **Claims Processing** - Submit and approve health/emergency claims
- **Withdrawals** - Request and process savings withdrawals

## 🚀 Tech Stack

- **NestJS 11.x** - Progressive Node.js framework
- **Prisma ORM 7.x** - Next-generation ORM for PostgreSQL
- **PostgreSQL** - Production database
- **JWT** - Secure authentication with access and refresh tokens
- **Swagger/OpenAPI** - Comprehensive API documentation
- **class-validator** - Robust input validation
- **bcrypt** - Secure password hashing

## 📋 Prerequisites

- Node.js 18+ and npm
- PostgreSQL 14+
- Git

## ⚙️ Installation

### 1. Clone the repository
```bash
git clone <repository-url>
cd HiveFund-Backend
```

### 2. Install dependencies
```bash
npm install
```

### 3. Setup environment variables
```bash
cp .env.example .env
```

Edit `.env` and configure:
```env
# Database
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/hivefund

# JWT Secrets
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_REFRESH_SECRET=your-super-secret-refresh-key-change-in-production
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# Application
PORT=3000
NODE_ENV=development
```

### 4. Setup PostgreSQL database
```bash
# Create database
createdb hivefund

# Or using psql
psql -U postgres -c "CREATE DATABASE hivefund;"
```

### 5. Run database migrations
```bash
npx prisma migrate dev --name init
```

### 6. Generate Prisma client
```bash
npx prisma generate
```

## 🏃 Running the Application

### Development Mode
```bash
npm run start:dev
```

### Production Mode
```bash
npm run build
npm run start:prod
```

### Debug Mode
```bash
npm run start:debug
```

## 📚 API Documentation

Once the application is running, access the interactive Swagger documentation at:

**http://localhost:3000/api/docs**

The documentation includes:
- All available endpoints
- Request/response schemas
- Authentication requirements
- Example requests
- Try-it-out functionality

## 🔐 Authentication

### Register a new user
```bash
POST /api/v1/auth/register
Content-Type: application/json

{
  "phone": "+263771234567",
  "email": "john@example.com",
  "password": "SecurePass123!",
  "firstName": "John",
  "lastName": "Doe"
}
```

### Login
```bash
POST /api/v1/auth/login
Content-Type: application/json

{
  "identifier": "+263771234567",
  "password": "SecurePass123!"
}
```

Returns:
```json
{
  "accessToken": "eyJhbGc...",
  "refreshToken": "eyJhbGc...",
  "user": { ... }
}
```

### Use the access token
```bash
GET /api/v1/groups
Authorization: Bearer <accessToken>
```

## 🗂️ Project Structure

```
src/
├── main.ts                     # Application entry point with Swagger
├── app.module.ts               # Root module
├── common/                     # Shared utilities
│   ├── decorators/            # @CurrentUser, @Public
│   ├── guards/                # JwtAuthGuard, RolesGuard
│   ├── filters/               # HttpExceptionFilter
│   ├── interceptors/          # LoggingInterceptor
│   ├── types/                 # TypeScript interfaces
│   └── prisma.service.ts      # Database service
├── config/                    # Configuration files
│   ├── jwt.config.ts
│   └── database.config.ts
└── modules/                   # Feature modules
    ├── auth/                 # Authentication & user management
    │   ├── strategies/       # JWT & refresh token strategies
    │   ├── dto/             # DTOs for auth operations
    │   ├── auth.service.ts
    │   └── auth.controller.ts
    ├── groups/               # Groups, pools, and members
    │   ├── groups.service.ts
    │   ├── pools.service.ts
    │   ├── members.service.ts
    │   └── groups.controller.ts
    ├── contributions/        # Monthly contributions
    ├── businesses/           # Business listings
    ├── investments/          # Investment management
    ├── claims/               # Health claims
    └── withdrawals/          # Withdrawal requests
```

## 📡 Key API Endpoints

### Authentication
- `POST /api/v1/auth/register` - Register new user
- `POST /api/v1/auth/login` - Login
- `POST /api/v1/auth/refresh` - Refresh access token
- `POST /api/v1/auth/logout` - Logout
- `GET /api/v1/auth/me` - Get current user
- `PUT /api/v1/auth/profile` - Update profile
- `PUT /api/v1/auth/password` - Change password

### Groups
- `POST /api/v1/groups` - Create group
- `GET /api/v1/groups` - List user's groups
- `GET /api/v1/groups/:id` - Get group details
- `PUT /api/v1/groups/:id` - Update group (Admin)
- `POST /api/v1/groups/:id/members` - Invite member (Admin)
- `PUT /api/v1/groups/:id/members/:memberId/accept` - Accept invitation
- `DELETE /api/v1/groups/:id/members/:memberId` - Remove member (Admin)
- `GET /api/v1/groups/:id/pool` - Get pool balance
- `GET /api/v1/groups/:id/pool/transactions` - Pool transaction history

### Contributions
- `POST /api/v1/contributions` - Create contribution
- `GET /api/v1/contributions/group/:groupId` - Group contributions
- `GET /api/v1/contributions/user/:userId` - User contribution history
- `GET /api/v1/contributions/summary` - Contribution summary
- `PUT /api/v1/contributions/:id/confirm` - Confirm payment (Admin)

### Businesses
- `POST /api/v1/businesses` - Register business
- `GET /api/v1/businesses` - List businesses (with filters)
- `GET /api/v1/businesses/available` - Verified businesses
- `GET /api/v1/businesses/:id` - Business details
- `PUT /api/v1/businesses/:id` - Update business
- `PUT /api/v1/businesses/:id/verify` - Verify business (Platform Admin)

### Investments
- `POST /api/v1/investments` - Create investment (Admin)
- `GET /api/v1/investments` - List investments
- `GET /api/v1/investments/:id` - Investment details
- `PUT /api/v1/investments/:id/return` - Record return (Admin)
- `POST /api/v1/investments/:id/distribute-profit` - Distribute profits (Admin)

### Claims
- `POST /api/v1/claims` - Submit claim
- `GET /api/v1/claims` - List claims
- `GET /api/v1/claims/:id` - Claim details
- `PUT /api/v1/claims/:id/review` - Approve/reject claim (Admin)

### Withdrawals
- `POST /api/v1/withdrawals` - Request withdrawal
- `GET /api/v1/withdrawals` - List withdrawals
- `GET /api/v1/withdrawals/:id` - Withdrawal details
- `PUT /api/v1/withdrawals/:id/review` - Approve/reject withdrawal (Admin)

## 🧪 Testing

```bash
# Unit tests
npm run test

# E2E tests
npm run test:e2e

# Test coverage
npm run test:cov
```

## 🗄️ Database Management

### View database in Prisma Studio
```bash
npx prisma studio
```

### Create a new migration
```bash
npx prisma migrate dev --name your_migration_name
```

### Reset database (WARNING: Deletes all data)
```bash
npx prisma migrate reset
```

## 🔒 Security Features

- **Password hashing** - bcrypt with 10 rounds
- **JWT tokens** - Access tokens (15min) and refresh tokens (7 days)
- **Refresh token storage** - Database-backed for revocation
- **Role-based access** - MEMBER, GROUP_ADMIN, PLATFORM_ADMIN
- **Request validation** - class-validator on all inputs
- **CORS enabled** - Configurable origins
- **Global guards** - JwtAuthGuard applied globally
- **Exception filters** - Consistent error responses

## 📊 Database Transactions

The API uses Prisma transactions to ensure data consistency for critical operations:

- **Contribution confirmation** - Updates contribution + pool + creates transaction atomically
- **Investment creation** - Decreases pool balance + creates investment + logs transaction
- **Investment returns** - Updates pool + records return + distributes profit if complete
- **Claims approval** - Updates claim + decreases pool + creates transaction
- **Withdrawals** - Validates + decreases pool + updates status atomically

## 🚦 Error Handling

All endpoints return consistent error responses:

```json
{
  "statusCode": 400,
  "message": "Descriptive error message",
  "error": "Bad Request",
  "timestamp": "2025-11-30T10:00:00Z",
  "path": "/api/v1/groups"
}
```

## 📝 Logging

The API includes comprehensive logging:
- HTTP request/response logging
- Error tracking with stack traces
- Database transaction logging
- User action auditing

## 🔄 API Versioning

All endpoints are versioned under `/api/v1/`. Future versions can be added without breaking existing clients.

## 🌍 Environment Variables Reference

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `DATABASE_URL` | PostgreSQL connection string | - | Yes |
| `JWT_SECRET` | Secret for access tokens | - | Yes |
| `JWT_REFRESH_SECRET` | Secret for refresh tokens | - | Yes |
| `JWT_EXPIRES_IN` | Access token expiry | 15m | No |
| `JWT_REFRESH_EXPIRES_IN` | Refresh token expiry | 7d | No |
| `PORT` | Server port | 3000 | No |
| `NODE_ENV` | Environment | development | No |

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Commit Convention
```
feat: add user authentication
fix: resolve database connection issue
docs: update installation guide
style: format code
refactor: simplify user service
test: add user service tests
chore: update dependencies
```

## 🔧 Troubleshooting

### Database Connection Issues
```bash
# Check PostgreSQL is running
pg_isready -h localhost -p 5432

# Verify DATABASE_URL format
postgresql://username:password@localhost:5432/database_name
```

### Prisma Issues
```bash
# Regenerate Prisma Client
npx prisma generate

# Check migration status
npx prisma migrate status

# View database schema
npx prisma studio
```

### Build Errors
```bash
# Clean build
rm -rf dist node_modules
npm install
npm run build
```

## 📄 License

This project is UNLICENSED.

## 🆘 Support

For issues and questions:
- Create an issue on GitHub
- Check the [Swagger documentation](http://localhost:3000/api/docs)
- Review [NestJS docs](https://docs.nestjs.com)
- Review [Prisma docs](https://www.prisma.io/docs)

## 🎉 Acknowledgments

Built with ❤️ for Zimbabwe's informal sector communities, transforming traditional mukando/fushai groups into digital financial powerhouses.

---

**HiveFund** - Empowering communities through collective finance 🐝
