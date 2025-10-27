import http from "k6/http";
import { check, sleep } from "k6";
import { Rate, Trend, Counter } from "k6/metrics";

// Custom metrics
const errorRate = new Rate("errors");
const responseTime = new Trend("response_time");
const requestCount = new Counter("requests");
const createTodoSuccess = new Rate("create_todo_success");

// Test configuration for Create Todo only - 1000 RPS for 5 seconds
export const options = {
	// High RPS configuration
	scenarios: {
		create_todo_only: {
			executor: "constant-arrival-rate",
			rate: 1100, // 1000 requests per second
			timeUnit: "1s",
			duration: "5s", // Run for 5 seconds
			preAllocatedVUs: 50, // Pre-allocate VUs
			maxVUs: 200, // Maximum VUs if needed
		},
	},

	// Performance thresholds for create todo
	thresholds: {
		http_req_duration: ["p(95)<1000", "p(99)<2000"], // 95% under 1s, 99% under 2s
		http_req_failed: ["rate<0.05"], // Error rate < 5%
		errors: ["rate<0.05"],
		response_time: ["p(90)<500", "p(95)<1000"],
		create_todo_success: ["rate>0.95"], // 95% success rate
		checks: ["rate>0.9"], // 90% of checks should pass
	},

	// No ramp-up/down for pure RPS test
	noConnectionReuse: false,
	userAgent: "k6-create-todo-test/1.0",
};

const BASE_URL = __ENV.BASE_URL || "http://localhost:8080";

// Test data for creating todos
const testTodos = [
	{ title: "Complete project documentation" },
	{ title: "Review code changes" },
	{ title: "Update API endpoints" },
	{ title: "Fix database connection issues" },
	{ title: "Implement user authentication" },
	{ title: "Optimize database queries" },
	{ title: "Write unit tests" },
	{ title: "Deploy to staging environment" },
	{ title: "Update README file" },
	{ title: "Refactor legacy code" },
	{ title: "Setup monitoring alerts" },
	{ title: "Configure load balancer" },
	{ title: "Backup database" },
	{ title: "Update dependencies" },
	{ title: "Security audit" },
];

export function setup() {
	console.log("🚀 Starting Create Todo Only Test: 1000 RPS for 5 seconds");
	console.log(`📍 Target URL: ${BASE_URL}/todo`);
	console.log("⚡ Expected total requests: ~5000 (all create todo)");

	// Health check before starting
	const healthCheck = http.get(`${BASE_URL}/health`);
	if (healthCheck.status !== 200) {
		throw new Error(`API not ready. Health check failed with status: ${healthCheck.status}`);
	}

	console.log("✅ API is ready for create todo testing");
	return {
		startTime: new Date().toISOString(),
		testType: "create-todo-only",
	};
}

export default function () {
	// Only test create todo
	testCreateTodo();
}

function testCreateTodo() {
	const todo = testTodos[Math.floor(Math.random() * testTodos.length)];

	// Add timestamp and random number for uniqueness
	const payload = {
		title: `${todo.title} - ${Date.now()}-${Math.floor(Math.random() * 1000)}`,
	};

	const params = {
		headers: {
			"Content-Type": "application/json",
		},
	};

	const response = http.post(`${BASE_URL}/todo`, JSON.stringify(payload), params);

	const success = check(response, {
		"Create todo status is 201": (r) => r.status === 201,
		"Create todo has success field": (r) => {
			try {
				const body = JSON.parse(r.body);
				return body.success === true;
			} catch (e) {
				return false;
			}
		},
		"Create todo has id field": (r) => {
			try {
				const body = JSON.parse(r.body);
				return body.id !== undefined && body.id !== null;
			} catch (e) {
				return false;
			}
		},
		"Create todo response time < 500ms": (r) => r.timings.duration < 500,
		"Create todo response time < 1000ms": (r) => r.timings.duration < 1000,
	});

	// Track metrics
	errorRate.add(!success);
	responseTime.add(response.timings.duration);
	requestCount.add(1);
	createTodoSuccess.add(response.status === 201);

	// Log errors for debugging
	if (response.status !== 201) {
		console.log(`❌ Create todo failed: ${response.status} - ${response.body}`);
	}
}

export function teardown(data) {
	console.log("\n📊 Create Todo Only Test Summary:");
	console.log(`⏰ Test started: ${data.startTime}`);
	console.log(`⏰ Test ended: ${new Date().toISOString()}`);
	console.log("🎯 Target: 1000 RPS for 5 seconds (Create Todo Only)");
	console.log("📈 Expected: ~5000 total create todo requests");

	// Final health check
	const healthCheck = http.get(`${BASE_URL}/health`);
	if (healthCheck.status === 200) {
		console.log("✅ API is still healthy after create todo test");
	} else {
		console.log("⚠️  API health check failed after test");
	}

	// Get final stats
	const statsResponse = http.get(`${BASE_URL}/stats`);
	if (statsResponse.status === 200) {
		try {
			const stats = JSON.parse(statsResponse.body);
			console.log(`📊 Total todos in database: ${stats.totalTodos}`);
		} catch (e) {
			console.log("⚠️  Could not parse stats response");
		}
	}

	console.log("\n💡 Check the detailed metrics above for:");
	console.log("   - Create todo success rate");
	console.log("   - Response times (p95, p99)");
	console.log("   - Error rates and types");
	console.log("   - Database write performance");
	console.log("   - System stability under write load");
}
