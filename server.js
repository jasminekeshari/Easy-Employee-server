const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const connectDB = require('./config/db');

// load env
dotenv.config();

connectDB();

const app = express();
app.use(cors());
app.use(express.json());

// routes
app.use('/api/employees', require('./routes/employees'));

// small health endpoint
app.get('/', (req, res) => res.send('Employee Dashboard API is running'));

// start
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
