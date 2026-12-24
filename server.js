const express = require('express');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'skyline_simple_secret';

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '..')));

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'skyline_crm',
  waitForConnections: true,
  connectionLimit: 10
});

function makeToken(user) {
  return jwt.sign({ id: user.id, name: user.name, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '8h' });
}

function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return res.status(401).json({ message: 'Login required.' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Session expired. Please login again.' });
  }
}

function allow(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) return res.status(403).json({ message: 'You do not have permission for this section.' });
    next();
  };
}

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const [rows] = await pool.query('SELECT * FROM users WHERE email = ? AND active = 1 LIMIT 1', [email]);
    if (!rows.length) return res.status(401).json({ message: 'Invalid email or password.' });
    const user = rows[0];
    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(401).json({ message: 'Invalid email or password.' });
    res.json({ token: makeToken(user), user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.get('/api/me', auth, (req, res) => res.json({ user: req.user }));

app.post('/api/users', auth, allow('admin'), async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password || !['admin','employee','agent'].includes(role)) {
      return res.status(400).json({ message: 'Name, email, password and valid role are required.' });
    }
    const hash = await bcrypt.hash(password, 10);
    const [result] = await pool.query('INSERT INTO users (name,email,password,role) VALUES (?,?,?,?)', [name,email,hash,role]);
    res.status(201).json({ id: result.insertId, message: 'User created.' });
  } catch (error) {
    res.status(400).json({ message: error.code === 'ER_DUP_ENTRY' ? 'Email already exists.' : error.message });
  }
});

app.get('/api/users', auth, allow('admin'), async (req, res) => {
  const [rows] = await pool.query('SELECT id,name,email,role,active,created_at FROM users ORDER BY id DESC');
  res.json(rows);
});

const tables = {
  customers: ['name','mobile','email','city','budget','interested_property','configuration','lead_source','sales_executive','enquiry_date','status','loan_required','preferred_location','purchase_timeline','purpose'],
  properties: ['name','location','type','unit_count','available_units','price','status'],
  followups: ['customer_id','followup_date','notes','status','assigned_to'],
  site_visits: ['customer_id','property_id','visit_date','visit_time','status','notes'],
  bookings: ['customer_id','property_id','customer_name','unit_number','floor','flat_type','booking_amount','booking_date','status'],
  payments: ['customer_id','booking_id','payment_type','amount','due_date','payment_date','payment_mode','transaction_number','remarks'],
  employees: ['name','email','mobile','department','designation','joining_date','status'],
  vendors: ['name','contact','email','service','status'],
  petty_cash: ['expense_date','category','amount','description','status']
};

function crudRoutes(table, fields, writeRoles = ['admin','employee','agent']) {
  app.get('/api/' + table, auth, async (req, res) => {
    try {
      const [rows] = await pool.query('SELECT * FROM `' + table + '` ORDER BY id DESC');
      res.json(rows);
    } catch (error) { res.status(500).json({ message: error.message }); }
  });

  app.post('/api/' + table, auth, allow(...writeRoles), async (req, res) => {
    try {
      const values = fields.map(field => req.body[field] ?? null);
      const placeholders = fields.map(() => '?').join(',');
      const [result] = await pool.query('INSERT INTO `' + table + '` (`' + fields.join('`,`') + '`) VALUES (' + placeholders + ')', values);
      res.status(201).json({ id: result.insertId, message: 'Saved successfully.' });
    } catch (error) { res.status(400).json({ message: error.message }); }
  });

  app.put('/api/' + table + '/:id', auth, allow(...writeRoles), async (req, res) => {
    try {
      const setPart = fields.map(field => '`' + field + '` = ?').join(', ');
      const values = fields.map(field => req.body[field] ?? null);
      values.push(req.params.id);
      await pool.query('UPDATE `' + table + '` SET ' + setPart + ' WHERE id = ?', values);
      res.json({ message: 'Updated successfully.' });
    } catch (error) { res.status(400).json({ message: error.message }); }
  });

  app.delete('/api/' + table + '/:id', auth, allow('admin','employee'), async (req, res) => {
    try {
      await pool.query('DELETE FROM `' + table + '` WHERE id = ?', [req.params.id]);
      res.json({ message: 'Deleted successfully.' });
    } catch (error) { res.status(400).json({ message: error.message }); }
  });
}

crudRoutes('customers', tables.customers);
crudRoutes('properties', tables.properties);
crudRoutes('followups', tables.followups);
crudRoutes('site_visits', tables.site_visits);
crudRoutes('bookings', tables.bookings);
crudRoutes('payments', tables.payments);
crudRoutes('employees', tables.employees, ['admin']);
crudRoutes('vendors', tables.vendors, ['admin','employee']);
crudRoutes('petty_cash', tables.petty_cash, ['admin','employee']);

app.get('/api/dashboard', auth, async (req, res) => {
  try {
    const names = ['customers','properties','followups','site_visits','bookings','payments','employees','vendors'];
    const result = {};
    for (const table of names) {
      const [rows] = await pool.query('SELECT COUNT(*) AS total FROM `' + table + '`');
      result[table] = rows[0].total;
    }
    result.role = req.user.role;
    res.json(result);
  } catch (error) { res.status(500).json({ message: error.message }); }
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'index.html'));
});

async function start() {
  try {
    await pool.query('SELECT 1');
    console.log('Skyline CRM database connected.');
    app.listen(PORT, () => console.log('Skyline CRM server running at http://localhost:' + PORT));
  } catch (error) {
    console.error('Database connection failed:', error.message);
    process.exit(1);
  }
}

start();
