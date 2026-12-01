/* ============================================================
   VANCHOPREMIUM STORE - Giao diện chuẩn E-commerce & Thanh toán
   ============================================================ */
const http = require('http');
const fs   = require('fs');
const path = require('path');
const crypto = require('crypto');
const querystring = require('querystring');

const PORT        = process.env.PORT || 3000;
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || 'admin123';
const DATA_FILE   = path.join(__dirname, 'data.json');

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
const REDIRECT_URI = 'https://vancho-store.onrender.com/auth/google/callback';

/* ---------- 1. DATABASE ---------- */
let db = { products: [], keys: [], orders: [], nextProduct: 1, nextKey: 1, nextOrder: 1 };
if (fs.existsSync(DATA_FILE)) {
  try { db = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')); } catch (e) {}
}
function save() { fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2)); }

// Cập nhật lại sản phẩm mẫu có ảnh và các gói
if (db.products.length === 0 || db.products[0].name === 'Windows 10 Pro') {
  db.products = [];
  db.keys = [];
  db.nextProduct = 1; db.nextKey = 1;

  const sampleProducts = [
    { name: 'Windows 10 Pro', img: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/55/Windows_logo_-_2021.svg/200px-Windows_logo_-_2021.svg.png', variants: [{name: '1 Năm', price: 150000}, {name: 'Vĩnh Viễn', price: 250000}] },
    { name: 'Windows 11 Pro', img: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/55/Windows_logo_-_2021.svg/200px-Windows_logo_-_2021.svg.png', variants: [{name: '1 Năm', price: 180000}, {name: 'Vĩnh Viễn', price: 300000}] },
    { name: 'Office 2021 Pro', img: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8d/Microsoft_Office_Logo_%282019%E2%80%93present%29.svg/200px-Microsoft_Office_Logo_%282019%E2%80%93present%29.svg.png', variants: [{name: 'Vĩnh Viễn', price: 350000}] }
  ];

  sampleProducts.forEach(p => {
    db.products.push({ id: db.nextProduct++, name: p.name, img: p.img, variants: p.variants, active: true });
    for (let i = 1; i <= 10; i++) {
      db.keys.push({ id: db.nextKey++, product_id: db.nextProduct - 1, code: 'DEMO-KEY-' + crypto.randomBytes(4).toString('hex').toUpperCase(), status: 'available', order_id: null });
    }
  });
  save();
}

/* ---------- 2. HELPER ---------- */
function send(res, code, type, body) {
  res.writeHead(code, { 'Content-Type': type, 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type, x-admin-token', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS' });
  res.end(body);
}
function json(res, code, obj) { send(res, code, 'application/json; charset=utf-8', JSON.stringify(obj)); }
function readBody(req) { return new Promise((resolve, reject) => { let b = ''; req.on('data', c => b += c); req.on('end', () => resolve(b)); req.on('error', reject); }); }
function url(req) { const u = new URL(req.url, 'http://x'); return { path: u.pathname, query: Object.fromEntries(u.searchParams) }; }

/* ---------- 3. HTML TRANG KHÁCH ---------- */
const USER_HTML = `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>VanChoPremium - Key Bản Quyền</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:system-ui,Arial,sans-serif;background:#0b1120;color:#e5e7eb;min-height:100vh}
  a{text-decoration:none;color:inherit}
  .top-bar { background:#020617; padding:8px 20px; display:flex; justify-content:space-between; font-size:13px; color:#94a3b8; border-bottom:1px solid #1e293b; }
  .header { background:#0f172a; padding:15px 20px; display:flex; justify-content:space-between; align-items:center; border-bottom:2px solid #1e293b; }
  .logo { font-size:24px; font-weight:bold; color:#38bdf8; }
  .search-box { display:flex; flex:1; max-width:500px; margin:0 20px; }
  .search-box input { width:100%; padding:10px; border:none; border-radius:4px 0 0 4px; background:#1e293b; color:white; outline:none;}
  .search-box button { padding:10px 20px; background:#38bdf8; border:none; border-radius:0 4px 4px 0; cursor:pointer; font-weight:bold; color:#020617;}
  .auth-area { display:flex; align-items:center; gap:15px; }
  .btn-login { background:#1e293b; color:#38bdf8; border:1px solid #38bdf8; padding:8px 15px; border-radius:6px; cursor:pointer; font-weight:bold; display:flex; align-items:center; gap:8px;}
  .btn-login:hover { background:#38bdf8; color:#020617; }
  .navbar { background:#1e293b; display:flex; justify-content:space-between; align-items:center; padding:0 20px; }
  .nav-links a { padding:12px 15px; display:inline-block; font-weight:bold; font-size:14px; }
  .nav-links a:hover, .nav-links a.active { background:#38bdf8; color:#020617; }
  .contact-info { display:flex; gap:20px; font-size:13px; color:#cbd5e1; }
  .container { max-width:1200px; margin:30px auto; padding:0 20px; }
  .section-title { font-size:22px; color:#38bdf8; margin-bottom:20px; border-left:4px solid #38bdf8; padding-left:10px; }
  
  /* Product Grid */
  .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:20px}
  .card{background:#111827;border:1px solid #1f2937;border-radius:12px;padding:15px;transition:.2s; cursor:pointer; display:flex; flex-direction:column;}
  .card:hover{border-color:#38bdf8;transform:translateY(-3px);box-shadow: 0 5px 15px rgba(56,189,248,0.2)}
  .card img{width:100%;height:140px;object-fit:contain;background:#1e293b;border-radius:8px;margin-bottom:15px}
  .card h3{color:#f8fafc;margin-bottom:10px;font-size:16px}
  .price{font-size:18px;font-weight:bold;margin-bottom:10px;color:#facc15}
  .stock{font-size:13px;color:#94a3b8;margin-bottom:15px}
  .btn{background:#38bdf8;color:#020617;font-weight:bold;border:0;padding:12px;border-radius:8px;cursor:pointer;width:100%;font-size:15px; transition:0.2s; margin-top:auto;}
  .btn:hover{background:#0ea5e9}
  .btn:disabled{background:#475569;color:#94a3b8;cursor:not-allowed}

  /* Modal Thanh Toán */
  .modal { display:none; position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.8); z-index:1000; justify-content:center; align-items:center; }
  .modal-content { background:#111827; padding:30px; border-radius:12px; width:90%; max-width:450px; border:1px solid #38bdf8; text-align:center; position:relative;}
  .close-btn { position:absolute; top:15px; right:20px; font-size:24px; cursor:pointer; color:#94a3b8; }
  .close-btn:hover { color:#ef4444; }
  .modal h3 { color:#38bdf8; margin-bottom:15px; font-size:22px;}
  .payment-info { background:#1e293b; padding:15px; border-radius:8px; text-align:left; margin:15px 0; border: 1px solid #334155;}
  .payment-info p { margin-bottom:8px; font-size:15px;}
  .payment-info b { color:#facc15; }
  .key-display { background:#064e3b; color:#22c55e; padding:15px; border-radius:8px; font-size:20px; font-family:monospace; font-weight:bold; margin:15px 0; border: 1px dashed #22c55e; word-break:break-all;}
  
  .zalo-float { position: fixed; bottom: 30px; right: 30px; background: #0068FF; color: white; width: 60px; height: 60px; border-radius: 50%; display: flex; justify-content: center; align-items: center; font-weight: bold; box-shadow: 0 4px 10px rgba(0,0,0,0.3); z-index: 1000; }
  .footer { background:#020617; text-align:center; padding:30px; margin-top:50px; border-top:1px solid #1e293b; color:#94a3b8; font-size:14px;}
</style>
</head>
<body>
  <div class="top-bar"><div>Chính sách | FAQ | Liên Hệ</div><div>Tiếng Việt | VND</div></div>
  <header class="header">
    <div class="logo">VANCHO PREMIUM</div>
    <div class="search-box"><input type="text" placeholder="Tìm kiếm sản phẩm..." /><button>🔍</button></div>
    <div id="auth-area" class="auth-area"></div>
  </header>
  <nav class="navbar">
    <div class="nav-links"><a href="#" class="active">Sản phẩm</a><a href="#">Nạp tiền</a><a href="#">Đơn hàng</a></div>
    <div class="contact-info"><span>📞 Hotline/Zalo: 0383861615</span><span>✉️ vuvancho2007@gmail.com</span></div>
  </nav>

  <div class="container">
    <h2 class="section-title">Tất Cả Sản Phẩm</h2>
    <div id="products" class="grid"></div>

    <h2 class="section-title" style="margin-top:40px;">Đơn Hàng Của Tôi</h2>
    <div id="orders" style="color:#94a3b8">Vui lòng đăng nhập để xem đơn hàng.</div>
  </div>

  <!-- MODAL THANH TOÁN -->
  <div id="paymentModal" class="modal">
    <div class="modal-content">
      <span class="close-btn" onclick="closeModal()">&times;</span>
      <div id="modalBody"></div>
    </div>
  </div>

  <footer class="footer">
    <p><b>VANCHO PREMIUM STORE</b></p>
    <p>Hotline/Zalo: 0383861615 | Email: vuvancho2007@gmail.com</p>
  </footer>
  <a href="https://zalo.me/0383861615" target="_blank" class="zalo-float">Zalo</a>

<script>
let currentUserEmail = localStorage.getItem('user_email') || null;
const urlParams = new URLSearchParams(window.location.search);
if (urlParams.has('login_email')) {
  currentUserEmail = urlParams.get('login_email');
  localStorage.setItem('user_email', currentUserEmail);
  window.history.replaceState({}, document.title, "/");
}
function api(url, opts) { opts = opts || {}; opts.headers = { 'Content-Type': 'application/json' }; return fetch(url, opts).then(r => r.json()); }
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

function logout() { currentUserEmail = null; localStorage.removeItem('user_email'); updateAuthUI(); document.getElementById('orders').innerHTML = 'Vui lòng đăng nhập để xem đơn hàng.'; }
function updateAuthUI() {
  const authArea = document.getElementById('auth-area');
  if (currentUserEmail) {
    authArea.innerHTML = '<span>👋 <b>' + esc(currentUserEmail) + '</b></span> <button class="btn-login" onclick="logout()" style="border-color:#ef4444; color:#ef4444; margin-left:10px;">Đăng xuất</button>';
  } else {
    authArea.innerHTML = '<a href="/auth/google" class="btn-login"><img src="https://upload.wikimedia.org/wikipedia/commons/5/53/Google_%22G%22_Logo.svg" width="16"> Đăng nhập Gmail</a>';
  }
}

function loadProducts() {
  api('/api/products').then(list => {
    let html = '';
    list.forEach(p => {
      let minPrice = Math.min(...p.variants.map(v => v.price));
      html += '<div class="card" onclick="buy(' + p.id + ')">'
        + '<img src="' + p.img + '" alt="' + esc(p.name) + '">'
        + '<h3>' + esc(p.name) + '</h3>'
        + '<div class="price">Từ ' + minPrice.toLocaleString('vi-VN') + ' đ</div>'
        + '<div class="stock">Còn ' + p.stock + ' key</div>'
        + '<button class="btn" ' + (p.stock === 0 ? 'disabled' : '') + '>' + (p.stock === 0 ? 'Hết hàng' : 'Mua ngay') + '</button>'
        + '</div>';
    });
    document.getElementById('products').innerHTML = html;
  });
}

function closeModal() { document.getElementById('paymentModal').style.display = 'none'; }

function buy(product_id) {
  if (!currentUserEmail) { alert('Vui lòng đăng nhập bằng Gmail trước khi mua hàng!'); return; }
  
  // Tạo đơn hàng
  api('/api/orders', { method: 'POST', body: JSON.stringify({ email: currentUserEmail, product_id: product_id }) })
    .then(order => {
      if (order.error) { alert(order.error); return; }
      
      // Hiển thị Modal thanh toán
      const modalBody = document.getElementById('modalBody');
      modalBody.innerHTML = \`
        <h3>Thanh Toán Đơn Hàng #\${order.order_id}</h3>
        <p style="color:#cbd5e1">Vui lòng chuyển khoản số tiền: <b style="color:#facc15; font-size:18px">\${order.amount.toLocaleString('vi-VN')} đ</b></p>
        <div class="payment-info">
          <p>Ngân hàng: <b>Vietcombank</b></p>
          <p>Số tài khoản: <b>0123456789</b></p>
          <p>Chủ tài khoản: <b>VU VAN CHO</b></p>
          <p>Nội dung CK: <b>NAP \${order.order_id}</b></p>
        </div>
        <p style="font-size:13px; color:#94a3b8; margin-bottom:15px;">(Hệ thống đang ở chế độ Demo. Bấm xác nhận bên dưới để nhận key ngay)</p>
        <button class="btn" onclick="confirmPayment(\${order.order_id})">Tôi Đã Chuyển Khoản</button>
      \`;
      document.getElementById('paymentModal').style.display = 'flex';
    });
}

function confirmPayment(order_id) {
  const modalBody = document.getElementById('modalBody');
  modalBody.innerHTML = '<h3 style="color:#facc15">Đang kiểm tra giao dịch...</h3><p>Vui lòng chờ...</p>';
  
  // Giả lập thời gian chờ xử lý 1.5 giây
  setTimeout(() => {
    api('/api/orders/' + order_id + '/pay', { method: 'POST' }).then(paid => {
      if (paid.error) { alert(paid.error); return; }
      modalBody.innerHTML = \`
        <h3 style="color:#22c55e">Thanh Toán Thành Công!</h3>
        <p>Key của bạn đã sẵn sàng:</p>
        <div class="key-display">\${paid.key_code}</div>
        <button class="btn" onclick="closeModal(); loadProducts(); loadOrders();">Đóng</button>
      \`;
    });
  }, 1500);
}

function loadOrders() {
  if (!currentUserEmail) return;
  api('/api/orders?email=' + encodeURIComponent(currentUserEmail)).then(list => {
    let box = document.getElementById('orders');
    if (!list.length) { box.innerHTML = '<div>Chưa có đơn hàng nào.</div>'; return; }
    let html = '';
    list.forEach(o => {
      let status = o.status === 'paid' ? '<span style="color:#22c55e;font-weight:bold">Đã thanh toán</span>' : '<span style="color:#facc15;font-weight:bold">Chờ thanh toán</span>';
      html += '<div style="background:#1e293b;border:1px solid #334155;border-radius:10px;padding:15px;margin-bottom:10px;font-size:14px;line-height:1.6">'
        + '<b>#' + o.id + '</b> — ' + esc(o.product_name) + ' — ' + o.amount.toLocaleString('vi-VN') + ' đ — ' + status + '<br/>'
        + (o.key ? 'Key: <span style="color:#22c55e;font-family:monospace;font-weight:bold">' + esc(o.key) + '</span><br/>' : '')
        + '<small>' + esc(o.created_at) + '</small></div>';
    });
    box.innerHTML = html;
  });
}

updateAuthUI(); loadProducts(); if(currentUserEmail) loadOrders();
</script>
</body>
</html>`;

/* ---------- 4. HTML TRANG ADMIN (Giữ nguyên) ---------- */
const ADMIN_HTML = `<!DOCTYPE html>
<html lang="vi"><head><meta charset="UTF-8" /><title>Admin</title>
<style>*{box-sizing:border-box;margin:0;padding:0}body{font-family:system-ui;background:#0f172a;color:#e5e7eb;padding:20px}.wrap{max-width:1100px;margin:0 auto}h1{color:#38bdf8;margin-bottom:20px}h2{color:#38bdf8;font-size:18px;margin:22px 0 10px}input,textarea{width:100%;padding:9px;border-radius:8px;border:1px solid #334155;background:#020617;color:#e5e7eb;font-size:14px;margin-bottom:8px}button{background:#38bdf8;color:#020617;font-weight:bold;border:0;padding:9px 16px;border-radius:8px;cursor:pointer;margin:4px}table{width:100%;border-collapse:collapse;font-size:13px;margin-top:8px;background:#111827;border-radius:10px;overflow:hidden}th,td{border-bottom:1px solid #1f2937;padding:8px;text-align:left}th{background:#020617;color:#38bdf8}.key{font-family:monospace;color:#22c55e}.panel{background:#111827;border:1px solid #1f2937;border-radius:12px;padding:16px;margin-bottom:16px}</style>
</head><body><div class="wrap"><h1>Admin - VanChoPremium Store</h1>
<div class="panel"><h2>1. Token admin</h2><input id="token" value="admin123" /></div>
<div class="panel"><h2>2. Nhập key mới vào kho</h2><input id="pid" type="number" placeholder="Product ID (1: Win 10, 2: Win 11, 3: Office)" /><textarea id="keys" rows="4" placeholder="Mỗi dòng 1 key"></textarea><button onclick="addKeys()">Nhập key</button></div>
<div class="panel"><h2>3. Kho key</h2><button onclick="loadKeys()">Tải kho key</button><div id="keysBox"></div></div>
<div class="panel"><h2>4. Đơn hàng</h2><button onclick="loadOrders()">Tải đơn hàng</button><div id="ordersBox"></div></div>
</div><script>
function h(){return{'Content-Type':'application/json','x-admin-token':document.getElementById('token').value}}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function addKeys(){var p=Number(document.getElementById('pid').value);var k=document.getElementById('keys').value.split('\\n').map(s=>s.trim()).filter(Boolean);fetch('/api/admin/keys',{method:'POST',headers:h(),body:JSON.stringify({product_id:p,keys:k})}).then(r=>r.json()).then(r=>alert(r.error?r.error:'Đã thêm '+r.inserted+' key'))}
function loadKeys(){fetch('/api/admin/keys',{headers:h()}).then(r=>r.json()).then(r=>{if(r.error)return alert(r.error);var html='<table><tr><th>ID</th><th>Sản phẩm</th><th>Key</th><th>Trạng thái</th><th>Order</th></tr>';r.forEach(k=>{html+='<tr><td>'+k.id+'</td><td>'+esc(k.product_name)+'</td><td class="key">'+esc(k.code)+'</td><td>'+k.status+'</td><td>'+(k.order_id||'')+'</td></tr>'});html+='</table>';document.getElementById('keysBox').innerHTML=html})}
function loadOrders(){fetch('/api/admin/orders',{headers:h()}).then(r=>r.json()).then(r=>{if(r.error)return alert(r.error);var html='<table><tr><th>ID</th><th>Email</th><th>Sản phẩm</th><th>Tiền</th><th>Trạng thái</th><th>Key</th></tr>';r.forEach(o=>{html+='<tr><td>'+o.id+'</td><td>'+esc(o.email)+'</td><td>'+esc(o.product_name)+'</td><td>'+o.amount+'</td><td>'+o.status+'</td><td class="key">'+esc(o.key||'')+'</td></tr>'});html+='</table>';document.getElementById('ordersBox').innerHTML=html})}
</script></body></html>`;

/* ---------- 5. ROUTER ---------- */
const server = http.createServer(async (req, res) => {
  const { path: p, query } = url(req);
  const m = req.method;
  if (m === 'OPTIONS') return send(res, 204, 'text/plain', '');

  // XỬ LÝ ĐĂNG NHẬP GOOGLE
  if (p === '/auth/google') {
    const authUrl = 'https://accounts.google.com/o/oauth2/v2/auth?' + querystring.stringify({
      client_id: GOOGLE_CLIENT_ID, redirect_uri: REDIRECT_URI, response_type: 'code', scope: 'email profile', access_type: 'online',
    });
    res.writeHead(302, { Location: authUrl }); return res.end();
  }
  if (p === '/auth/google/callback') {
    const code = query.code;
    if (!code) return send(res, 400, 'text/plain', 'Không có mã xác thực.');
    try {
      const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: querystring.stringify({ code, client_id: GOOGLE_CLIENT_ID, client_secret: GOOGLE_CLIENT_SECRET, redirect_uri: REDIRECT_URI, grant_type: 'authorization_code' }),
      });
      const tokenData = await tokenRes.json();
      if (tokenData.error) throw new Error(tokenData.error_description || 'Lỗi token');
      const userRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', { headers: { Authorization: 'Bearer ' + tokenData.access_token } });
      const userData = await userRes.json();
      res.writeHead(302, { Location: '/?login_email=' + encodeURIComponent(userData.email) }); return res.end();
    } catch (error) { return send(res, 500, 'text/plain', 'Lỗi: ' + error.message); }
  }

  // API
  if (p === '/api/products' && m === 'GET') {
    return json(res, 200, db.products.filter(x => x.active).map(x => ({
      id: x.id, name: x.name, img: x.img, variants: x.variants,
      stock: db.keys.filter(k => k.product_id === x.id && k.status === 'available').length
    })));
  }
  
  if (p === '/api/orders' && m === 'POST') {
    let body = {}; try { body = JSON.parse(await readBody(req) || '{}'); } catch (e) {}
    const email = (body.email || '').trim(); const pid = Number(body.product_id);
    if (!email || !pid) return json(res, 400, { error: 'Thiếu email hoặc product_id' });
    const prod = db.products.find(x => x.id === pid && x.active);
    if (!prod) return json(res, 404, { error: 'Sản phẩm không tồn tại' });
    if (db.keys.filter(k => k.product_id === pid && k.status === 'available').length === 0) return json(res, 400, { error: 'Hết key' });
    
    // Lấy giá của gói rẻ nhất làm giá mặc định (vì ở đây mình làm gọn, 1 sản phẩm tính 1 giá)
    const price = prod.variants[0].price;
    
    const order = { id: db.nextOrder++, email, product_id: pid, amount: price, status: 'pending', key: null, created_at: new Date().toISOString() };
    db.orders.push(order); save(); return json(res, 200, { order_id: order.id, amount: order.amount, status: 'pending' });
  }
  
  const payMatch = p.match(/^\/api\/orders\/(\d+)\/pay$/);
  if (payMatch && m === 'POST') {
    const id = Number(payMatch[1]); const order = db.orders.find(o => o.id === id);
    if (!order || order.status !== 'pending') return json(res, 400, { error: 'Đơn không hợp lệ' });
    const key = db.keys.find(k => k.product_id === order.product_id && k.status === 'available');
    if (!key) return json(res, 400, { error: 'Hết key' });
    key.status = 'sold'; key.order_id = id; order.status = 'paid'; order.key = key.code; save();
    return json(res, 200, { status: 'paid', key_code: key.code });
  }
  
  if (p === '/api/orders' && m === 'GET') {
    const email = query.email; if (!email) return json(res, 400, { error: 'Thiếu email' });
    return json(res, 200, db.orders.filter(o => o.email === email).sort((a, b) => b.id - a.id).map(o => { const prod = db.products.find(x => x.id === o.product_id); return { ...o, product_name: prod ? prod.name : '' }; }));
  }
  
  if (p.startsWith('/api/admin/')) {
    if (req.headers['x-admin-token'] !== ADMIN_TOKEN) return json(res, 401, { error: 'Sai token admin' });
    if (p === '/api/admin/keys' && m === 'GET') return json(res, 200, db.keys.slice().sort((a, b) => b.id - a.id).slice(0, 500).map(k => { const prod = db.products.find(x => x.id === k.product_id); return { ...k, product_name: prod ? prod.name : '' }; }));
    if (p === '/api/admin/keys' && m === 'POST') {
      let body = {}; try { body = JSON.parse(await readBody(req) || '{}'); } catch (e) {}
      const pid = Number(body.product_id); const keys = Array.isArray(body.keys) ? body.keys : [];
      if (!pid || !keys.length) return json(res, 400, { error: 'Sai dữ liệu' });
      let inserted = 0; keys.forEach(c => { c = String(c).trim(); if (!c || db.keys.some(k => k.code === c)) return; db.keys.push({ id: db.nextKey++, product_id: pid, code: c, status: 'available', order_id: null }); inserted++; });
      save(); return json(res, 200, { inserted });
    }
    if (p === '/api/admin/orders' && m === 'GET') return json(res, 200, db.orders.slice().sort((a, b) => b.id - a.id).slice(0, 500).map(o => { const prod = db.products.find(x => x.id === o.product_id); return { ...o, product_name: prod ? prod.name : '' }; }));
    return json(res, 404, { error: 'Không tìm thấy' });
  }

  if (p === '/' || p === '/index.html') return send(res, 200, 'text/html; charset=utf-8', USER_HTML);
  if (p === '/admin') return send(res, 200, 'text/html; charset=utf-8', ADMIN_HTML);
  send(res, 404, 'text/plain', 'Not found');
});

server.listen(PORT, () => { console.log('VanChoPremium Store đã chạy!'); });
