# Pingy Backend API Documentation v1.0

A production-ready speed testing backend built with Node.js, Express, and MongoDB.

## Base URL
`http://localhost:5000`

---

## 🏗️ Connectivity Tests

### 🟢 1. Ping Test
Measure round-trip latency to the server.
- **Endpoint**: `GET /api/test/ping`
- **Output**:
```json
{ "status": "success", "timestamp": 1712217600000 }
```
- **Note**: Caching is disabled via headers for accurate measurement.

### 🔵 2. Download Speed Test
Request raw binary chunks for download speed calculation.
- **Endpoint**: `GET /api/test/download`
- **QueryParams**: `?size=10000000` (e.g., 10MB in bytes)
- **Response**: `application/octet-stream` (Binary data)
- **Limit**: Max 100MB per request.

### 🔴 3. Upload Speed Test
Send raw binary data to measure upload throughput.
- **Endpoint**: `POST /api/test/upload`
- **Body**: Binary payload (`application/octet-stream`)
- **Output**: 
```json
{ "status": "success", "bytesReceived": 10000000, "timestamp": 1712217600000 }
```
- **Limit**: Max 100MB.

---

## 📊 Results & History

### 💾 4. Save Test Result
Store speed test metrics to MongoDB.
- **Endpoint**: `POST /api/results/save`
- **Body**:
```json
{
  "downloadSpeed": 250.5,
  "uploadSpeed": 45.2,
  "ping": 12,
  "isp": "Xfinity",
  "location": { "city": "San Francisco", "country": "USA" },
  "device": { "type": "desktop", "os": "macOS" },
  "userId": "user_123"
}
```

### 📜 5. Get Test History
Fetch previous results with pagination.
- **Endpoint**: `GET /api/results/history`
- **QueryParams**: `userId`, `days` (default 30), `limit` (default 10)

---

## 📈 Statistics & Analysis

### 🌍 6. Network Averages
Get aggregated comparison data.
- **Endpoint**: `GET /api/stats/average`
- **QueryParams**: `days` (default 7), `country` (Optional: e.g., 'USA')

### 📍 7. Geolocation & ISP
Get refined network context based on client IP.
- **Endpoint**: `GET /api/info/ip`
- **Caching**: Results cached in Redis for 24h.

---

## 🛡️ Security
- **Rate Limit**: Max 5 tests per hour per IP (configurable).
- **Helmet**: XSS, Clickjacking, and Header security.
- **CORS**: Domain whitelisting for frontend origins.
- **Validation**: Strict schema enforcement in Mongoose.

---

## 🚀 Setup
1. `cd server`
2. `npm install`
3. `cp .env.example .env` (Update your DB/Redis URIs)
4. `npm run dev` (Runs using nodemon)
5. Production: `npm start`
