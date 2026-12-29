javascript
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const { PrismaClient } = require("@prisma/client");
const { z } = require("zod");

const app = express();
const prisma = new PrismaClient();

const PORT = process.env.PORT || 5003;

app.use(cors());
app.use(express.json());

// ================================
// VALIDATION SCHEMAS
// ================================

const requestSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters"),
  description: z.string().trim().min(10, "Description must be at least 10 characters"),
  category: z.string().trim().min(1, "Category is required"),
  location: z.string().trim().min(2, "Location must be at least 2 characters"),
  budget: z.number().positive("Budget must be greater than zero"),
});

const quoteSchema = z.object({
  provider: z.string().trim().min(2, "Provider name is required"),
  amount: z.number().positive("Quote amount must be greater than zero"),
  message: z.string().trim().optional(),
});

const statusSchema = z.object({
  status: z.enum(["OPEN", "PENDING", "CLOSED"]),
});

// ================================
// HEALTH CHECK
// ================================

app.get("/", (req, res) => {
  res.json({
    message: "GetMyServ API is running",
    status: "success",
  });
});

// ================================
// GET ALL REQUESTS
// ================================

app.get("/api/requests", async (req, res) => {
  try {
    const { category, status } = req.query;

    const requests = await prisma.request.findMany({
      where: {
        ...(category && {
          category: {
            equals: String(category),
            mode: "insensitive",
          },
        }),
        ...(status && {
          status: String(status).toUpperCase(),
        }),
      },
      include: {
        _count: {
          select: { quotes: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    res.json(requests);
  } catch (error) {
    console.error("Fetch requests error:", error);
    res.status(500).json({
      message: "Failed to fetch requests",
    });
  }
});

// ================================
// CREATE A REQUEST
// ================================

app.post("/api/requests", async (req, res) => {
  try {
    const result = requestSchema.safeParse(req.body);

    if (!result.success) {
      return res.status(400).json({
        message: "Validation failed",
        errors: result.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    const request = await prisma.request.create({
      data: result.data,
    });

    res.status(201).json({
      message: "Request created successfully",
      request,
    });
  } catch (error) {
    console.error("Create request error:", error);
    res.status(500).json({
      message: "Failed to create request",
    });
  }
});

// ================================
// UPDATE REQUEST STATUS
// ================================

app.patch("/api/requests/:requestId/status", async (req, res) => {
  try {
    const requestId = Number(req.params.requestId);

    if (!Number.isInteger(requestId) || requestId <= 0) {
      return res.status(400).json({
        message: "Invalid request ID",
      });
    }

    const result = statusSchema.safeParse(req.body);

    if (!result.success) {
      return res.status(400).json({
        message: "Invalid status",
        errors: result.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    const existingRequest = await prisma.request.findUnique({
      where: { id: requestId },
    });

    if (!existingRequest) {
      return res.status(404).json({
        message: "Request not found",
      });
    }

    const updatedRequest = await prisma.request.update({
      where: { id: requestId },
      data: { status: result.data.status },
    });

    res.json({
      message: "Request status updated successfully",
      request: updatedRequest,
    });
  } catch (error) {
    console.error("Update status error:", error);
    res.status(500).json({
      message: "Failed to update request status",
    });
  }
});

// ================================
// DELETE A REQUEST (PROTECTED)
// ================================

app.delete("/api/requests/:requestId", async (req, res) => {
  try {
    const secret = process.env.DELETE_REQUESTS_SECRET;

    if (!secret || req.headers["x-delete-secret"] !== secret) {
      return res.status(401).json({
        message: "Unauthorized",
      });
    }

    const requestId = Number(req.params.requestId);

    if (!Number.isInteger(requestId) || requestId <= 0) {
      return res.status(400).json({
        message: "Invalid request ID",
      });
    }

    const existingRequest = await prisma.request.findUnique({
      where: { id: requestId },
    });

    if (!existingRequest) {
      return res.status(404).json({
        message: "Request not found",
      });
    }

    await prisma.request.delete({
      where: { id: requestId },
    });

    res.json({
      message: "Request deleted successfully",
      id: requestId,
    });
  } catch (error) {
    console.error("Delete request error:", error);
    res.status(500).json({
      message: "Failed to delete request",
    });
  }
});

// ================================
// SUBMIT A QUOTE
// ================================

app.post("/api/requests/:requestId/quotes", async (req, res) => {
  try {
    const requestId = Number(req.params.requestId);

    if (!Number.isInteger(requestId) || requestId <= 0) {
      return res.status(400).json({
        message: "Invalid request ID",
      });
    }

    const result = quoteSchema.safeParse(req.body);

    if (!result.success) {
      return res.status(400).json({
        message: "Validation failed",
        errors: result.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    const existingRequest = await prisma.request.findUnique({
      where: { id: requestId },
    });

    if (!existingRequest) {
      return res.status(404).json({
        message: "Request not found",
      });
    }

    const quote = await prisma.quote.create({
      data: {
        ...result.data,
        requestId,
      },
    });

    res.status(201).json({
      message: "Quote submitted successfully",
      quote,
    });
  } catch (error) {
    console.error("Create quote error:", error);
    res.status(500).json({
      message: "Failed to submit quote",
    });
  }
});

// ================================
// GET QUOTES FOR A REQUEST
// ================================

app.get("/api/requests/:requestId/quotes", async (req, res) => {
  try {
    const requestId = Number(req.params.requestId);

    if (!Number.isInteger(requestId) || requestId <= 0) {
      return res.status(400).json({
        message: "Invalid request ID",
      });
    }

    const existingRequest = await prisma.request.findUnique({
      where: { id: requestId },
    });

    if (!existingRequest) {
      return res.status(404).json({
        message: "Request not found",
      });
    }

    const quotes = await prisma.quote.findMany({
      where: { requestId },
      orderBy: { createdAt: "desc" },
    });

    res.json(quotes);
  } catch (error) {
    console.error("Fetch quotes error:", error);
    res.status(500).json({
      message: "Failed to fetch quotes",
    });
  }
});

// ================================
// 404 HANDLER
// ================================

app.use((req, res) => {
  res.status(404).json({
    message: "Route not found",
  });
});

// ================================
// GLOBAL ERROR HANDLER
// ================================

app.use((err, req, res, next) => {
  console.error("Server error:", err);

  res.status(500).json({
    message: "Internal server error",
  });
});

// ================================
// START SERVER
// ================================

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`GetMyServ API running on http://localhost:${PORT}`);
  });
}

module.exports = { app, prisma };
```javascript
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const { PrismaClient } = require("@prisma/client");
const { z } = require("zod");

const app = express();
const prisma = new PrismaClient();

const PORT = process.env.PORT || 5003;

app.use(cors());
app.use(express.json());

// ================================
// VALIDATION SCHEMAS
// ================================

const requestSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters"),
  description: z.string().trim().min(10, "Description must be at least 10 characters"),
  category: z.string().trim().min(1, "Category is required"),
  location: z.string().trim().min(2, "Location must be at least 2 characters"),
  budget: z.number().positive("Budget must be greater than zero"),
});

const quoteSchema = z.object({
  provider: z.string().trim().min(2, "Provider name is required"),
  amount: z.number().positive("Quote amount must be greater than zero"),
  message: z.string().trim().optional(),
});

const statusSchema = z.object({
  status: z.enum(["OPEN", "PENDING", "CLOSED"]),
});

// ================================
// HEALTH CHECK
// ================================

app.get("/", (req, res) => {
  res.json({
    message: "GetMyServ API is running",
    status: "success",
  });
});

// ================================
// GET ALL REQUESTS
// ================================

app.get("/api/requests", async (req, res) => {
  try {
    const { category, status } = req.query;

    const requests = await prisma.request.findMany({
      where: {
        ...(category && {
          category: {
            equals: String(category),
            mode: "insensitive",
          },
        }),
        ...(status && {
          status: String(status).toUpperCase(),
        }),
      },
      include: {
        _count: {
          select: { quotes: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    res.json(requests);
  } catch (error) {
    console.error("Fetch requests error:", error);
    res.status(500).json({
      message: "Failed to fetch requests",
    });
  }
});

// ================================
// CREATE A REQUEST
// ================================

app.post("/api/requests", async (req, res) => {
  try {
    const result = requestSchema.safeParse(req.body);

    if (!result.success) {
      return res.status(400).json({
        message: "Validation failed",
        errors: result.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    const request = await prisma.request.create({
      data: result.data,
    });

    res.status(201).json({
      message: "Request created successfully",
      request,
    });
  } catch (error) {
    console.error("Create request error:", error);
    res.status(500).json({
      message: "Failed to create request",
    });
  }
});

// ================================
// UPDATE REQUEST STATUS
// ================================

app.patch("/api/requests/:requestId/status", async (req, res) => {
  try {
    const requestId = Number(req.params.requestId);

    if (!Number.isInteger(requestId) || requestId <= 0) {
      return res.status(400).json({
        message: "Invalid request ID",
      });
    }

    const result = statusSchema.safeParse(req.body);

    if (!result.success) {
      return res.status(400).json({
        message: "Invalid status",
        errors: result.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    const existingRequest = await prisma.request.findUnique({
      where: { id: requestId },
    });

    if (!existingRequest) {
      return res.status(404).json({
        message: "Request not found",
      });
    }

    const updatedRequest = await prisma.request.update({
      where: { id: requestId },
      data: { status: result.data.status },
    });

    res.json({
      message: "Request status updated successfully",
      request: updatedRequest,
    });
  } catch (error) {
    console.error("Update status error:", error);
    res.status(500).json({
      message: "Failed to update request status",
    });
  }
});

// ================================
// DELETE A REQUEST (PROTECTED)
// ================================

app.delete("/api/requests/:requestId", async (req, res) => {
  try {
    const secret = process.env.DELETE_REQUESTS_SECRET;

    if (!secret || req.headers["x-delete-secret"] !== secret) {
      return res.status(401).json({
        message: "Unauthorized",
      });
    }

    const requestId = Number(req.params.requestId);

    if (!Number.isInteger(requestId) || requestId <= 0) {
      return res.status(400).json({
        message: "Invalid request ID",
      });
    }

    const existingRequest = await prisma.request.findUnique({
      where: { id: requestId },
    });

    if (!existingRequest) {
      return res.status(404).json({
        message: "Request not found",
      });
    }

    await prisma.request.delete({
      where: { id: requestId },
    });

    res.json({
      message: "Request deleted successfully",
      id: requestId,
    });
  } catch (error) {
    console.error("Delete request error:", error);
    res.status(500).json({
      message: "Failed to delete request",
    });
  }
});

// ================================
// SUBMIT A QUOTE
// ================================

app.post("/api/requests/:requestId/quotes", async (req, res) => {
  try {
    const requestId = Number(req.params.requestId);

    if (!Number.isInteger(requestId) || requestId <= 0) {
      return res.status(400).json({
        message: "Invalid request ID",
      });
    }

    const result = quoteSchema.safeParse(req.body);

    if (!result.success) {
      return res.status(400).json({
        message: "Validation failed",
        errors: result.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    const existingRequest = await prisma.request.findUnique({
      where: { id: requestId },
    });

    if (!existingRequest) {
      return res.status(404).json({
        message: "Request not found",
      });
    }

    const quote = await prisma.quote.create({
      data: {
        ...result.data,
        requestId,
      },
    });

    res.status(201).json({
      message: "Quote submitted successfully",
      quote,
    });
  } catch (error) {
    console.error("Create quote error:", error);
    res.status(500).json({
      message: "Failed to submit quote",
    });
  }
});

// ================================
// GET QUOTES FOR A REQUEST
// ================================

app.get("/api/requests/:requestId/quotes", async (req, res) => {
  try {
    const requestId = Number(req.params.requestId);

    if (!Number.isInteger(requestId) || requestId <= 0) {
      return res.status(400).json({
        message: "Invalid request ID",
      });
    }

    const existingRequest = await prisma.request.findUnique({
      where: { id: requestId },
    });

    if (!existingRequest) {
      return res.status(404).json({
        message: "Request not found",
      });
    }

    const quotes = await prisma.quote.findMany({
      where: { requestId },
      orderBy: { createdAt: "desc" },
    });

    res.json(quotes);
  } catch (error) {
    console.error("Fetch quotes error:", error);
    res.status(500).json({
      message: "Failed to fetch quotes",
    });
  }
});

// ================================
// 404 HANDLER
// ================================

app.use((req, res) => {
  res.status(404).json({
    message: "Route not found",
  });
});

// ================================
// GLOBAL ERROR HANDLER
// ================================

app.use((err, req, res, next) => {
  console.error("Server error:", err);

  res.status(500).json({
    message: "Internal server error",
  });
});

// ================================
// START SERVER
// ================================

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`GetMyServ API running on http://localhost:${PORT}`);
  });
}

module.exports = { app, prisma };
