const express = require('express');
const cors = require('cors');
const { MongoClient, ObjectId } = require('mongodb');
const dotenv = require('dotenv');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017';
const dbName = process.env.DB_NAME || 'Business-Matrix';
const jwtSecret = process.env.JWT_SECRET || 'secret';
const uploadDir = path.join(__dirname, 'uploads');

// Use a single MongoDB database for all app collections.
// Collections within this DB:
// - business_register
// - user_register

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const upload = multer({ dest: uploadDir });

const client = new MongoClient(mongoUri, {
  serverApi: {
    version: '1',
    strict: true,
    deprecationErrors: true,
  },
});

async function connectMongo() {
  try {
    await client.connect();
    const db = client.db(dbName);

    // Ensure the business_register and user_register collections exist with proper indexes.
    await db.collection('business_register').createIndex({ businessEmail: 1 }, { unique: true, background: true });
    await db.collection('business_register').createIndex({ businessName: 1 });
    await db.collection('user_register').createIndex({ email: 1 }, { unique: true, background: true });
    await db.collection('categories').createIndex({ name: 1 }, { unique: true, background: true });
    await db.collection('categories').createIndex({ slug: 1 }, { unique: true, background: true });
    await db.collection('package_payments').createIndex({ email: 1 }, { background: true });
    await db.collection('package_payments').createIndex({ phone: 1 }, { background: true });

    app.locals.db = db;
    console.log(`Connected to MongoDB: ${mongoUri}/${dbName}`);
  } catch (error) {
    console.error('MongoDB connection failed:', error);
    process.exit(1);
  }
}

const dbReady = connectMongo();
app.locals.dbReady = dbReady;

const authRouter = express.Router();

const createToken = (payload) => jwt.sign(payload, jwtSecret, { expiresIn: '7d' });

const slugify = (text) => {
  return String(text || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
};

authRouter.post('/business-register', upload.single('profileImage'), async (req, res) => {
  try {
    // Accept either `fullName` (new) or `businessName` (legacy) from frontend
    const rawName = req.body.fullName || req.body.businessName || '';
    const businessEmail = req.body.businessEmail;
    const phone = req.body.phone;
    const password = req.body.password;
    // We no longer store website/description/address/businessName in the business_register collection.
    const website = req.body.website || '';
    const description = req.body.description || '';
    const address = req.body.address || '';

    // Log incoming request fields for debugging
    console.log('Registration request headers content-type:', req.headers['content-type']);
    console.log('Registration request body keys:', Object.keys(req.body || {}));

    if (!rawName || !businessEmail || !phone || !password) {
      const missing = [];
      if (!rawName) missing.push('fullName|businessName');
      if (!businessEmail) missing.push('businessEmail');
      if (!phone) missing.push('phone');
      if (!password) missing.push('password');
      return res.status(400).json({ message: 'Missing required registration fields', missing, receivedKeys: Object.keys(req.body || {}) });
    }
    const fullName = rawName;

    const db = app.locals.db;
    const businesses = db.collection('business_register');
    const existing = await businesses.findOne({ businessEmail });
    if (existing) {
      return res.status(409).json({ message: 'Email already registered' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const profileImage = req.file
      ? {
          originalName: req.file.originalname,
          filename: req.file.filename,
          path: `/uploads/${req.file.filename}`,
          mimeType: req.file.mimetype,
          size: req.file.size,
        }
      : null;

    const insertResult = await businesses.insertOne({
      fullName,
      businessName: fullName,
      businessEmail,
      phone,
      passwordHash,
      website,
      description,
      address,
      profileImage,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const user = {
      id: insertResult.insertedId.toString(),
      fullName,
      businessName: fullName,
      businessEmail,
      phone,
      website,
      description,
      address,
      profileImage,
    };

    const token = createToken({ id: user.id, email: businessEmail, type: 'business' });
    return res.json({ user, token });
  } catch (error) {
    console.error('Business registration error:', error);
    return res.status(500).json({ message: 'Registration failed', error: error.message });
  }
});

authRouter.post('/register', upload.single('profileImage'), async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Missing required registration fields' });
    }

    const db = app.locals.db;
    const users = db.collection('user_register');
    const existing = await users.findOne({ email });
    if (existing) {
      return res.status(409).json({ message: 'Email already registered' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const profileImage = req.file
      ? {
          originalName: req.file.originalname,
          filename: req.file.filename,
          path: `/uploads/${req.file.filename}`,
          mimeType: req.file.mimetype,
          size: req.file.size,
        }
      : null;

    const insertResult = await users.insertOne({
      name,
      email,
      phone: phone || null,
      passwordHash,
      profileImage,
      createdAt: new Date(),
    });

    const user = {
      id: insertResult.insertedId.toString(),
      name,
      email,
      phone: phone || null,
      profileImage,
    };

    const token = createToken({ id: user.id, email, type: 'user' });
    return res.json({ user, token });
  } catch (error) {
    console.error('User registration error:', error);
    return res.status(500).json({ message: 'Registration failed', error: error.message });
  }
});

authRouter.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const db = app.locals.db;
    const users = db.collection('user_register');
    const user = await users.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const responseUser = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      phone: user.phone,
      profileImage: user.profileImage,
    };

    const token = createToken({ id: responseUser.id, email: responseUser.email, type: 'user' });
    return res.json({ user: responseUser, token });
  } catch (error) {
    console.error('User login error:', error);
    return res.status(500).json({ message: 'Login failed', error: error.message });
  }
});

authRouter.post('/business-login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const db = app.locals.db;
    const businesses = db.collection('business_register');
    const business = await businesses.findOne({ businessEmail: email });
    if (!business) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, business.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const user = {
      id: business._id.toString(),
      fullName: business.fullName || business.businessName,
      businessEmail: business.businessEmail,
      phone: business.phone,
      profileImage: business.profileImage,
    };

    const token = createToken({ id: user.id, email: user.businessEmail, type: 'business' });
    return res.json({ user, token });
  } catch (error) {
    console.error('Business login error:', error);
    return res.status(500).json({ message: 'Login failed', error: error.message });
  }
});

