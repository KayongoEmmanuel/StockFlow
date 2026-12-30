# StockFlow – Inventory Management Backend API

A backend application for managing inventory, products, users, and orders. Built with TypeScript, Node.js, Express.js, Prisma ORM, and PostgreSQL.

## Overview

StockFlow is a backend project designed to provide inventory management functionality through RESTful APIs.

The project focuses on building a maintainable backend architecture, implementing secure authentication, managing relational data, and providing structured API endpoints.

It also incorporates automated testing and continuous integration to support code quality and reliability.

## Tech Stack

| Technology | Purpose |
|---|---|
| TypeScript | Type-safe application development |
| Node.js | JavaScript runtime |
| Express.js | REST API framework |
| PostgreSQL | Relational database |
| Prisma ORM | Database access and schema management |
| JWT | Authentication |
| bcrypt | Password hashing |
| Jest | Automated testing |
| Supertest | HTTP endpoint testing |
| Git & GitHub | Version control |
| GitHub Actions | Continuous integration |

## Features

### Authentication and Authorization
- User registration and login.
- Password hashing using bcrypt.
- JWT-based authentication.
- Protected API routes.
- Role-based user management.

### Product Management
- Retrieve products.
- Pagination and search.
- Filter products by price and quantity.
- Database-backed product management.

### Order Management
- Order and order-item relational models.
- Associate orders with users.
- Retrieve orders through protected API routes.

### Engineering Practices
- Layered architecture separating routes, controllers, and services.
- Input validation and error handling.
- Automated testing with Jest.
- Continuous integration using GitHub Actions.
- Prisma database transactions for related database operations.

## Architecture

StockFlow follows a layered backend architecture to separate HTTP handling, business logic, and database operations.

```text
Client
  |
  v
Express Application
  |
  v
Routes
  |
  v
Authentication Middleware
  |
  v
Controllers
  |
  v
Services
  |
  v
Prisma ORM
  |
  v
PostgreSQL Database
```

### Project Structure

```text
StockFlow/
├── prisma/
│   └── schema.prisma
├── src/
│   ├── config/
│   ├── middleware/
│   ├── routes/
│   ├── controllers/
│   ├── services/
│   ├── utils/
│   ├── public/
│   ├── app.ts
│   └── server.ts
├── tests/
├── .github/
│   └── workflows/
├── package.json
├── tsconfig.json
└── prisma7.config.ts
```

*Note: This is a high-level representation of the application structure.*

## Getting Started

### Prerequisites

Make sure you have the following installed:

- Node.js 20 or later.
- npm.
- PostgreSQL.
- Git.

### 1. Clone the repository

```bash
git clone https://github.com/KayongoEmmanuel/StockFlow.git
```

### 2. Navigate into the project

```bash
cd StockFlow
```

### 3. Install dependencies

```bash
npm install
```

### 4. Configure environment variables

Create a `.env` file in the project root.

```env
PORT=8080
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/stockflow"
JWT_SECRET="your_secret_key"
```

Replace the database credentials with your local PostgreSQL configuration.

Keep your `.env` file private. Never commit credentials or secret keys to GitHub.

### 5. Generate Prisma Client

```bash
npx prisma generate
```

### 6. Run database migrations

```bash
npx prisma migrate dev
```

### 7. Start the development server

```bash
npm run dev
```

The server runs on:

```text
http://localhost:8080
```

The port can be changed using the `PORT` environment variable.

## API Endpoints

All endpoints are prefixed with the relevant resource path.

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/register` | Register a new user |
| POST | `/auth/login` | Authenticate a user |
| GET | `/products` | Retrieve products |
| GET | `/orders` | Retrieve orders |

Protected endpoints require a valid authentication token.

Include the token in the request header:

```http
Authorization: Bearer YOUR_JWT_TOKEN
```

## Testing

StockFlow uses Jest and Supertest for automated testing.

Run the test suite with:

```bash
npm test
```

Tests help verify application behaviour and API functionality.

## Continuous Integration

GitHub Actions is used to automate testing when changes are pushed or pull requests are opened against the main branch.

The workflow includes:
- Installing project dependencies.
- Generating Prisma Client.
- Running automated tests.

## Future Improvements

Planned areas for further development include:

- Expanded order lifecycle management.
- Improved API documentation.
- Additional integration tests.
- Production deployment and monitoring.
- Docker-based development and deployment.

## Author

**Kayongo Emmanuel**

Backend Developer | TypeScript | Node.js | PostgreSQL

- GitHub: https://github.com/KayongoEmmanuel
- LinkedIn: https://www.linkedin.com/in/kayongo-emmanuel-00320533b/

---

*StockFlow is a personal backend engineering project developed to demonstrate practical software development, database design, API architecture, and testing skills.*
