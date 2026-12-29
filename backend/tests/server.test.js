
const request = require("supertest");
const { app, prisma } = require("../src/server");

describe("GetMyServ API Tests", () => {
  let createdRequestId;

  afterAll(async () => {
    if (createdRequestId) {
      await prisma.request.delete({
        where: { id: createdRequestId },
      });
    }

    await prisma.$disconnect();
  });

  // Test 1: Create a valid request
  test("POST /api/requests - should create a request", async () => {
    const response = await request(app)
      .post("/api/requests")
      .send({
        title: "Automated Test Request",
        description: "This is a test service request",
        category: "Technology",
        location: "Dubai",
        budget: 1500,
      });

    expect(response.statusCode).toBe(201);
    expect(response.body.message).toBe("Request created successfully");
    expect(response.body.request).toHaveProperty("id");

    createdRequestId = response.body.request.id;
  });

  // Test 2: Reject invalid request data
  test("POST /api/requests - should reject invalid data", async () => {
    const response = await request(app)
      .post("/api/requests")
      .send({});

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe("Validation failed");
    expect(response.body.errors.length).toBeGreaterThan(0);
  });

  // Test 3: Fetch all requests
  test("GET /api/requests - should return all requests", async () => {
    const response = await request(app)
      .get("/api/requests");

    expect(response.statusCode).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);

    if (response.body.length > 0) {
      expect(response.body[0]).toHaveProperty("_count");
      expect(response.body[0]._count).toHaveProperty("quotes");
    }
  });
});