app.use('/api/auth', authRouter);
app.use('/api', express.static(uploadDir));

app.post('/api/package-payments', async (req, res) => {
  try {
    const { name, email, phone, upiId, planId, planName, amount, status } = req.body;

    if (!name || !email || !phone || !upiId || !planId || !planName || !amount) {
      return res.status(400).json({ message: 'Missing required payment fields' });
    }

    const db = app.locals.db;
    const payments = db.collection('package_payments');

    const newPayment = {
      name,
      email,
      phone,
      upiId,
      planId,
      planName,
      amount,
      status: status || 'confirmed',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const insertResult = await payments.insertOne(newPayment);

    return res.status(201).json({
      id: insertResult.insertedId.toString(),
      ...newPayment,
    });
  } catch (error) {
    console.error('Package payment save error:', error);
    return res.status(500).json({ message: 'Unable to save payment data', error: error.message });
  }
});

app.get('/api/package-payments', async (req, res) => {
  try {
    const db = app.locals.db;
    const payments = db.collection('package_payments');

    const rows = await payments.find().sort({ createdAt: -1 }).toArray();
    const mapped = rows.map((doc) => ({
      id: doc._id.toString(),
      name: doc.name,
      email: doc.email,
      phone: doc.phone,
      upiId: doc.upiId,
      planId: doc.planId,
      planName: doc.planName,
      amount: doc.amount,
      status: doc.status,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
    }));

    res.json(mapped);
  } catch (error) {
    console.error('Fetch package payments error:', error);
    res.status(500).json({ message: 'Unable to fetch payment records', error: error.message });
  }
});

// Business Profile Endpoints
app.get('/api/business-profile/:email', async (req, res) => {
  try {
    const { email } = req.params;
    const db = app.locals.db;
    const businesses = db.collection('business_register');
    const business = await businesses.findOne({ businessEmail: email });

    if (!business) {
      return res.status(404).json({ message: 'Profile not found' });
    }

    res.json({
      id: business._id.toString(),
      fullName: business.fullName || business.businessName || '',
      businessEmail: business.businessEmail,
      phone: business.phone || '',
      website: business.website || '',
      description: business.description || '',
      address: business.address || '',
      profileImage: business.profileImage || null,
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ message: 'Unable to fetch profile', error: error.message });
  }
});


app.put('/api/business-profile/:email', async (req, res) => {
  try {
    const { email } = req.params;
    const { fullName, phone, website, description, address, businessEmail: newBusinessEmail } = req.body;
    const updatedEmail = newBusinessEmail && newBusinessEmail.trim() ? newBusinessEmail.trim() : email;

    const db = app.locals.db;
    const businesses = db.collection('business_register');
    const listings = db.collection('add-business');

    const updateData = {
      fullName,
      businessEmail: updatedEmail,
      phone,
      updatedAt: new Date(),
    };

    if (updatedEmail !== email) {
      const existingEmail = await businesses.findOne({ businessEmail: updatedEmail });
      if (existingEmail) {
        return res.status(409).json({ message: 'Email already in use' });
      }
    }

    const updateResult = await businesses.findOneAndUpdate(
      { businessEmail: email },
      { $set: updateData },
      { returnDocument: 'after' }
    );

    if (!updateResult.value) {
      return res.status(404).json({ message: 'Profile not found' });
    }

    await listings.updateMany(
      { addedBy: email },
      {
        $set: {
          addedBy: updatedEmail,
          businessName: fullName,
          phone: phone || updateResult.value.phone || '',
          website: website || updateResult.value.website || '',
          description: description || updateResult.value.description || '',
          address: address || updateResult.value.address || '',
          updatedAt: new Date(),
        },
      }
    );

    const jobs = db.collection('add-jobs');
    await jobs.updateMany(
      { addedBy: email },
      {
        $set: {
          addedBy: updatedEmail,
          contactEmail: updatedEmail,
          company: fullName,
          updatedAt: new Date(),
        },
      }
    );

    const services = db.collection('add-services');
    await services.updateMany(
      { addedBy: email },
      {
        $set: {
          addedBy: updatedEmail,
          updatedAt: new Date(),
        },
      }
    );

    res.json({
      id: updateResult.value._id.toString(),
      fullName: updateResult.value.fullName || updateResult.value.businessName,
      businessEmail: updateResult.value.businessEmail,
      phone: updateResult.value.phone || '',
      website: updateResult.value.website || '',
      description: updateResult.value.description || '',
      address: updateResult.value.address || '',
      profileImage: updateResult.value.profileImage || null,
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ message: 'Unable to update profile', error: error.message });
  }
});

app.get('/', (req, res) => {
  res.json({ status: 'ok', message: 'B-Matrix backend is running' });
});

app.get('/health', (req, res) => {
  res.json({ status: 'healthy', db: !!app.locals.db });
});

app.get('/collections', async (req, res) => {
  try {
    const collections = await app.locals.db.listCollections().toArray();
    res.json(collections.map((collection) => collection.name));
  } catch (error) {
    res.status(500).json({ error: 'Unable to list collections', details: error.message });
  }
});

app.get('/api/users', async (req, res) => {
  try {
    const users = app.locals.db.collection('user_register');
    const results = await users.find().sort({ createdAt: -1 }).toArray();
    const mapped = results.map((doc) => ({
      id: doc._id.toString(),
      name: doc.name,
      email: doc.email,
      phone: doc.phone || '',
      profileImage: doc.profileImage || null,
      createdAt: doc.createdAt,
    }));
    res.json(mapped);
  } catch (error) {
    console.error('Fetch users error:', error);
    res.status(500).json({ message: 'Unable to fetch users', error: error.message });
  }
});

app.delete('/api/users/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const users = app.locals.db.collection('user_register');
    const deleteResult = await users.deleteOne({ _id: new ObjectId(id) });

    if (deleteResult.deletedCount === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.status(204).end();
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ message: 'Unable to delete user', error: error.message });
  }
});

