const express = require('express');
const redis = require('redis');
const Ajv = require('ajv');
const crypto = require('crypto');
const planSchema = require('./plan-schema.json');

const app = express();
const PORT = 3000;
const API_VERSION = 'v1';

// Middleware
app.use(express.json());

// Initialize Redis client (v4+ API)
const redisClient = redis.createClient({
  socket: {
    host: 'localhost',
    port: 6379
  }
});

redisClient.connect().then(() => {
  console.log('✅ Connected to Redis');
}).catch((err) => {
  console.error('❌ Redis connection error:', err);
});

redisClient.on('error', (err) => {
  console.error('❌ Redis error:', err);
});

// Initialize AJV validator
const ajv = new Ajv();
const validate = ajv.compile(planSchema);

// Helper function to generate ETag
function generateETag(data) {
  return crypto.createHash('md5').update(JSON.stringify(data)).digest('hex');
}

// Helper function to store nested objects in Redis (async)
async function storeInRedis(objectId, data) {
  const dataString = JSON.stringify(data);
  await redisClient.set(objectId, dataString);
  
  // Store all nested object IDs for deletion
  const nestedIds = [];
  
  // Store planCostShares
  if (data.planCostShares) {
    nestedIds.push(data.planCostShares.objectId);
    await redisClient.set(data.planCostShares.objectId, JSON.stringify(data.planCostShares));
  }
  
  // Store linkedPlanServices
  if (data.linkedPlanServices) {
    for (const service of data.linkedPlanServices) {
      nestedIds.push(service.objectId);
      await redisClient.set(service.objectId, JSON.stringify(service));
      
      if (service.linkedService) {
        nestedIds.push(service.linkedService.objectId);
        await redisClient.set(service.linkedService.objectId, JSON.stringify(service.linkedService));
      }
      
      if (service.planserviceCostShares) {
        nestedIds.push(service.planserviceCostShares.objectId);
        await redisClient.set(service.planserviceCostShares.objectId, JSON.stringify(service.planserviceCostShares));
      }
    }
  }
  
  // Store the list of nested IDs
  await redisClient.set(`${objectId}:nestedIds`, JSON.stringify(nestedIds));
}

// Helper function to delete nested objects from Redis (async)
async function deleteFromRedis(objectId) {
  // Get nested IDs
  const nestedIdsString = await redisClient.get(`${objectId}:nestedIds`);
  const nestedIds = nestedIdsString ? JSON.parse(nestedIdsString) : [];
  
  // Delete main object
  await redisClient.del(objectId);
  
  // Delete all nested objects
  for (const id of nestedIds) {
    await redisClient.del(id);
  }
  
  // Delete nested IDs list
  await redisClient.del(`${objectId}:nestedIds`);
}

// ============================================
// ROUTES
// ============================================

// CREATE - POST /v1/plan
app.post(`/${API_VERSION}/plan`, async (req, res) => {
  try {
    const planData = req.body;
    
    // Validate against JSON Schema
    const valid = validate(planData);
    
    if (!valid) {
      return res.status(400).json({
        error: 'Validation failed',
        details: validate.errors
      });
    }
    
    const objectId = planData.objectId;
    
    // Check if plan already exists
    const existingPlan = await redisClient.get(objectId);
    
    if (existingPlan) {
      return res.status(409).json({ error: 'Plan already exists' });
    }
    
    // Store in Redis
    await storeInRedis(objectId, planData);
    
    const etag = generateETag(planData);
    
    res.status(201)
      .header('ETag', etag)
      .json({
        message: 'Plan created successfully',
        objectId: objectId
      });
  } catch (error) {
    console.error('Error creating plan:', error);
    res.status(500).json({ error: 'Failed to save plan' });
  }
});

// READ - GET /v1/plan/:id
app.get(`/${API_VERSION}/plan/:id`, async (req, res) => {
  try {
    const objectId = req.params.id;
    const clientETag = req.headers['if-none-match'];
    
    const data = await redisClient.get(objectId);
    
    if (!data) {
      return res.status(404).json({ error: 'Plan not found' });
    }
    
    const planData = JSON.parse(data);
    const etag = generateETag(planData);
    
    // Conditional read: If ETag matches, return 304 Not Modified
    if (clientETag === etag) {
      return res.status(304).end();
    }
    
    res.status(200)
      .header('ETag', etag)
      .json(planData);
  } catch (error) {
    console.error('Error reading plan:', error);
    res.status(500).json({ error: 'Database error' });
  }
});

// DELETE - DELETE /v1/plan/:id
app.delete(`/${API_VERSION}/plan/:id`, async (req, res) => {
  try {
    const objectId = req.params.id;
    
    const data = await redisClient.get(objectId);
    
    if (!data) {
      return res.status(404).json({ error: 'Plan not found' });
    }
    
    await deleteFromRedis(objectId);
    
    res.status(204).end();
  } catch (error) {
    console.error('Error deleting plan:', error);
    res.status(500).json({ error: 'Failed to delete plan' });
  }
});

// Health check endpoint (no versioning for health check)
app.get('/health', (req, res) => {
  res.status(200).json({ 
    status: 'OK',
    version: API_VERSION
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📌 API Version: ${API_VERSION}`);
  console.log(`📍 Endpoints:`);
  console.log(`   POST   /${API_VERSION}/plan`);
  console.log(`   GET    /${API_VERSION}/plan/:id`);
  console.log(`   DELETE /${API_VERSION}/plan/:id`);
  console.log(`   GET    /health`);
});