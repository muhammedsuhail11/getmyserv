 GetMyServ – Request a Quote

A responsive Request a Quote application built as a full-stack assessment project. Users can create service requests, view existing requests, and track the number of quotes received.

 Features

- Create new service requests.
- View all service requests.
- Filter requests by category through the API.
- Display budget in AED.
- Display the number of quotes for each request.
- Submit and retrieve quotes through REST API endpoints.
- Server-side input validation with clear error messages.
- Responsive dashboard for desktop and mobile devices.

Technology Stack

Frontend
- Next.js 
- React
- TypeScript
- Tailwind CSS

Backend
- Node.js
- Express.js
- JavaScript
- Prisma ORM
- Zod validation

Database
- PostgreSQL

Testing
- Jest
- Supertest

Project Structure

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

Getting Started

Prerequisites

- Node.js
- npm
- PostgreSQL

1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd getmyserv
```

2. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file inside the backend directory:

```env
DATABASE_URL="YOUR_POSTGRESQL_CONNECTION_URL"
PORT=5003
```

Run database migrations:

```bash
npx prisma migrate deploy
npx prisma generate
```

Start the backend server:

```bash
npm run dev
```

The backend runs at `http://localhost:5003`.

3. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/requests` | List all requests |
| GET | `/api/requests?category=Technology` | Filter requests by category |
| POST | `/api/requests` | Create a request |
| GET | `/api/requests/:requestId/quotes` | Get quotes for a request |
| POST | `/api/requests/:requestId/quotes` | Submit a quote |

Database Models

Request**
- id
- title
- description
- category
- location
- budget
- status
- createdAt
- updatedAt

Quote

- id
- provider
- amount
- message
- requestId
- createdAt

Each request can have multiple quotes. The API returns the quote count for every request.

Automated Tests

Run the backend tests:

```bash
cd backend
npm test
```

The tests cover:
- Creating a request.
- Rejecting invalid request data.
- Retrieving requests with quote counts.

AI Usage Disclosure

AI tools were used as development assistance for troubleshooting, understanding implementation approaches, and improving the project. The code was reviewed and tested during development.

 Developer

Muhammed Suhail