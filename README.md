# 🚀 High-Performance Todo API

โปรเจค Todo API ที่ออกแบบมาเพื่อรองรับ **high-load traffic** ด้วย **microservices architecture** และ **load balancing**

## 📋 Project Overview

### 🎯 **วัตถุประสงค์**

- สร้าง RESTful API สำหรับจัดการ Todo items
- ทดสอบและปรับปรุง performance ให้รองรับ **1000+ RPS**
- ใช้ **Docker containerization** และ **horizontal scaling**
- ประยุกต์ใช้ **best practices** สำหรับ production-ready application

### 🏗️ **Architecture**

```
┌─────────────┐    ┌─────────────┐    ┌─────────────────┐    ┌─────────────┐
│   Client    │───▶│    Nginx    │───▶│   API Servers   │───▶│  MongoDB    │
│  (Browser)  │    │Load Balancer│    │ (4 instances)   │    │ (Database)  │
└─────────────┘    └─────────────┘    └─────────────────┘    └─────────────┘
                         │                      │
                    Port 8080             api1:3000
                                          api2:3000
                                          api3:3000
                                          api4:3000
```

## 🛠️ **Tech Stack**

| Component            | Technology                 | Version     |
| -------------------- | -------------------------- | ----------- |
| **Runtime**          | Node.js                    | 20 (Alpine) |
| **Web Framework**    | Fastify                    | ^5.6.1      |
| **Database**         | MongoDB                    | Latest      |
| **ODM**              | Mongoose                   | ^8.19.2     |
| **Load Balancer**    | Nginx                      | Alpine      |
| **Containerization** | Docker & Docker Compose    | Latest      |
| **Load Testing**     | Autocannon + Custom Script | -           |

## 📁 **Project Structure**

```
📦 fastify-todo/
├── 📄 docker-compose.yml     # Container orchestration
├── 📄 Dockerfile            # API server image
├── 📄 package.json          # Dependencies & scripts
├── 📂 nginx/
│   └── 📄 nginx.conf        # Load balancer config
├── 📂 scripts/
│   └── 📄 test-todo-endpoint.js  # Load testing script
└── 📂 src/
    ├── 📄 server.js         # Main application
    ├── 📂 models/
    │   └── 📄 todo.js       # Todo data model
    └── 📂 routes/
        └── 📄 todo.js       # API endpoints
```

## 🚀 **Quick Start**

### 📋 **Prerequisites**

- Docker & Docker Compose
- Node.js 20+ (for local development)
- Git

### 🔧 **Installation & Setup**

1. **Clone Repository**

   ```bash
   git clone <repository-url>
   cd fastify-todo
   ```

2. **Start All Services**

   ```bash
   docker-compose up --build -d
   ```

3. **Verify Services**

   ```bash
   # Check container status
   docker-compose ps

   # Test health endpoint
   curl http://localhost:8080/health
   ```

### 🎯 **Available Services**

| Service          | URL                          | Description           |
| ---------------- | ---------------------------- | --------------------- |
| **API Gateway**  | http://localhost:8080        | Nginx load balancer   |
| **Health Check** | http://localhost:8080/health | Service health status |
| **Todo API**     | http://localhost:8080/todo   | Todo CRUD operations  |
| **Stats**        | http://localhost:8080/stats  | Database statistics   |

## 📡 **API Endpoints**

### 🏥 **Health Check**

```http
GET /health
```

**Response:**

```json
{
	"status": "healthy",
	"timestamp": "2024-01-15T10:30:00.000Z",
	"uptime": 3600.5,
	"memory": {
		"rss": 45678592,
		"heapTotal": 20971520,
		"heapUsed": 15728640
	}
}
```

### ✅ **Create Todo**

```http
POST /todo
Content-Type: application/json

{
  "title": "Complete project documentation"
}
```

**Response:**

```json
{
	"httpCode": 201,
	"success": true,
	"id": "507f1f77bcf86cd799439011"
}
```

### 📊 **Get Statistics**

```http
GET /stats
```

**Response:**

```json
{
	"httpCode": 200,
	"totalTodos": 1250
}
```

## ⚡ **Performance Features**

### 🔧 **Optimizations Applied**

1. **Application Level:**

   - Fastify framework (faster than Express)
   - Connection pooling (MongoDB)
   - Request timeout optimization
   - Memory usage optimization

2. **Infrastructure Level:**

   - 6 API server instances
   - Nginx load balancing (round-robin)
   - Docker resource limits
   - Health checks & auto-restart

3. **Security Hardening:**
   - `no-new-privileges:true`
   - Read-only filesystem
   - Non-root user execution
   - Resource constraints

