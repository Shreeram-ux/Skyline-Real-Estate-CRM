const formFields = {
  customers: [
    ['name','Customer Name','text','required'],['mobile','Mobile','text','required'],['email','Email','email',''],['city','City','text',''],['budget','Budget','number',''],['configuration','Configuration','select','1 BHK|2 BHK|3 BHK|4 BHK'],['lead_source','Lead Source','select','Website|Facebook / Instagram|Google Ads|WhatsApp|Phone Call|Walk-in|Referral|Property Portal'],['sales_executive','Sales Executive','text',''],['enquiry_date','Enquiry Date','date','required'],['status','Status','select','New Lead|Qualified|Not Interested|Future Prospect|Wrong Number|Duplicate'],['preferred_location','Preferred Location','text',''],['purchase_timeline','Purchase Timeline','text',''],['purpose','Purpose','select','Self Use|Investment']
  ],
  properties: [['name','Property Name','text','required'],['location','Location','text',''],['type','Type','text',''],['unit_count','Total Units','number',''],['available_units','Available Units','number',''],['price','Price','number',''],['status','Status','select','Available|Sold Out|Under Construction']],
  followups: [['customer_id','Customer ID','number','required'],['followup_date','Follow-up Date','date','required'],['notes','Notes','textarea',''],['status','Status','select','Pending|Completed|Cancelled'],['assigned_to','Assigned To','text','']],
  site_visits: [['customer_id','Customer ID','number','required'],['property_id','Property ID','number','required'],['visit_date','Visit Date','date','required'],['visit_time','Visit Time','text',''],['status','Status','select','Scheduled|Completed|Cancelled'],['notes','Notes','textarea','']],
  bookings: [['customer_id','Customer ID','number','required'],['property_id','Property ID','number',''],['customer_name','Customer Name','text','required'],['unit_number','Unit Number','text','required'],['floor','Floor','number',''],['flat_type','Flat Type','text',''],['booking_amount','Booking Amount','number',''],['booking_date','Booking Date','date','required'],['status','Status','select','Confirmed|Pending|Cancelled']],
  payments: [['customer_id','Customer ID','number','required'],['booking_id','Booking ID','number',''],['payment_type','Payment Type','select','Booking Amount|Agreement Payment|Slab Payment|Final Payment'],['amount','Amount','number','required'],['due_date','Due Date','date',''],['payment_date','Payment Date','date',''],['payment_mode','Payment Mode','select','Cash|Bank Transfer|UPI|Cheque'],['transaction_number','Transaction Number','text',''],['remarks','Remarks','textarea','']],
  employees: [['name','Name','text','required'],['email','Email','email',''],['mobile','Mobile','text',''],['department','Department','text',''],['designation','Designation','text',''],['joining_date','Joining Date','date',''],['status','Status','select','Active|Inactive']],
  vendors: [['name','Vendor Name','text','required'],['contact','Contact','text',''],['email','Email','email',''],['service','Service','text',''],['status','Status','select','Active|Inactive']],
  petty_cash: [['expense_date','Expense Date','date','required'],['category','Category','text',''],['amount','Amount','number','required'],['description','Description','text',''],['status','Status','select','Pending|Approved|Rejected']]
};

const labels = {customers:'Customers',properties:'Properties',followups:'Follow-ups',site_visits:'Site Visits',bookings:'Bookings',payments:'Payments',employees:'Employees',vendors:'Vendors',petty_cash:'Petty Cash'};
const user = JSON.parse(localStorage.getItem('skylineUser') || 'null');
if (!getToken() || !user) window.location.href = '/login.html';

document.getElementById('welcome').textContent = user ? user.name : '';
document.getElementById('userRole').textContent = user ? user.role.toUpperCase() : '';

if (user && user.role !== 'admin') document.querySelectorAll('[data-role="admin"]').forEach(el => el.style.display = 'none');

document.getElementById('logoutButton').onclick = () => { localStorage.clear(); window.location.href = '/login.html'; };

window.addEventListener('hashchange', showPage);
window.addEventListener('load', () => { showPage(); loadDashboard(); });

function showPage() {
  const name = (location.hash || '#dashboard').slice(1);
  document.querySelectorAll('.page').forEach(page => page.classList.add('hidden'));
  const page = document.getElementById(name);
  if (page) page.classList.remove('hidden');
  const title = document.getElementById('pageTitle');
  title.textContent = name === 'site-visits' ? 'Site Visits' : name.charAt(0).toUpperCase() + name.slice(1).replaceAll('-', ' ');
  if (name === 'dashboard') loadDashboard();
  if (name === 'users') loadUsers();
  const table = name.replace('-', '_');
  if (formFields[table]) loadTable(table);
}

