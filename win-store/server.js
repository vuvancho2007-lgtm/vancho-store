/* ============================================================
   VANCHOPREMIUM STORE - All-in-one
   Chạy: node server.js   (không cần npm install)
   ============================================================ */
const http = require('http');
const fs   = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT        = process.env.PORT || 3000;
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || 'admin123';  // đổi khi deploy
const DATA_FILE   = path.join(__dirname, 'data.json');

/* ---------- 1. DATABASE (JSON file) ---------- */
let db = { products: [], keys: [], orders: [], nextProduct: 1, nextKey: 1, nextOrder: 1 };
if (fs.existsSync(DATA_FILE)) {
  try { db = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')); } catch (e) {}
}
function save() { fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2)); }

// Seed dữ liệu mẫu lần đầu
if (db.products.length === 0) {
  [
    ['Gói 1 Giờ', '1h', 10000],
    ['Gói 6 Giờ', '6h', 30000],
    ['Gói 12 Giờ', '12h', 50000],
    ['Gói 1 Ngày', '1d', 80000],
    ['Gói 1 Tuần', '1w', 300000],
    ['Gói 1 Tháng', '1m', 900000],
    ['Gói Vĩnh Viễn', 'forever', 2000000],
  ].forEach(([name, dur, price]) => {
    db.products.push({ id: db.nextProduct++, name, duration: dur, price, active: true });
  });
  db.products.forEach(p => {
    for (let i = 1; i <= 5; i++) {
      db.keys.push({
        id: db.nextKey++,
        product_id: p.id,
        code: 'DEMO-' + p.id + '-' + i + '-' + crypto.randomBytes(3).toString('hex').toUpperCase(),
        status: 'available',
        order_id: null,
      });
    }
  });
  save();
}

