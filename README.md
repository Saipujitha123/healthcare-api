# Healthcare Plan REST API

A RESTful API for managing healthcare insurance plans with Redis storage, JSON Schema validation, and ETag support for conditional reads.

## 📋 Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Running the Application](#running-the-application)
- [API Documentation](#api-documentation)
- [Testing with Postman](#testing-with-postman)
- [Project Structure](#project-structure)
- [Status Codes](#status-codes)
- [Error Handling](#error-handling)

## ✨ Features

- **REST API with Versioning** - API versioned as `/v1/plan`
- **CRUD Operations** - Create, Read, and Delete healthcare plans
- **JSON Schema Validation** - Validates all incoming payloads using AJV
- **ETag Support** - Implements conditional reads for efficient data transfer
- **Redis Storage** - Fast key-value storage with nested object handling
- **Nested Object Management** - Automatically stores and deletes related objects
- **Error Handling** - Comprehensive error responses with appropriate status codes

## 🛠 Tech Stack

- **Node.js** - JavaScript runtime
- **Express.js** - Web framework
- **Redis** - In-memory data store
- **AJV** - JSON Schema validator
- **Crypto** - ETag generation

## 📦 Prerequisites

Before running this project, make sure you have:

- **Node.js** (v14 or higher) - [Download](https://nodejs.org/)
- **Redis** (v6 or higher) - [Installation Guide](https://redis.io/download)
- **npm** - Comes with Node.js

## 🚀 Installation

### 1. Clone the repository

```bash
git clone https://github.com/Saipujitha123/healthcare-api.git
cd healthcare-api
```

### 2. Install dependencies

```bash
npm install
```

### 3. Start Redis server

**macOS/Linux:**
```bash
redis-server
```

**Windows:**
```bash
# Download Redis from GitHub and run redis-server.exe
```

### 4. Start the application

```bash
node server.js
```

You should see:
```
✅ Connected to Redis
🚀 Server running on http://localhost:3000
📌 API Version: v1
```

## 🎯 Running the Application

1. **Terminal 1** - Start Redis:
   ```bash
   redis-server
   ```

2. **Terminal 2** - Start Node server:
   ```bash
   node server.js
   ```

The API will be available at: `http://localhost:3000`

## 📚 API Documentation

### Base URL
```
http://localhost:3000
```

### Endpoints

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/health` | Health check | No |
| POST | `/v1/plan` | Create a new plan | No |
| GET | `/v1/plan/:id` | Get a plan by ID | No |
| GET | `/v1/plan/:id` (with ETag) | Conditional read | No |
| DELETE | `/v1/plan/:id` | Delete a plan | No |

### Detailed Endpoint Documentation

#### 1. Health Check

**GET** `/health`

**Response:**
```json
{
  "status": "OK",
  "version": "v1"
}
```

---

#### 2. Create Plan

**POST** `/v1/plan`

**Headers:**
```
Content-Type: application/json
```

**Request Body:**
```json
{
  "planCostShares": {
    "deductible": 2000,
    "_org": "example.com",
    "copay": 23,
    "objectId": "1234vxc2324sdf-501",
    "objectType": "membercostshare"
  },
  "linkedPlanServices": [
    {
      "linkedService": {
        "_org": "example.com",
        "objectId": "1234520xvc30asdf-502",
        "objectType": "service",
        "name": "Yearly physical"
      },
      "planserviceCostShares": {
        "deductible": 10,
        "_org": "example.com",
        "copay": 0,
        "objectId": "1234512xvc1314asdfs-503",
        "objectType": "membercostshare"
      },
      "_org": "example.com",
      "objectId": "27283xvx9asdff-504",
      "objectType": "planservice"
    }
  ],
  "_org": "example.com",
  "objectId": "12xvxc345ssdsds-508",
  "objectType": "plan",
  "planType": "inNetwork",
  "creationDate": "12-12-2017"
}
```

**Success Response (201 Created):**
```json
{
  "message": "Plan created successfully",
  "objectId": "12xvxc345ssdsds-508"
}
```

**Response Headers:**
```
ETag: "a1b2c3d4e5f6g7h8i9j0"
```

**Error Response (400 Bad Request):**
```json
{
  "error": "Validation failed",
  "details": [...]
}
```

**Error Response (409 Conflict):**
```json
{
  "error": "Plan already exists"
}
```

---

#### 3. Get Plan

**GET** `/v1/plan/:id`

**Example:** `GET /v1/plan/12xvxc345ssdsds-508`

**Success Response (200 OK):**
```json
{
  "planCostShares": { ... },
  "linkedPlanServices": [ ... ],
  "_org": "example.com",
  "objectId": "12xvxc345ssdsds-508",
  "objectType": "plan",
  "planType": "inNetwork",
  "creationDate": "12-12-2017"
}
```

**Response Headers:**
```
ETag: "a1b2c3d4e5f6g7h8i9j0"
```

**Error Response (404 Not Found):**
```json
{
  "error": "Plan not found"
}
```

---

#### 4. Conditional Read (with ETag)

**GET** `/v1/plan/:id`

**Request Headers:**
```
If-None-Match: "a1b2c3d4e5f6g7h8i9j0"
```

**Success Response (304 Not Modified):**
- Empty body
- Indicates data hasn't changed since last request

**Or (200 OK) if data changed:**
- Returns full plan data

---

#### 5. Delete Plan

**DELETE** `/v1/plan/:id`

**Example:** `DELETE /v1/plan/12xvxc345ssdsds-508`

**Success Response (204 No Content):**
- Empty body
- Plan and all nested objects deleted

**Error Response (404 Not Found):**
```json
{
  "error": "Plan not found"
}
```

---

## 🧪 Testing with Postman

### Import Test Collection

1. Open Postman
2. Create requests for each endpoint
3. Test in this order:
   - Health Check
   - Create Plan (save ETag)
   - Read Plan
   - Conditional Read (use saved ETag)
   - Delete Plan

### Sample Test Scenarios

**Test 1: Create Plan**
- Method: POST
- URL: `http://localhost:3000/v1/plan`
- Body: Use sample JSON from documentation
- Expected: 201 Created

**Test 2: Read Plan**
- Method: GET
- URL: `http://localhost:3000/v1/plan/12xvxc345ssdsds-508`
- Expected: 200 OK

**Test 3: Conditional Read**
- Method: GET
- URL: `http://localhost:3000/v1/plan/12xvxc345ssdsds-508`
- Header: `If-None-Match: <etag-from-previous-response>`
- Expected: 304 Not Modified

**Test 4: Delete Plan**
- Method: DELETE
- URL: `http://localhost:3000/v1/plan/12xvxc345ssdsds-508`
- Expected: 204 No Content

## 📁 Project Structure

```
healthcare-api/
├── node_modules/         # Dependencies (not in git)
├── .gitignore           # Git ignore rules
├── package.json         # Project dependencies
├── package-lock.json    # Dependency lock file
├── server.js            # Main application file
├── plan-schema.json     # JSON Schema for validation
├── test-data.json       # Sample test data
└── README.md            # Documentation
```

## 🔢 Status Codes

| Status Code | Description |
|-------------|-------------|
| 200 OK | Successful GET request |
| 201 Created | Plan successfully created |
| 204 No Content | Plan successfully deleted |
| 304 Not Modified | Data unchanged (ETag match) |
| 400 Bad Request | Validation error or malformed request |
| 404 Not Found | Plan not found |
| 409 Conflict | Plan already exists (duplicate) |
| 500 Internal Server Error | Server error |

## ⚠️ Error Handling

### Validation Error (400)
When required fields are missing or data types are incorrect:
```json
{
  "error": "Validation failed",
  "details": [
    {
      "instancePath": "/planCostShares",
      "message": "must have required property 'copay'"
    }
  ]
}
```

### Not Found Error (404)
When trying to access or delete a non-existent plan:
```json
{
  "error": "Plan not found"
}
```

### Duplicate Error (409)
When trying to create a plan with an existing objectId:
```json
{
  "error": "Plan already exists"
}
```

## 🔐 Data Model

### Plan Schema

The API validates plans against a JSON Schema that requires:

**Required Fields:**
- `planCostShares` (object)
- `linkedPlanServices` (array)
- `_org` (string)
- `objectId` (string)
- `objectType` (string)
- `planType` (string)
- `creationDate` (string)

**Nested Objects:**
- Each `linkedPlanService` contains `linkedService` and `planserviceCostShares`
- All nested objects are stored separately in Redis for efficient management

## 🚧 Limitations

- **No UPDATE operation** - As per requirements, only Create, Read, and Delete are implemented
- **No authentication** - This is a demo API without authentication
- **In-memory storage** - Data is stored in Redis and will be lost if Redis is cleared

## 🔮 Future Enhancements

- Add PATCH/PUT endpoints for updating plans
- Implement authentication and authorization
- Add pagination for listing multiple plans
- Add filtering and search capabilities
- Implement rate limiting
- Add comprehensive logging
- Add unit and integration tests

## 📝 Notes

- The API uses ETag for efficient caching and conditional reads
- All nested objects (planCostShares, linkedPlanServices, etc.) are stored separately in Redis
- When a plan is deleted, all related nested objects are also deleted
- The API follows RESTful best practices with proper HTTP methods and status codes

## 👥 Author

**Saipujitha Renukuntla**

## 📄 License

This project is for educational purposes.

---

**Built with ❤️ using Node.js, Express, and Redis**