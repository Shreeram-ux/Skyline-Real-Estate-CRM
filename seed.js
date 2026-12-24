const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

async function seed() {
  const db = await mysql.createConnection({host:process.env.DB_HOST||'localhost',port:Number(process.env.DB_PORT||3306),user:process.env.DB_USER||'root',password:process.env.DB_PASSWORD||'',database:process.env.DB_NAME||'skyline_crm'});
  const users = [
    ['Skyline Admin','admin@skyline.com','admin123','admin'],
    ['Office Employee','employee@skyline.com','employee123','employee'],
    ['Sales Agent','agent@skyline.com','agent123','agent']
  ];
  for (const [name,email,password,role] of users) {
    const hash = await bcrypt.hash(password,10);
    await db.query('INSERT INTO users(name,email,password,role) VALUES(?,?,?,?) ON DUPLICATE KEY UPDATE name=VALUES(name),password=VALUES(password),role=VALUES(role),active=1',[name,email,hash,role]);
  }
  console.log('Admin, employee and agent logins are ready.');
  await db.end();
}
seed().catch(error=>{console.error(error.message);process.exit(1);});
