import http from "http";
import { performance } from "perf_hooks";

class TodoEndpointTester {
	constructor(options = {}) {
		this.host = options.host || "localhost";
		this.port = options.port || 8080;
		this.targetRPS = options.rps || 1000;
		this.duration = options.duration || 5000; // 5 seconds
		this.results = {
			total: 0,
			success: 0,
			failed: 0,
			errors: {},
			responseTimes: [],
			statusCodes: {},
			startTime: 0,
			endTime: 0,
		};
	}

	generateTodoData() {
		const priorities = ["low", "medium", "high"];
		const titles = [
			"Complete project documentation",
			"Review code changes",
			"Update database schema",
			"Fix bug in authentication",
			"Implement new feature",
			"Write unit tests",
			"Deploy to production",
			"Update dependencies",
			"Optimize performance",
			"Refactor legacy code",
		];

		const tags = ["work", "urgent", "bug", "feature", "documentation", "testing"];

		return {
			title: `${titles[Math.floor(Math.random() * titles.length)]} - ${Date.now()}-${Math.random()
				.toString(36)
				.substring(2, 7)}`,
			priority: priorities[Math.floor(Math.random() * priorities.length)],
			tags: [tags[Math.floor(Math.random() * tags.length)], tags[Math.floor(Math.random() * tags.length)]],
			dueDate: new Date(Date.now() + Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString(), // Random date within 7 days
		};
	}

	async makeRequest() {
		return new Promise((resolve) => {
			const startTime = performance.now();
			const todoData = this.generateTodoData();
			const postData = JSON.stringify(todoData);

			const options = {
				hostname: this.host,
				port: this.port,
				path: "/todo",
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					"Content-Length": Buffer.byteLength(postData),
					"User-Agent": "TodoTester/1.0",
				},
				timeout: 10000,
			};

			const req = http.request(options, (res) => {
				let responseData = "";

				res.on("data", (chunk) => {
					responseData += chunk;
				});

				res.on("end", () => {
					const endTime = performance.now();
					const responseTime = endTime - startTime;

					this.results.total++;
					this.results.responseTimes.push(responseTime);

					// Track status codes
					this.results.statusCodes[res.statusCode] = (this.results.statusCodes[res.statusCode] || 0) + 1;

					if (res.statusCode >= 200 && res.statusCode < 300) {
						this.results.success++;
					} else {
						this.results.failed++;
						const errorKey = `HTTP_${res.statusCode}`;
						this.results.errors[errorKey] = (this.results.errors[errorKey] || 0) + 1;
					}

					resolve({
						statusCode: res.statusCode,
						responseTime: responseTime,
						data: responseData,
					});
				});
			});

			req.on("error", (error) => {
				const endTime = performance.now();
				const responseTime = endTime - startTime;

				this.results.total++;
				this.results.failed++;
				this.results.responseTimes.push(responseTime);

				const errorKey = error.code || "UNKNOWN_ERROR";
				this.results.errors[errorKey] = (this.results.errors[errorKey] || 0) + 1;

				resolve({
					statusCode: 0,
					responseTime: responseTime,
					error: error.message,
				});
			});

			req.on("timeout", () => {
				req.destroy();
				const endTime = performance.now();
				const responseTime = endTime - startTime;

				this.results.total++;
				this.results.failed++;
				this.results.responseTimes.push(responseTime);
				this.results.errors["TIMEOUT"] = (this.results.errors["TIMEOUT"] || 0) + 1;

				resolve({
					statusCode: 0,
					responseTime: responseTime,
					error: "Request timeout",
				});
			});

			req.write(postData);
			req.end();
		});
	}

	async runTest() {
		console.log("🚀 Starting TODO endpoint load test...");
		console.log(`Target: http://${this.host}:${this.port}/api/todo`);
		console.log(`Target RPS: ${this.targetRPS}`);
		console.log(`Duration: ${this.duration / 1000}s`);
		console.log(`Expected total requests: ${Math.floor(this.targetRPS * (this.duration / 1000))}`);
		console.log("─".repeat(60));

		this.results.startTime = performance.now();
		const endTime = this.results.startTime + this.duration;

		// Calculate interval between requests to achieve target RPS
		const intervalMs = 1000 / this.targetRPS;

		const promises = [];
		let requestCount = 0;

		const sendRequest = async () => {
			if (performance.now() < endTime) {
				requestCount++;
				const promise = this.makeRequest();
				promises.push(promise);

				// Schedule next request
				setTimeout(sendRequest, intervalMs);

				// Show progress every 100 requests
				if (requestCount % 100 === 0) {
					const elapsed = (performance.now() - this.results.startTime) / 1000;
					const currentRPS = requestCount / elapsed;
					process.stdout.write(`\r📊 Sent: ${requestCount} requests, Current RPS: ${currentRPS.toFixed(1)}`);
				}
			}
		};

		// Start sending requests
		sendRequest();

		// Wait for test duration
		await new Promise((resolve) => setTimeout(resolve, this.duration));

		// Wait for all pending requests to complete (with timeout)
		console.log("\n⏳ Waiting for pending requests to complete...");
		await Promise.allSettled(promises);

		this.results.endTime = performance.now();
		this.printResults();
	}

