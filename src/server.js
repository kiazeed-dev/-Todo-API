import Fastify from "fastify";
import mongoose from "mongoose";
import todoRoutes from "./routes/todo.js";

const MONGO_URI = process.env.MONGO_URI || "mongodb://admin:password123@localhost:27017/todoapp?authSource=admin";
const PORT = process.env.PORT || 3000;

// * สร้าง Fastify instance
const fastify = Fastify({
	logger: {
		level: process.env.LOG_LEVEL || "info",
		transport:
			process.env.NODE_ENV === "development"
				? {
						target: "pino-pretty",
						options: {
							colorize: true,
							translateTime: "HH:MM:ss Z",
							ignore: "pid,hostname",
						},
				  }
				: undefined,
	},
	routerOptions: {
		maxParamLength: 500, // * จำกัด parameter length
	},
	// * เพิ่ม performance settings สำหรับ high load
	keepAliveTimeout: 72000, // * เพิ่มจาก 65000ms เพื่อให้สูงกว่า nginx
	requestTimeout: 10000, // * ลดจาก 30000ms เพื่อให้ตอบสนองเร็วขึ้น
	bodyLimit: 1048576, // * 1MB limit
	disableRequestLogging: process.env.NODE_ENV === "production", // * ปิด request logging ใน production
	trustProxy: true, // * เพื่อรองรับ nginx proxy
	// * เพิ่ม settings สำหรับ high concurrency
	connectionTimeout: 0, // * ไม่จำกัด connection timeout
	ignoreTrailingSlash: true, // * ignore trailing slash สำหรับ performance
	caseSensitive: false, // * case insensitive routing
	maxRequestsPerSocket: 0, // * ไม่จำกัด requests per socket
});

// * Database connection with retry logic
async function connectDatabase() {
	const maxRetries = 5;
	let retries = 0;

	while (retries < maxRetries) {
		try {
			await mongoose.connect(MONGO_URI, {
				maxPoolSize: 200, // * เพิ่มจาก 100 สำหรับ high concurrency
				minPoolSize: 20, // * เพิ่ม minimum pool size
				maxIdleTimeMS: 30000, // * เพิ่ม idle time
				serverSelectionTimeoutMS: 5000, // * ลดจาก 10000ms เพื่อ fail fast
				socketTimeoutMS: 45000, // * ลดจาก 60000ms
				connectTimeoutMS: 5000, // * ลดจาก 10000ms
				bufferCommands: false,
				// ! Performance optimizations
				maxConnecting: 20, // * เพิ่มจาก 10 สำหรับ concurrent connections
				heartbeatFrequencyMS: 10000, // * เพิ่ม heartbeat frequency
				// * เพิ่ม connection pooling optimizations
				waitQueueTimeoutMS: 5000, // * timeout สำหรับ waiting queue
				compressors: ["zlib"], // * เปิด compression
				zlibCompressionLevel: 6, // * compression level
			});

			fastify.log.info("Connected to MongoDB successfully");
			break;
		} catch (error) {
			retries++;
			console.error(`MongoDB connection attempt ${retries} failed:`, error.message);
			fastify.log.error(`MongoDB connection attempt ${retries} failed:`, error);

			if (retries === maxRetries) {
				fastify.log.error("Max retries reached. Exiting...");
				process.exit(1);
			}

			// Wait before retrying (exponential backoff)
			await new Promise((resolve) => setTimeout(resolve, Math.pow(2, retries) * 1000));
		}
	}
}

async function start() {
	try {
		await connectDatabase();

		// * Register routes
		await fastify.register(todoRoutes);

		fastify.listen({ port: PORT, host: "0.0.0.0" });
		fastify.log.info(`🚀 Server running on port ${PORT}`);
	} catch (err) {
		fastify.log.error(err);
		process.exit(1);
	}
}

start();
