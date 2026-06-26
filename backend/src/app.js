require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const { Client } = require('pg');
const { DataTypes } = require('sequelize');

const authRoutes = require('./routes/auth.routes');
const categoryRoutes = require('./routes/category.routes');
const productRoutes = require('./routes/product.routes');
const uploadRoutes = require('./routes/upload.routes');
const reportRoutes = require('./routes/report.routes');
const errorHandler = require('./middlewares/error.handler');

const dbConfig = {
  host: process.env.DBHOST || 'localhost',
  port: Number(process.env.DBPORT) || 5432,
  username: process.env.DBUSER || 'postgres',
  password: process.env.DBPASSWORD || 'postgres',
  database: process.env.DBNAME || 'productmanagement'
};

async function ensureDatabase() {
  const client = new Client({
    host: dbConfig.host,
    port: dbConfig.port,
    user: dbConfig.username,
    password: dbConfig.password,
    database: 'postgres'
  });

  try {
    await client.connect();
    const result = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbConfig.database]);

    if (result.rowCount === 0) {
      await client.query(`CREATE DATABASE "${dbConfig.database}"`);
      console.log(`Database ${dbConfig.database} created`);
    } else {
      console.log(`Database ${dbConfig.database} already exists`);
    }
  } finally {
    await client.end();
  }
}

async function ensureSchema(sequelize) {
  const queryInterface = sequelize.getQueryInterface();
  const categories = await queryInterface.describeTable('categories');

  if (!categories.user_id) {
    await queryInterface.addColumn('categories', 'user_id', {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: 'users',
        key: 'id'
      },
      onDelete: 'SET NULL',
      onUpdate: 'CASCADE'
    });
    console.log('Added categories.user_id column');
  }

  try {
    await queryInterface.removeConstraint('categories', 'categories_name_key');
    console.log('Removed categories_name_key constraint');
  } catch (error) {
    const message = String(error?.message || error?.parent?.message || error);
    if (error?.name !== 'SequelizeUnknownConstraintError' && !message.includes('does not exist')) {
      throw error;
    }
  }

  const indexes = await queryInterface.showIndex('categories');
  const hasNameUserIndex = indexes.some((index) => index.name === 'categories_name_user_id_unique');
  if (!hasNameUserIndex) {
    await queryInterface.addIndex('categories', ['name', 'user_id'], {
      name: 'categories_name_user_id_unique',
      unique: true
    });
    console.log('Added categories_name_user_id_unique index');
  }
}

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use((req, res, next) => {
  req.setTimeout(0);
  res.setTimeout(0);
  next();
});
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));
app.use('/exports', express.static(path.join(__dirname, '../exports')));

app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/products', productRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/reports', reportRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

app.use(errorHandler);

const PORT = process.env.PORT || 3000;

async function start() {
  try {
    await ensureDatabase();
    const { sequelize } = require('./models');

    await sequelize.authenticate();
    console.log('Database connected successfully');

    await sequelize.sync({ alter: false, force: false });
    await ensureSchema(sequelize);
    console.log('Database synchronized');

    const { User } = require('./models');
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@example.com';
    const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';

    const existingAdmin = await User.findOne({ where: { email: adminEmail } });
    if (!existingAdmin) {
      await User.create({ email: adminEmail, password: adminPassword, uniqueId: 'USR-ADMIN01' });
      console.log(`Seeded admin user: ${adminEmail}`);
    }

    app.listen(PORT, () => {
      console.log(`Server started on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Startup failed:', error);
    process.exit(1);
  }
}

// Export the app for testing. Only start the server when run directly.
module.exports = { app, start };

if (require.main === module) {
  start();
}