	printResults() {
		const duration = (this.results.endTime - this.results.startTime) / 1000;
		const actualRPS = this.results.total / duration;
		const successRate = (this.results.success / this.results.total) * 100;

		// Calculate response time statistics
		this.results.responseTimes.sort((a, b) => a - b);
		const count = this.results.responseTimes.length;
		const min = this.results.responseTimes[0] || 0;
		const max = this.results.responseTimes[count - 1] || 0;
		const avg = this.results.responseTimes.reduce((a, b) => a + b, 0) / count || 0;
		const p50 = this.results.responseTimes[Math.floor(count * 0.5)] || 0;
		const p95 = this.results.responseTimes[Math.floor(count * 0.95)] || 0;
		const p99 = this.results.responseTimes[Math.floor(count * 0.99)] || 0;

		console.log("\n📊 TODO Endpoint Test Results");
		console.log("═".repeat(60));
		console.log(`Test Duration: ${duration.toFixed(2)}s`);
		console.log(`Target RPS: ${this.targetRPS}`);
		console.log(`Actual RPS: ${actualRPS.toFixed(2)} (${((actualRPS / this.targetRPS) * 100).toFixed(1)}% of target)`);
		console.log(`Total Requests: ${this.results.total}`);
		console.log(`Successful: ${this.results.success} (${successRate.toFixed(2)}%)`);
		console.log(`Failed: ${this.results.failed}`);
		console.log("");

		console.log("Response Times (ms):");
		console.log(`  Min: ${min.toFixed(2)}`);
		console.log(`  Max: ${max.toFixed(2)}`);
		console.log(`  Avg: ${avg.toFixed(2)}`);
		console.log(`  P50: ${p50.toFixed(2)}`);
		console.log(`  P95: ${p95.toFixed(2)}`);
		console.log(`  P99: ${p99.toFixed(2)}`);

		console.log("\nStatus Code Distribution:");
		for (const [code, count] of Object.entries(this.results.statusCodes)) {
			const percentage = ((count / this.results.total) * 100).toFixed(1);
			console.log(`  ${code}: ${count} (${percentage}%)`);
		}

		if (Object.keys(this.results.errors).length > 0) {
			console.log("\nErrors:");
			for (const [error, count] of Object.entries(this.results.errors)) {
				const percentage = ((count / this.results.total) * 100).toFixed(1);
				console.log(`  ${error}: ${count} (${percentage}%)`);
			}
		}

		console.log("═".repeat(60));

		// Performance assessment
		const rpsAchievement = (actualRPS / this.targetRPS) * 100;

		if (successRate >= 99 && rpsAchievement >= 95 && p95 < 100) {
			console.log("✅ Excellent! Target achieved with great performance!");
		} else if (successRate >= 95 && rpsAchievement >= 80 && p95 < 500) {
			console.log("✅ Good performance - close to target");
		} else if (successRate >= 90 && rpsAchievement >= 60) {
			console.log("⚠️  Acceptable performance - some optimization needed");
		} else {
			console.log("❌ Performance issues detected - significant optimization required");
		}

		console.log(`\n📈 Performance Summary:`);
		console.log(`   RPS Achievement: ${rpsAchievement.toFixed(1)}%`);
		console.log(`   Success Rate: ${successRate.toFixed(2)}%`);
		console.log(`   P95 Response Time: ${p95.toFixed(2)}ms`);
	}
}

// Parse command line arguments
const args = process.argv.slice(2);
const options = {
	rps: 1000,
	duration: 5000,
	host: "localhost",
	port: 8080,
};

for (let i = 0; i < args.length; i += 2) {
	const key = args[i].replace("--", "");
	const value = args[i + 1];

	if (key === "rps" || key === "duration" || key === "port") {
		options[key] = parseInt(value);
	} else {
		options[key] = value;
	}
}

// Run the test
console.log("🎯 TODO Endpoint Load Tester");
console.log("Usage: node test-todo-endpoint.js [--rps 1000] [--duration 5000] [--host localhost] [--port 8080]");
console.log("");

const tester = new TodoEndpointTester(options);
tester.runTest().catch(console.error);
