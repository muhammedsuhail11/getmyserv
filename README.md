# GetMyServ – Request a Quote

A responsive full-stack Request a Quote application built as part of a Junior Full Stack Developer assessment.

Users can create service requests, view existing requests, filter by category, submit quotes, and track the number of quotes received for each request.

## Live Demo

- **Frontend:** https://getmyserv.vercel.app/
- **Backend API:** https://getmyserv-7qr5.onrender.com/
- **GitHub:** https://github.com/muhammedsuhail11/getmyserv

## Features

- Create new service requests.
- View all service requests.
- Filter requests by category through the API.
- Display budgets in AED.
- Display the number of quotes for each request.
- Submit and retrieve quotes through REST API endpoints.
- Update request status.
- Server-side input validation with clear error messages.
- Responsive dashboard for desktop and mobile devices.

## Technology Stack

**Frontend**
- Next.js
- React
- TypeScript
- Tailwind CSS

**Backend**
- Node.js
- Express.js
- JavaScript
- Prisma ORM
- Zod validation

**Database**
- PostgreSQL

**Testing**
- Jest
- Supertest

## Project Structure

```text
getmyserv/
├── frontend/
│   └── src/
│       └── app/
│           ├── page.tsx
│           ├── layout.tsx
│           └── globals.css
├── backend/
│   ├── prisma/
│   │   └── schema.prisma
│   ├── src/
│   │   └── server.js
│   └── tests/
│       └── server.test.js
└── README.md
```

## Getting Started

### Prerequisites

- Node.js
- npm
- PostgreSQL

### 1. Clone the Repository

```bash
git clone https://github.com/muhammedsuhail11/getmyserv.git
cd getmyserv
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file inside the `backend` directory:

```env
DATABASE_URL="YOUR_POSTGRESQL_CONNECTION_URL"
PORT=5003
```

Run database migrations and generate Prisma Client:

```bash
npx prisma migrate deploy
npx prisma generate
```

Start the backend:

```bash
npm start
```

The backend runs at:

`http://localhost:5003`

### 3. Frontend Setup

Open another terminal:

```bash
cd getmyserv/frontend
npm install
```

Create a `.env.local` file inside the `frontend` directory:

```env
NEXT_PUBLIC_API_URL=http://localhost:5003
```

Start the frontend:

```bash
npm run dev
```

Open:

`http://localhost:3000`

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | API health check |
| GET | `/api/requests` | List all requests |
| GET | `/api/requests?category=Technology` | Filter requests by category |
| POST | `/api/requests` | Create a request |
| PATCH | `/api/requests/:requestId/status` | Update request status |
| GET | `/api/requests/:requestId/quotes` | Retrieve quotes |
| POST | `/api/requests/:requestId/quotes` | Submit a quote |

## Database Models

### Request

- id
- title
- description
- category
- location
- budget
- status
- createdAt
- updatedAt

### Quote

- id
- provider
- amount
- message
- requestId
- createdAt

Each request can have multiple quotes. The API returns the number of quotes associated with each request.

## Automated Tests

Run the backend tests:

```bash
cd backend
npm test
```

The automated tests cover:

1. Creating a service request successfully.
2. Rejecting invalid request data.
3. Retrieving requests with quote counts.

**Test result:** 3 tests passed.

## AI Usage Disclosure

AI tools were used as development assistance for troubleshooting, understanding implementation approaches, reviewing code, and improving the project. The implementation was tested during development, and I am prepared to explain the technical decisions and functionality.

## Developer

**Muhammed Suhail**

GitHub: https://github.com/muhammedsuhail11