app.get('/api/businesses', async (req, res) => {
  try {
    const { status, industry, search, limit, page, addedBy } = req.query;
    const filter = {};

    if (status) {
      filter.status = status;
    }

    if (industry) {
      filter.industry = industry;
    }

    if (addedBy) {
      filter.addedBy = new RegExp(`^${String(addedBy).trim()}$`, 'i');
    }

    if (search) {
      const searchRegex = new RegExp(search.toString(), 'i');
      filter.$or = [
        { businessName: searchRegex },
        { description: searchRegex },
        { industry: searchRegex },
        { businessType: searchRegex },
      ];
    }

    const listings = app.locals.db.collection('add-business');
    const options = {
      sort: { createdAt: -1 },
    };

    const pageNumber = Number(page) || 1;
    const pageSize = Number(limit) || 0;

    const cursor = listings.find(filter, options);

    if (pageSize > 0) {
      cursor.skip((pageNumber - 1) * pageSize).limit(pageSize);
    }

    const results = await cursor.toArray();
    const mapped = results.map((doc) => ({
      id: doc._id.toString(),
      ...doc,
      _id: undefined,
    }));

    res.json(mapped);
  } catch (error) {
    console.error('Fetch businesses error:', error);
    res.status(500).json({ message: 'Unable to fetch businesses', error: error.message });
  }
});

