// 1. Import required libraries
const express = require('express');
const path = require('path');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs'); 
const jwt = require('jsonwebtoken'); 

const app = express();
const port = 3000;

const JWT_SECRET = 'my-super-secret-key-that-is-very-long-and-random';

// Add middleware to read JSON data from requests
app.use(express.json());

// --- 2. CONNECT TO MONGODB ---
const dbURI = "mongodb+srv://honeykakarla2004_db_user:qkfTonVHY64w5uEG@cluster0.as8mwyr.mongodb.net/fitplay?appName=Cluster0";

mongoose.connect(dbURI)
  .then((result) => {
    console.log('Connected to database');
    // Start the server ONLY after the database is connected
    app.listen(port, () => {
      console.log(`Server running at http://localhost:${port}`);
      console.log('Open this URL in your browser to see your website.');
    });
  })
  .catch((err) => console.log(err));


// --- 3. CREATE DATA "MODELS" (Blueprints) ---

// *** UPDATED: User Model (with username) ***
const userSchema = new mongoose.Schema({
    email: { type: String, required: true, unique: true, lowercase: true },
    username: { type: String, required: true, unique: true }, // <-- NEW
    password: { type: String, required: true }
});
const User = mongoose.model('User', userSchema);

// Weight Model
const weightSchema = new mongoose.Schema({
  date: { type: Date, required: true },
  weight: { type: Number, required: true }
});
const Weight = mongoose.model('Weight', weightSchema);

// Strength Model
const strengthSchema = new mongoose.Schema({
  date: { type: Date, required: true },
  exercise: { type: String, required: true },
  weight: { type: Number, required: true }
});
const Strength = mongoose.model('Strength', strengthSchema);


// --- 4. API ROUTES (Data Endpoints) ---

// *** UPDATED: Signup Route ***
app.post('/api/signup', async (req, res) => {
    const { email, username, password } = req.body; // <-- NEW: Added username

    try {
        // Check if email or username already exists
        const existingEmail = await User.findOne({ email: email });
        if (existingEmail) {
            return res.status(400).json({ message: 'User already exists with that email' });
        }
        const existingUsername = await User.findOne({ username: username });
        if (existingUsername) {
            return res.status(400).json({ message: 'That username is already taken' });
        }

        // Hash the password
        const hashedPassword = await bcrypt.hash(password, 10); 

        // Create and save the new user
        const user = new User({
            email: email,
            username: username, // <-- NEW
            password: hashedPassword
        });
        await user.save();

        res.status(201).json({ message: 'User created successfully' });

    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error });
    }
});

// *** UPDATED: Login Route ***
app.post('/api/login', async (req, res) => {
    const { email, password } = req.body;

    try {
        // Find the user by email
        const user = await User.findOne({ email: email });
        if (!user) {
            return res.status(400).json({ message: 'Invalid email or password' });
        }

        // Check if the password is correct
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: 'Invalid email or password' });
        }

        // Create a login token (JWT)
        const token = jwt.sign(
            { userId: user._id, email: user.email }, 
            JWT_SECRET, 
            { expiresIn: '7d' }
        );

        // Send the token AND user info back
        res.status(200).json({ 
            message: 'Login successful', 
            token: token,
            user: { // <-- NEW: Send user data
                email: user.email,
                username: user.username
            }
        });

    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error });
    }
});


// --- WEIGHT ROUTES ---
app.get('/api/weight', async (req, res) => {
  const weightData = await Weight.find().sort({ date: 1 });
  res.json(weightData);
});
app.post('/api/weight', async (req, res) => {
  const { date, weight } = req.body;
  const result = await Weight.findOneAndUpdate(
    { date: date }, 
    { weight: weight },
    { new: true, upsert: true }
  );
  res.json(result);
});


// --- STRENGTH ROUTES ---
app.get('/api/strength', async (req, res) => {
  const strengthData = await Strength.find().sort({ date: 1 });
  res.json(strengthData);
});
app.post('/api/strength', async (req, res) => {
  const { date, exercise, weight } = req.body;
  const newStrengthEntry = new Strength({ date, exercise, weight });
  const result = await newStrengthEntry.save();
  res.json(result);
});

// --- LEADERBOARD ROUTE ---
app.get('/api/leaderboard', async (req, res) => {
    try {
        const topLifts = await Strength.find()
            .sort({ weight: -1 }) // -1 means descending order
            .limit(10); // Get only the top 10
        
        res.json(topLifts);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error });
    }
});


// --- 5. HTML FILE ROUTES (Your old routes) ---
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'App.html'));
});
app.use(express.static(path.join(__dirname)));