/* ---------- 2. HELPER ---------- */
function send(res, code, type, body) {
  res.writeHead(code, {
    'Content-Type': type,
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, x-admin-token',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  });
  res.end(body);
}
function json(res, code, obj) { send(res, code, 'application/json; charset=utf-8', JSON.stringify(obj)); }
function readBody(req) {
  return new Promise((resolve, reject) => {
    let b = '';
    req.on('data', c => b += c);
    req.on('end', () => resolve(b));
    req.on('error', reject);
  });
}
function url(req) {
  const u = new URL(req.url, 'http://x');
  return { path: u.pathname, query: Object.fromEntries(u.searchParams) };
}

/* ---------- 3. HTML TRANG KHÁCH ---------- */
const USER_HTML = `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>VanChoPremium - Mua Key</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:system-ui,Arial,sans-serif;background:#0f172a;color:#e5e7eb;padding:20px;min-height:100vh}
  .wrap{max-width:1000px;margin:0 auto}
  h1{color:#38bdf8;text-align:center;margin-bottom:6px;font-size:26px}
  .sub{text-align:center;color:#94a3b8;margin-bottom:24px;font-size:14px}
  .panel{background:#111827;border:1px solid #1f2937;border-radius:14px;padding:18px;margin-bottom:22px}
  label{font-size:14px;color:#cbd5e1;display:block;margin-bottom:6px}
  input{width:100%;padding:10px;border-radius:8px;border:1px solid #334155;background:#020617;color:#e5e7eb;font-size:14px}
  .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:14px}
  .card{background:#111827;border:1px solid #1f2937;border-radius:14px;padding:16px;text-align:center;transition:.2s}
  .card:hover{border-color:#38bdf8;transform:translateY(-3px)}
  .card h3{color:#38bdf8;margin-bottom:6px;font-size:16px}
  .price{font-size:18px;font-weight:bold;margin:6px 0;color:#facc15}
  .stock{font-size:12px;color:#94a3b8;margin-bottom:10px}
  .btn{background:#38bdf8;color:#020617;font-weight:bold;border:0;padding:10px;border-radius:10px;cursor:pointer;width:100%;font-size:14px}
  .btn:disabled{background:#475569;color:#94a3b8;cursor:not-allowed}
  .btn2{max-width:220px;margin-top:10px}
  .order-item{background:#020617;border:1px solid #1f2937;border-radius:10px;padding:12px;margin-bottom:10px;font-size:13px;line-height:1.6}
  .key{color:#22c55e;font-family:monospace;font-weight:bold;word-break:break-all}
  .badge-paid{color:#22c55e}
  .badge-pending{color:#facc15}
  h2{color:#38bdf8;font-size:18px;margin-bottom:12px}
  .empty{color:#64748b;font-size:13px}
</style>
</head>
<body>
<div class="wrap">
  <h1>VanChoPremium Store</h1>
  <p class="sub">Mua key tự động — thanh toán xong nhận key ngay</p>

  <div class="panel">
    <label>Email của bạn (dùng để nhận key)</label>
    <input id="email" type="email" placeholder="ban@example.com" />
  </div>

  <div class="panel">
    <h2>Chọn gói</h2>
    <div id="products" class="grid"></div>
  </div>

  <div class="panel">
    <h2>Đơn hàng của tôi</h2>
    <button class="btn btn2" onclick="loadOrders()">Xem lịch sử đơn</button>
    <div id="orders" style="margin-top:12px"></div>
  </div>
</div>

<script>
function api(url, opts) {
  opts = opts || {};
  opts.headers = { 'Content-Type': 'application/json' };
  return fetch(url, opts).then(function(r){ return r.json(); });
}
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g, function(c){
  return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
}); }

function loadProducts() {
  api('/api/products').then(function(list) {
    var html = '';
    list.forEach(function(p) {
      var dis = p.stock === 0 ? 'disabled' : '';
      var label = p.stock === 0 ? 'Hết key' : 'Mua ngay';
      html += '<div class="card">'
        + '<h3>' + esc(p.name) + '</h3>'
        + '<div class="price">' + p.price.toLocaleString('vi-VN') + ' đ</div>'
        + '<div class="stock">Còn ' + p.stock + ' key</div>'
        + '<button class="btn" ' + dis + ' onclick="buy(' + p.id + ')">' + label + '</button>'
        + '</div>';
    });
    document.getElementById('products').innerHTML = html;
  });
}

function buy(product_id) {
  var email = document.getElementById('email').value.trim();
  if (!email) { alert('Nhập email trước nhé'); return; }
  api('/api/orders', { method: 'POST', body: JSON.stringify({ email: email, product_id: product_id }) })
    .then(function(order) {
      if (order.error) { alert(order.error); return; }
      // Mô phỏng thanh toán - sau này thay bằng cổng thật
      return api('/api/orders/' + order.order_id + '/pay', { method: 'POST' });
    })
    .then(function(paid) {
      if (!paid) return;
      if (paid.error) { alert(paid.error); return; }
      alert('Thanh toán thành công!\\nKey của bạn: ' + paid.key_code);
      loadProducts();
      loadOrders();
    });
}

function loadOrders() {
  var email = document.getElementById('email').value.trim();
  if (!email) { alert('Nhập email trước nhé'); return; }
  api('/api/orders?email=' + encodeURIComponent(email)).then(function(list) {
    var box = document.getElementById('orders');
    if (!list.length) { box.innerHTML = '<div class="empty">Chưa có đơn hàng nào.</div>'; return; }
    var html = '';
    list.forEach(function(o) {
      var status = o.status === 'paid'
        ? '<span class="badge-paid">Đã thanh toán</span>'
        : '<span class="badge-pending">Chờ thanh toán</span>';
      html += '<div class="order-item">'
        + '<b>#' + o.id + '</b> — ' + esc(o.product_name) + ' — '
        + o.amount.toLocaleString('vi-VN') + ' đ — ' + status + '<br/>'
        + (o.key ? 'Key: <span class="key">' + esc(o.key) + '</span><br/>' : '')
        + '<small>' + esc(o.created_at) + '</small>'
        + '</div>';
    });
    box.innerHTML = html;
  });
}

loadProducts();
</script>
</body>
</html>`;

/* ---------- 4. HTML TRANG ADMIN ---------- */
const ADMIN_HTML = `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Admin - VanChoPremium</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:system-ui,Arial,sans-serif;background:#0f172a;color:#e5e7eb;padding:20px}
  .wrap{max-width:1100px;margin:0 auto}
  h1{color:#38bdf8;margin-bottom:20px}
  h2{color:#38bdf8;font-size:18px;margin:22px 0 10px}
  input,textarea{width:100%;padding:9px;border-radius:8px;border:1px solid #334155;background:#020617;color:#e5e7eb;font-size:14px;margin-bottom:8px}
  button{background:#38bdf8;color:#020617;font-weight:bold;border:0;padding:9px 16px;border-radius:8px;cursor:pointer;margin:4px 4px 4px 0;font-size:14px}
  table{width:100%;border-collapse:collapse;font-size:13px;margin-top:8px;background:#111827;border-radius:10px;overflow:hidden}
  th,td{border-bottom:1px solid #1f2937;padding:8px;text-align:left}
  th{background:#020617;color:#38bdf8}
  .key{font-family:monospace;color:#22c55e}
  .panel{background:#111827;border:1px solid #1f2937;border-radius:12px;padding:16px;margin-bottom:16px}
</style>
</head>
<body>
<div class="wrap">
  <h1>Admin - VanChoPremium Store</h1>

  <div class="panel">
    <h2>1. Token admin</h2>
    <input id="token" placeholder="Nhập ADMIN_TOKEN" value="admin123" />
  </div>

  <div class="panel">
    <h2>2. Nhập key mới vào kho</h2>
    <input id="pid" type="number" placeholder="Product ID (1..7)" />
    <textarea id="keys" rows="4" placeholder="Mỗi dòng 1 key"></textarea>
    <button onclick="addKeys()">Nhập key</button>
  </div>

  <div class="panel">
    <h2>3. Kho key</h2>
    <button onclick="loadKeys()">Tải kho key</button>
    <div id="keysBox"></div>
  </div>

  <div class="panel">
    <h2>4. Đơn hàng</h2>
    <button onclick="loadOrders()">Tải đơn hàng</button>
    <div id="ordersBox"></div>
  </div>
</div>

<script>
function h() { return { 'Content-Type': 'application/json', 'x-admin-token': document.getElementById('token').value }; }
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g, function(c){
  return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
}); }

function addKeys() {
  var product_id = Number(document.getElementById('pid').value);
  var keys = document.getElementById('keys').value.split('\\n').map(function(s){return s.trim();}).filter(Boolean);
  fetch('/api/admin/keys', { method: 'POST', headers: h(), body: JSON.stringify({ product_id: product_id, keys: keys }) })
    .then(function(r){ return r.json(); })
    .then(function(r){
      alert(r.error ? r.error : 'Đã thêm ' + r.inserted + ' key');
    });
}

function loadKeys() {
  fetch('/api/admin/keys', { headers: h() }).then(function(r){ return r.json(); }).then(function(r){
    if (r.error) { alert(r.error); return; }
    var html = '<table><tr><th>ID</th><th>Sản phẩm</th><th>Key</th><th>Trạng thái</th><th>Order</th></tr>';
    r.forEach(function(k){
      html += '<tr><td>' + k.id + '</td><td>' + esc(k.product_name) + '</td><td class="key">' + esc(k.code) + '</td><td>' + k.status + '</td><td>' + (k.order_id || '') + '</td></tr>';
    });
    html += '</table>';
    document.getElementById('keysBox').innerHTML = html;
  });
}

function loadOrders() {
  fetch('/api/admin/orders', { headers: h() }).then(function(r){ return r.json(); }).then(function(r){
    if (r.error) { alert(r.error); return; }
    var html = '<table><tr><th>ID</th><th>Email</th><th>Sản phẩm</th><th>Tiền</th><th>Trạng thái</th><th>Key</th></tr>';
    r.forEach(function(o){
      html += '<tr><td>' + o.id + '</td><td>' + esc(o.email) + '</td><td>' + esc(o.product_name) + '</td><td>' + o.amount + '</td><td>' + o.status + '</td><td class="key">' + esc(o.key || '') + '</td></tr>';
    });
    html += '</table>';
    document.getElementById('ordersBox').innerHTML = html;
  });
}
</script>
</body>
</html>`;

/* ---------- 5. ROUTER ---------- */
const server = http.createServer(async (req, res) => {
  const { path: p, query } = url(req);
  const m = req.method;

  if (m === 'OPTIONS') return send(res, 204, 'text/plain', '');

  // ---- API công khai ----
  if (p === '/api/products' && m === 'GET') {
    return json(res, 200, db.products.filter(x => x.active).map(x => ({
      id: x.id, name: x.name, duration: x.duration, price: x.price,
      stock: db.keys.filter(k => k.product_id === x.id && k.status === 'available').length,
    })));
  }

  if (p === '/api/orders' && m === 'POST') {
    let body = {};
    try { body = JSON.parse(await readBody(req) || '{}'); } catch (e) {}
    const email = (body.email || '').trim();
    const pid   = Number(body.product_id);
    if (!email || !pid) return json(res, 400, { error: 'Thiếu email hoặc product_id' });

    const prod = db.products.find(x => x.id === pid && x.active);
    if (!prod) return json(res, 404, { error: 'Sản phẩm không tồn tại' });

    const stock = db.keys.filter(k => k.product_id === pid && k.status === 'available').length;
    if (stock === 0) return json(res, 400, { error: 'Hết key' });

    const order = {
      id: db.nextOrder++, email, product_id: pid, amount: prod.price,
      status: 'pending', key: null, created_at: new Date().toISOString(),
    };
    db.orders.push(order); save();
    return json(res, 200, { order_id: order.id, amount: order.amount, status: 'pending' });
  }

  const payMatch = p.match(/^\/api\/orders\/(\d+)\/pay$/);
  if (payMatch && m === 'POST') {
    const id = Number(payMatch[1]);
    const order = db.orders.find(o => o.id === id);
    if (!order) return json(res, 404, { error: 'Đơn không tồn tại' });
    if (order.status !== 'pending') return json(res, 400, { error: 'Đơn đã xử lý' });

    const key = db.keys.find(k => k.product_id === order.product_id && k.status === 'available');
    if (!key) return json(res, 400, { error: 'Hết key' });

    key.status = 'sold'; key.order_id = id;
    order.status = 'paid'; order.key = key.code;
    save();
    return json(res, 200, { status: 'paid', key_code: key.code });
  }

  if (p === '/api/orders' && m === 'GET') {
    const email = query.email;
    if (!email) return json(res, 400, { error: 'Thiếu email' });
    const list = db.orders
      .filter(o => o.email === email)
      .sort((a, b) => b.id - a.id)
      .map(o => {
        const prod = db.products.find(x => x.id === o.product_id);
        return { ...o, product_name: prod ? prod.name : '' };
      });
    return json(res, 200, list);
  }

  // ---- API admin ----
  if (p.startsWith('/api/admin/')) {
    if (req.headers['x-admin-token'] !== ADMIN_TOKEN) return json(res, 401, { error: 'Sai token admin' });

    if (p === '/api/admin/keys' && m === 'GET') {
      return json(res, 200, db.keys.slice().sort((a, b) => b.id - a.id).slice(0, 500).map(k => {
        const prod = db.products.find(x => x.id === k.product_id);
        return { ...k, product_name: prod ? prod.name : '' };
      }));
    }

    if (p === '/api/admin/keys' && m === 'POST') {
      let body = {};
      try { body = JSON.parse(await readBody(req) || '{}'); } catch (e) {}
      const pid  = Number(body.product_id);
      const keys = Array.isArray(body.keys) ? body.keys : [];
      if (!pid || !keys.length) return json(res, 400, { error: 'Sai dữ liệu' });
      let inserted = 0;
      keys.forEach(c => {
        c = String(c).trim();
        if (!c) return;
        if (db.keys.some(k => k.code === c)) return;
        db.keys.push({ id: db.nextKey++, product_id: pid, code: c, status: 'available', order_id: null });
        inserted++;
      });
      save();
      return json(res, 200, { inserted });
    }

    if (p === '/api/admin/orders' && m === 'GET') {
      return json(res, 200, db.orders.slice().sort((a, b) => b.id - a.id).slice(0, 500).map(o => {
        const prod = db.products.find(x => x.id === o.product_id);
        return { ...o, product_name: prod ? prod.name : '' };
      }));
    }

    return json(res, 404, { error: 'Không tìm thấy' });
  }

  // ---- Trang HTML ----
  if (p === '/' || p === '/index.html') return send(res, 200, 'text/html; charset=utf-8', USER_HTML);
  if (p === '/admin')                   return send(res, 200, 'text/html; charset=utf-8', ADMIN_HTML);

  send(res, 404, 'text/plain', 'Not found');
});

server.listen(PORT, () => {
  console.log('==================================================');
  console.log('  VanChoPremium Store đã chạy!');
  console.log('  Khách:  http://localhost:' + PORT);
  console.log('  Admin:  http://localhost:' + PORT + '/admin');
  console.log('  Token:  ' + ADMIN_TOKEN);
  console.log('==================================================');
});