async function loadDashboard() {
  try {
    const data = await apiRequest('/dashboard');
    const titles = {customers:'Customers',properties:'Properties',followups:'Follow-ups',site_visits:'Site Visits',bookings:'Bookings',payments:'Payments',employees:'Employees',vendors:'Vendors'};
    document.getElementById('dashboardCards').innerHTML = Object.keys(titles).map(key => `<div class="card"><h3>${titles[key]}</h3><strong>${data[key] || 0}</strong></div>`).join('');
  } catch (error) { console.error(error); }
}

async function loadTable(table) {
  try {
    const rows = await apiRequest('/' + table);
    const box = document.getElementById(table + 'List');
    if (!box) return;
    if (!rows.length) { box.innerHTML = '<p style="padding:18px">No records found.</p>'; return; }
    const fields = formFields[table].map(item => item[0]);
    box.innerHTML = `<table><thead><tr>${fields.map(f => `<th>${f.replaceAll('_',' ')}</th>`).join('')}<th>Action</th></tr></thead><tbody>${rows.map(row => `<tr>${fields.map(f => `<td>${row[f] ?? ''}</td>`).join('')}<td>${(user.role === 'admin' || user.role === 'employee') ? `<button onclick="deleteRow('${table}',${row.id})">Delete</button>` : ''}</td></tr>`).join('')}</tbody></table>`;
  } catch (error) { document.getElementById(table + 'List').innerHTML = `<p class="message error">${error.message}</p>`; }
}

async function deleteRow(table, id) {
  if (!confirm('Delete this record?')) return;
  try { await apiRequest('/' + table + '/' + id, { method: 'DELETE' }); loadTable(table); loadDashboard(); }
  catch (error) { alert(error.message); }
}

function makeField(field) {
  const [name,label,type,options] = field;
  const required = options === 'required' ? 'required' : '';
  let input = '';
  if (type === 'select') input = `<select name="${name}" ${required}><option value="">Select</option>${options.split('|').map(o => `<option>${o}</option>`).join('')}</select>`;
  else if (type === 'textarea') input = `<textarea name="${name}" ${required}></textarea>`;
  else input = `<input name="${name}" type="${type}" ${required}>`;
  return `<label>${label}${input}</label>`;
}

function openForm(table) {
  document.getElementById('modalTitle').textContent = 'Add ' + labels[table];
  document.getElementById('dataForm').innerHTML = formFields[table].map(makeField).join('') + '<button type="submit">Save</button>';
  document.getElementById('formMessage').textContent = '';
  document.getElementById('modal').classList.remove('hidden');
  document.getElementById('dataForm').onsubmit = async event => {
    event.preventDefault();
    const form = new FormData(event.target);
    const data = Object.fromEntries(form.entries());
    try {
      await apiRequest('/' + table, { method:'POST', body:data });
      document.getElementById('formMessage').textContent = 'Saved successfully.';
      document.getElementById('formMessage').className = 'message success';
      event.target.reset();
      loadTable(table); loadDashboard();
    } catch (error) {
      document.getElementById('formMessage').textContent = error.message;
      document.getElementById('formMessage').className = 'message error';
    }
  };
}

function closeForm() { document.getElementById('modal').classList.add('hidden'); }

function openUserForm() {
  document.getElementById('modalTitle').textContent = 'Create Login User';
  document.getElementById('dataForm').innerHTML = '<label>Name<input name="name" required></label><label>Email<input name="email" type="email" required></label><label>Password<input name="password" type="password" required></label><label>Role<select name="role" required><option value="employee">Employee</option><option value="agent">Agent</option><option value="admin">Admin</option></select></label><button type="submit">Create Login</button>';
  document.getElementById('formMessage').textContent = '';
  document.getElementById('modal').classList.remove('hidden');
  document.getElementById('dataForm').onsubmit = async event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.target).entries());
    try { await apiRequest('/users',{method:'POST',body:data}); document.getElementById('formMessage').textContent='Login created successfully.'; document.getElementById('formMessage').className='message success'; event.target.reset(); loadUsers(); }
    catch(error){document.getElementById('formMessage').textContent=error.message;document.getElementById('formMessage').className='message error';}
  };
}

async function loadUsers() {
  try { const rows = await apiRequest('/users'); document.getElementById('usersList').innerHTML = `<table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${r.name}</td><td>${r.email}</td><td>${r.role}</td><td>${r.active ? 'Active':'Inactive'}</td></tr>`).join('')}</tbody></table>`; }
  catch(error){document.getElementById('usersList').innerHTML=`<p class="message error">${error.message}</p>`;}
}