app.get('/api/businesses/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const listings = app.locals.db.collection('add-business');
    const business = await listings.findOne({ _id: new ObjectId(id) });

    if (!business) {
      return res.status(404).json({ message: 'Business not found' });
    }

    res.json({ id: business._id.toString(), ...business, _id: undefined });
  } catch (error) {
    console.error('Get business error:', error);
    res.status(500).json({ message: 'Unable to fetch business', error: error.message });
  }
});

app.get('/api/categories', async (req, res) => {
  try {
    const categories = app.locals.db.collection('categories');
    const businesses = app.locals.db.collection('add-business');

    const categoryResults = await categories.find().sort({ name: 1 }).toArray();
    const counts = await businesses.aggregate([
      { $match: { status: 'approved', industry: { $exists: true, $ne: '' } } },
      { $group: { _id: { $toUpper: '$industry' }, businessCount: { $sum: 1 } } },
    ]).toArray();

    const countMap = counts.reduce((map, item) => {
      map[item._id] = item.businessCount;
      return map;
    }, {});

    const mapped = categoryResults.map((doc) => ({
      id: doc._id.toString(),
      name: doc.name,
      slug: doc.slug,
      description: doc.description || '',
      businessCount: countMap[String(doc.name).toUpperCase().trim()] || 0,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
    }));
    res.json(mapped);
  } catch (error) {
    console.error('Fetch categories error:', error);
    res.status(500).json({ message: 'Unable to fetch categories', error: error.message });
  }
});

