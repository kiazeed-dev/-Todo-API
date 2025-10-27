import { Todo } from "../models/todo.js";

export default async function todoRoutes(fastify) {
	// * Health check endpoint
	fastify.get("/health", async (req, reply) => {
		try {
			// * ตรวจสอบการเชื่อมต่อ database
			await Todo.findOne().limit(1);
			reply.send({
				status: "healthy",
				timestamp: new Date().toISOString(),
				uptime: process.uptime(),
				memory: process.memoryUsage(),
			});
		} catch (error) {
			fastify.log.error("Health check failed:", error);
			reply.code(503).send({
				status: "unhealthy",
				error: "Database connection failed",
				timestamp: new Date().toISOString(),
			});
		}
	});

	fastify.post("/todo", async (req, reply) => {
		try {
			const { title } = req.body;
			const todo = await Todo.insertOne({ title });
			reply.code(201).send({ httpCode: 201, success: true, id: todo.id });
		} catch (error) {
			fastify.log.error("Insert error:", error);
			reply.code(500).send({ httpCode: 500, success: false, error: "Internal server error" });
		}
	});

	fastify.get("/stats", async (req, reply) => {
		const count = await Todo.countDocuments();
		reply.send({ httpCode: 200, totalTodos: count });
	});
}