### 📈 **Performance Metrics**

| Test Scenario                    | RPS   | Success Rate | Avg Latency | P99 Latency |
| -------------------------------- | ----- | ------------ | ----------- | ----------- |
| **Light Load** (100 RPS)         | 100   | 100%         | 4.44ms      | 26ms        |
| **Heavy Load** (1000 concurrent) | 1,250 | 100%         | 571ms       | 1,485ms     |

## 🧪 **Load Testing**

### 🔬 **Built-in Test Scripts**

```bash
# Custom load test script
npm run test:todo:1000rps

# Using Autocannon (recommended)
npx autocannon -c 100 -d 5 -R 500 \
  -m POST \
  -H "Content-Type: application/json" \
  -b '{"title":"Test Todo"}' \
  http://localhost:8080/todo
```

### 📊 **Test Scenarios**

1. **Baseline Test:** 10 connections, 100 RPS
2. **Stress Test:** 100 connections, 500 RPS
3. **Load Test:** 1000 connections, 1000+ RPS
4. **Endurance Test:** Extended duration testing

## 🔧 **Configuration**

### 🐳 **Docker Compose Services**

| Service    | Instances | CPU Limit | Memory Limit | Purpose       |
| ---------- | --------- | --------- | ------------ | ------------- |
| **mongo**  | 1         | 2.0       | 2GB          | Database      |
| **api1-4** | 4         | 1.0       | 1GB          | API servers   |
| **nginx**  | 1         | 1.0       | 512MB        | Load balancer |

### ⚙️ **Environment Variables**

```bash
# MongoDB Configuration
MONGO_URI=mongodb://admin:password123@mongo:27017/todoapp?authSource=admin

# Application Configuration
PORT=3000
NODE_ENV=production
LOG_LEVEL=info

# Performance Tuning
MAX_CONNECTIONS=100
POOL_SIZE=10
```

## 🚀 **Scaling & Deployment**

### 📈 **Horizontal Scaling**

```bash
# Scale API instances
docker-compose up --scale api1=2 --scale api2=2 -d

# Add more API services in docker-compose.yml
# Update nginx upstream configuration
```

### ☁️ **Cloud Deployment Recommendations**

1. **Container Orchestration:** Kubernetes/Docker Swarm
2. **Database:** MongoDB Atlas/Replica Sets
3. **Load Balancer:** AWS ALB/GCP Load Balancer
4. **Monitoring:** Prometheus + Grafana
5. **Logging:** ELK Stack/Fluentd

## 📊 **Monitoring & Observability**

### 🔍 **Health Monitoring**

```bash
# Container health
docker-compose ps

# Application health
curl http://localhost:8080/health

# Resource usage
docker stats
```

### 📈 **Performance Monitoring**

- **Response Times:** Built-in Fastify logging
- **Error Rates:** HTTP status code tracking
- **Throughput:** RPS measurement
- **Resource Usage:** CPU/Memory monitoring

## 🛡️ **Security Features**

### 🔒 **Container Security**

- **No privilege escalation:** `no-new-privileges:true`
- **Read-only filesystem:** Immutable containers
- **Resource limits:** DoS protection
- **Non-root execution:** Principle of least privilege

### 🌐 **Network Security**

- **Internal networking:** Docker bridge network
- **Proxy headers:** Real client IP tracking
- **Request validation:** Input sanitization

## 🚨 **Troubleshooting**

### 🔧 **Common Issues**

1. **Container Won't Start**

   ```bash
   docker-compose logs <service-name>
   docker-compose down && docker-compose up --build
   ```

2. **Database Connection Issues**

   ```bash
   # Check MongoDB logs
   docker-compose logs mongo

   # Verify network connectivity
   docker-compose exec api1 ping mongo
   ```

3. **Performance Issues**

   ```bash
   # Check resource usage
   docker stats

   # Monitor application logs
   docker-compose logs -f api1
   ```

### 📋 **Performance Tuning Checklist**

- [ ] Increase MongoDB connection pool size
- [ ] Add more API instances
- [ ] Optimize database indexes
- [ ] Implement caching (Redis)
- [ ] Tune Nginx configuration
- [ ] Monitor resource utilization

## 🎯 **Future Improvements**

### 🚀 **High Priority**

- [ ] Redis caching layer
- [ ] Database connection optimization
- [ ] Horizontal auto-scaling
- [ ] Comprehensive monitoring

### 📈 **Medium Priority**

- [ ] API rate limiting
- [ ] Request/Response compression
- [ ] Database sharding
- [ ] CDN integration