app.post('/api/categories', async (req, res) => {
  try {
    const { name, description } = req.body;
    if (!name) {
      return res.status(400).json({ message: 'Category name is required' });
    }

    const categories = app.locals.db.collection('categories');
    const slug = slugify(name);
    const newCategory = {
      name: String(name).trim(),
      slug,
      description: String(description || ''),
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const insertResult = await categories.insertOne(newCategory);
    const saved = await categories.findOne({ _id: insertResult.insertedId });
    res.status(201).json({ id: saved._id.toString(), ...saved, _id: undefined });
  } catch (error) {
    console.error('Create category error:', error);
    if (error.code === 11000) {
      return res.status(409).json({ message: 'Category already exists' });
    }
    res.status(500).json({ message: 'Unable to create category', error: error.message });
  }
});

app.get('/api/categories/:categoryName/businesses', async (req, res) => {
  try {
    const { categoryName } = req.params;
    const { page, limit, city, state } = req.query;
    const businesses = app.locals.db.collection('add-business');
    const query = { industry: categoryName, status: 'approved' };

    if (city) query.city = String(city);
    if (state) query.state = String(state);

    const pageNumber = Number(page) || 1;
    const pageSize = Number(limit) || 0;
    const cursor = businesses.find(query).sort({ createdAt: -1 });
    if (pageSize > 0) {
      cursor.skip((pageNumber - 1) * pageSize).limit(pageSize);
    }
    const results = await cursor.toArray();
    const mapped = results.map((doc) => ({
      id: doc._id.toString(),
      ...doc,
      _id: undefined,
    }));
    res.json(mapped);
  } catch (error) {
    console.error('Fetch category businesses error:', error);
    res.status(500).json({ message: 'Unable to fetch businesses for category', error: error.message });
  }
});

app.post('/api/businesses', async (req, res) => {
  try {
    const {
      businessName,
      categories,
      businessType,
      website,
      description,
      image,
      address,
      phone,
      addedBy,
      city,
      state,
      zipCode,
    } = req.body;

    if (!businessName || !categories || !businessType || !description || !addedBy) {
      return res.status(400).json({ message: 'Missing required business fields' });
    }

    const listings = app.locals.db.collection('add-business');
    const newBusiness = {
      businessName,
      industry: categories,
      businessType,
      website: website || '',
      description,
      image: image || '',
      address: address || '',
      phone: phone || '',
      city: city || '',
      state: state || '',
      zipCode: zipCode || '',
      addedBy: String(addedBy).trim().toLowerCase(),
      status: 'pending',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    if (req.body.selectedPackage) {
      newBusiness.selectedPackage = req.body.selectedPackage;
    }

    const insertResult = await listings.insertOne(newBusiness);
    const saved = await listings.findOne({ _id: insertResult.insertedId });

    res.status(201).json({ id: saved._id.toString(), ...saved, _id: undefined });
  } catch (error) {
    console.error('Create business error:', error);
    res.status(500).json({ message: 'Unable to create business', error: error.message });
  }
});

app.put('/api/businesses/:id/approve', async (req, res) => {
  try {
    const { id } = req.params;
    const listings = app.locals.db.collection('add-business');
    const updateResult = await listings.findOneAndUpdate(
      { _id: new ObjectId(id) },
      {
        $set: {
          status: 'approved',
          approvedAt: new Date(),
          updatedAt: new Date(),
        },
      },
      { returnDocument: 'after' }
    );

    if (!updateResult.value) {
      return res.status(404).json({ message: 'Business not found' });
    }

    const approvedBusiness = updateResult.value;
    res.json({ id: approvedBusiness._id.toString(), ...approvedBusiness, _id: undefined });
  } catch (error) {
    console.error('Approve business error:', error);
    res.status(500).json({ message: 'Unable to approve business', error: error.message });
  }
});

app.put('/api/businesses/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const listings = app.locals.db.collection('add-business');
    const updateData = { ...req.body };
    delete updateData._id; // Remove _id from update data

    const updateResult = await listings.updateOne(
      { _id: new ObjectId(id) },
      { $set: { ...updateData, updatedAt: new Date() } }
    );

    if (updateResult.matchedCount === 0) {
      return res.status(404).json({ message: 'Business not found' });
    }

    res.status(200).json({ message: 'Business updated successfully' });
  } catch (error) {
    console.error('Update business error:', error);
    res.status(500).json({ message: 'Unable to update business', error: error.message });
  }
});

app.delete('/api/businesses/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const listings = app.locals.db.collection('add-business');
    const deleteResult = await listings.deleteOne({ _id: new ObjectId(id) });

    if (deleteResult.deletedCount === 0) {
      return res.status(404).json({ message: 'Business not found' });
    }

    res.status(204).end();
  } catch (error) {
    console.error('Delete business error:', error);
    res.status(500).json({ message: 'Unable to delete business', error: error.message });
  }
});

