# Skyline CRM Complete Project

A simple Real Estate CRM made with HTML, CSS, JavaScript, Node.js, Express.js and MySQL.

## Login roles

- Admin: admin@skyline.com / admin123
- Employee: employee@skyline.com / employee123
- Agent: agent@skyline.com / agent123

## Setup

1. Install Node.js and MySQL.
2. Open this project in VS Code.
3. Copy `.env.example` to `.env`.
4. Put your MySQL root password in `.env`.
5. Run the SQL file:
   `mysql -u root -p < backend/schema.sql`
6. Install packages:
   `npm install`
7. Create the three demo users:
   `node backend/seed.js`
8. Start the backend:
   `npm start`
9. Open:
   `http://localhost:5000/login.html`

The frontend is served by Express, so Live Server is not required.