app.post('/api/jobs', async (req, res) => {
  try {
    console.log('Job creation request received:', JSON.stringify(req.body, null, 2));
    
    const {
      title,
      company,
      location,
      salary,
      description,
      requirements,
      addedBy,
      contactEmail,
      contactPhone,
    } = req.body;

    // Check for missing fields
    if (!title) {
      console.log('Missing: title');
      return res.status(400).json({ message: 'Missing required job field: title' });
    }
    if (!company) {
      console.log('Missing: company');
      return res.status(400).json({ message: 'Missing required job field: company' });
    }
    if (!location) {
      console.log('Missing: location');
      return res.status(400).json({ message: 'Missing required job field: location' });
    }
    if (!salary) {
      console.log('Missing: salary');
      return res.status(400).json({ message: 'Missing required job field: salary' });
    }
    if (!description) {
      console.log('Missing: description');
      return res.status(400).json({ message: 'Missing required job field: description' });
    }
    if (!requirements) {
      console.log('Missing: requirements');
      return res.status(400).json({ message: 'Missing required job field: requirements' });
    }
    if (!addedBy) {
      console.log('Missing: addedBy');
      return res.status(400).json({ message: 'Missing required job field: addedBy' });
    }

    const jobs = app.locals.db.collection('add-jobs');
    const newJob = {
      title,
      company,
      location,
      salary,
      description,
      requirements,
      addedBy: String(addedBy).trim().toLowerCase(),
      contactEmail: contactEmail || '',
      contactPhone: contactPhone || '',
      status: 'pending',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    console.log('Inserting job into database:', JSON.stringify(newJob, null, 2));
    const insertResult = await jobs.insertOne(newJob);
    console.log('Job inserted successfully with ID:', insertResult.insertedId);
    
    const saved = await jobs.findOne({ _id: insertResult.insertedId });
    console.log('Job retrieved from database:', JSON.stringify(saved, null, 2));
    
    res.status(201).json({ id: saved._id.toString(), ...saved, _id: undefined });
  } catch (error) {
    console.error('Create job error:', error);
    res.status(500).json({ message: 'Unable to create job', error: error.message });
  }
});

app.post('/api/apply-jobs', upload.single('profileImage'), async (req, res) => {
  try {
    if (!app.locals.db) {
      return res.status(503).json({ message: 'Database is not ready yet' });
    }

    const {
      jobId,
      jobTitle,
      name,
      email,
      phone,
      qualification,
      birthDate,
      skills,
      experience,
      currentLocation,
      applicantId,
    } = req.body;

    if (!jobId || !name || !email) {
      return res.status(400).json({ message: 'Required application fields missing' });
    }

    const applicationCollection = app.locals.db.collection('apply_jobs');
    const profileImage = req.file
      ? {
          originalName: req.file.originalname,
          filename: req.file.filename,
          path: `/uploads/${req.file.filename}`,
          mimeType: req.file.mimetype,
          size: req.file.size,
        }
      : null;

    const newApplication = {
      jobId,
      jobTitle,
      applicantId: applicantId || '',
      name,
      email,
      phone: phone || '',
      qualification: qualification || '',
      birthDate: birthDate || '',
      skills: skills || '',
      experience: experience || '',
      currentLocation: currentLocation || '',
      profileImage,
      status: 'submitted',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const insertResult = await applicationCollection.insertOne(newApplication);
    const saved = await applicationCollection.findOne({ _id: insertResult.insertedId });
    res.status(201).json({ id: saved._id.toString(), ...saved, _id: undefined });
  } catch (error) {
    console.error('Create application error:', error);
    res.status(500).json({ message: 'Unable to save application', error: error.message });
  }
});

// Fetch applications. Supports query by jobId or by business that added the job (addedBy)
app.get('/api/applications', async (req, res) => {
  try {
    const { jobId, addedBy } = req.query;

    const applications = app.locals.db.collection('apply_jobs');
    const filter = {};

    if (jobId) {
      filter.jobId = String(jobId);
    }

    if (addedBy) {
      // Find jobs added by this business and fetch applications for those job ids
      const jobs = await app.locals.db.collection('add-jobs').find({ addedBy: new RegExp(`^${String(addedBy).trim()}$`, 'i') }).project({ _id: 1 }).toArray();
      const jobIds = jobs.map(j => j._id.toString());
      if (jobIds.length === 0) {
        return res.json([]);
      }
      filter.jobId = { $in: jobIds };
    }

    const results = await applications.find(filter).sort({ createdAt: -1 }).toArray();
    const mapped = results.map((doc) => ({ id: doc._id.toString(), ...doc, _id: undefined }));
    res.json(mapped);
  } catch (error) {
    console.error('Fetch applications error:', error);
    res.status(500).json({ message: 'Unable to fetch applications', error: error.message });
  }
});

app.get('/api/jobs', async (req, res) => {
  try {
    const { status, addedBy, search } = req.query;
    const jobs = app.locals.db.collection('add-jobs');
    const query = {};

    if (status) {
      query.status = status;
    }

    if (addedBy) {
      query.addedBy = new RegExp(`^${String(addedBy).trim()}$`, 'i');
    }

    if (search) {
      const searchRegex = new RegExp(search.toString(), 'i');
      query.$or = [
        { title: searchRegex },
        { company: searchRegex },
        { location: searchRegex },
        { description: searchRegex },
        { requirements: searchRegex },
      ];
    }

    const results = await jobs.find(query).toArray();
    const formatted = results.map((job) => ({
      id: job._id.toString(),
      ...job,
      _id: undefined,
    }));
    res.json(formatted);
  } catch (error) {
    console.error('Fetch jobs error:', error);
    res.status(500).json({ message: 'Unable to fetch jobs', error: error.message });
  }
});

app.get('/api/jobs/:id', async (req, res) => {
  try {
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid job id' });
    }

    const jobs = app.locals.db.collection('add-jobs');
    const job = await jobs.findOne({ _id: new ObjectId(id) });

    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }

    res.json({ id: job._id.toString(), ...job, _id: undefined });
  } catch (error) {
    console.error('Fetch job by id error:', error);
    res.status(500).json({ message: 'Unable to fetch job', error: error.message });
  }
});

app.put('/api/jobs/:id/approve', async (req, res) => {
  try {
    const { id } = req.params;
    const jobs = app.locals.db.collection('add-jobs');
    const updateResult = await jobs.findOneAndUpdate(
      { _id: new ObjectId(id) },
      {
        $set: {
          status: 'approved',
          approvedAt: new Date(),
          updatedAt: new Date(),
        },
      },
      { returnDocument: 'after' }
    );

    if (!updateResult.value) {
      return res.status(404).json({ message: 'Job not found' });
    }

    const approvedJob = updateResult.value;
    res.json({ id: approvedJob._id.toString(), ...approvedJob, _id: undefined });
  } catch (error) {
    console.error('Approve job error:', error);
    res.status(500).json({ message: 'Unable to approve job', error: error.message });
  }
});

app.put('/api/jobs/:id', async (req, res) => {
  try {
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid job id' });
    }

    const jobs = app.locals.db.collection('add-jobs');
    const updateData = { ...req.body };
    delete updateData._id; // Remove _id from update data

    const updateResult = await jobs.findOneAndUpdate(
      { _id: new ObjectId(id) },
      { $set: { ...updateData, updatedAt: new Date() } },
      { returnDocument: 'after' }
    );

    if (!updateResult.value) {
      return res.status(404).json({ message: 'Job not found' });
    }

    const updatedJob = updateResult.value;
    res.status(200).json({ id: updatedJob._id.toString(), ...updatedJob, _id: undefined });
  } catch (error) {
    console.error('Update job error:', error);
    res.status(500).json({ message: 'Unable to update job', error: error.message });
  }
});

app.delete('/api/jobs/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const jobs = app.locals.db.collection('add-jobs');
    const deleteResult = await jobs.deleteOne({ _id: new ObjectId(id) });

    if (deleteResult.deletedCount === 0) {
      return res.status(404).json({ message: 'Job not found' });
    }

    res.status(204).end();
  } catch (error) {
    console.error('Delete job error:', error);
    res.status(500).json({ message: 'Unable to delete job', error: error.message });
  }
});

// Services Endpoints
app.post('/api/services', async (req, res) => {
  try {
    const { name, category, description, address, price, priceType, contactNumber, addedBy } = req.body;

    if (!name || !category || !description || !address || !price || !priceType || !contactNumber) {
      return res.status(400).json({ message: 'Missing required service fields' });
    }

    if (!/^\d{10}$/.test(contactNumber)) {
      return res.status(400).json({ message: 'Contact number must be exactly 10 digits' });
    }

    const services = app.locals.db.collection('add-services');
    const newService = {
      name,
      category,
      description,
      address,
      price,
      priceType,
      contactNumber,
      addedBy: String(addedBy || '').trim().toLowerCase(),
      status: 'pending',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const insertResult = await services.insertOne(newService);
    const saved = await services.findOne({ _id: insertResult.insertedId });
    
    res.status(201).json({ id: saved._id.toString(), ...saved, _id: undefined });
  } catch (error) {
    console.error('Create service error:', error);
    res.status(500).json({ message: 'Unable to create service', error: error.message });
  }
});

app.get('/api/services', async (req, res) => {
  try {
    const { addedBy, category, status } = req.query;
    const services = app.locals.db.collection('add-services');
    const query = {};

    if (addedBy) {
      query.addedBy = new RegExp(`^${String(addedBy).trim()}$`, 'i');
    }

    if (category) {
      query.category = category;
    }

    if (status) {
      query.status = status;
    }

    const results = await services.find(query).toArray();
    const formatted = results.map((service) => ({
      id: service._id.toString(),
      ...service,
      _id: undefined,
    }));
    res.json(formatted);
  } catch (error) {
    console.error('Fetch services error:', error);
    res.status(500).json({ message: 'Unable to fetch services', error: error.message });
  }
});

app.put('/api/services/:id/approve', async (req, res) => {
  try {
    const { id } = req.params;
    const services = app.locals.db.collection('add-services');

    const updateResult = await services.findOneAndUpdate(
      { _id: new ObjectId(id) },
      {
        $set: {
          status: 'approved',
          approvedAt: new Date(),
          updatedAt: new Date(),
        },
      },
      { returnDocument: 'after' }
    );

    if (!updateResult.value) {
      return res.status(404).json({ message: 'Service not found' });
    }

    const approvedService = updateResult.value;
    res.json({ id: approvedService._id.toString(), ...approvedService, _id: undefined });
  } catch (error) {
    console.error('Approve service error:', error);
    res.status(500).json({ message: 'Unable to approve service', error: error.message });
  }
});

app.put('/api/services/:id/reject', async (req, res) => {
  try {
    const { id } = req.params;
    const services = app.locals.db.collection('add-services');

    const updateResult = await services.findOneAndUpdate(
      { _id: new ObjectId(id) },
      {
        $set: {
          status: 'rejected',
          rejectedAt: new Date(),
          updatedAt: new Date(),
        },
      },
      { returnDocument: 'after' }
    );

    if (!updateResult.value) {
      return res.status(404).json({ message: 'Service not found' });
    }

    const rejectedService = updateResult.value;
    res.json({ id: rejectedService._id.toString(), ...rejectedService, _id: undefined });
  } catch (error) {
    console.error('Reject service error:', error);
    res.status(500).json({ message: 'Unable to reject service', error: error.message });
  }
});

app.get('/api/services/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const services = app.locals.db.collection('add-services');
    const service = await services.findOne({ _id: new ObjectId(id) });

    if (!service) {
      return res.status(404).json({ message: 'Service not found' });
    }

    res.json({ id: service._id.toString(), ...service, _id: undefined });
  } catch (error) {
    console.error('Get service error:', error);
    res.status(500).json({ message: 'Unable to fetch service', error: error.message });
  }
});

app.put('/api/services/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { contactNumber } = req.body;

    if (contactNumber && !/^\d{10}$/.test(contactNumber)) {
      return res.status(400).json({ message: 'Contact number must be exactly 10 digits' });
    }

    const services = app.locals.db.collection('add-services');
    const updateData = { ...req.body };
    delete updateData._id;

    const updateResult = await services.updateOne(
      { _id: new ObjectId(id) },
      { $set: { ...updateData, updatedAt: new Date() } }
    );

    if (updateResult.matchedCount === 0) {
      return res.status(404).json({ message: 'Service not found' });
    }

    res.status(200).json({ message: 'Service updated successfully' });
  } catch (error) {
    console.error('Update service error:', error);
    res.status(500).json({ message: 'Unable to update service', error: error.message });
  }
});

app.delete('/api/services/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const services = app.locals.db.collection('add-services');
    const deleteResult = await services.deleteOne({ _id: new ObjectId(id) });

    if (deleteResult.deletedCount === 0) {
      return res.status(404).json({ message: 'Service not found' });
    }

    res.status(204).end();
  } catch (error) {
    console.error('Delete service error:', error);
    res.status(500).json({ message: 'Unable to delete service', error: error.message });
  }
});

module.exports = { app, dbReady };
