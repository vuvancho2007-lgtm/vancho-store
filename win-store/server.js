/* ============================================================
   VANCHOPREMIUM STORE - CLEAN & FIXED VERSION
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

// --- KHỞI TẠO DATABASE ---
let db = { products: [], keys: [], orders: [], nextProduct: 1, nextKey: 1, nextOrder: 1 };
if (fs.existsSync(DATA_FILE)) {
  try { 
    const parsed = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    if (parsed && typeof parsed === 'object') db = { ...db, ...parsed };
  } catch (e) { console.log("File data.json loi, tao moi."); }
}
function save() { fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2)); }

if (!Array.isArray(db.products) || db.products.length === 0 || !db.products[0].variants) {
  db.products = []; db.keys = []; db.orders = []; db.nextProduct = 1; db.nextKey = 1;
  const sampleProducts = [
    { name: 'Windows 10 Pro', img: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/55/Windows_logo_-_2021.svg/200px-Windows_logo_-_2021.svg.png', desc: 'Hệ điều hành Windows 10 Professional bản quyền vĩnh viễn.', variants: [{name: '1 Tháng', price: 50000}, {name: '1 Năm', price: 150000}, {name: 'Vĩnh Viễn', price: 250000}] },
    { name: 'Windows 11 Pro', img: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/55/Windows_logo_-_2021.svg/200px-Windows_logo_-_2021.svg.png', desc: 'Giao diện mới, hiệu năng vượt trội, kích hoạt trực tuyến 100%.', variants: [{name: '1 Năm', price: 180000}, {name: 'Vĩnh Viễn', price: 300000}] },
    { name: 'Office 2021 Pro', img: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8d/Microsoft_Office_Logo_%282019%E2%80%93present%29.svg/200px-Microsoft_Office_Logo_%282019%E2%80%93present%29.svg.png', desc: 'Bộ công cụ văn phòng Word, Excel, PowerPoint bản quyền.', variants: [{name: 'Vĩnh Viễn', price: 350000}] }
  ];
  sampleProducts.forEach(p => {
    db.products.push({ id: db.nextProduct++, name: p.name, img: p.img, desc: p.desc, variants: p.variants, active: true, sold: Math.floor(Math.random() * 500) + 10, rating: 5.0 });
    for (let i = 1; i <= 20; i++) {
      db.keys.push({ id: db.nextKey++, product_id: db.nextProduct - 1, code: 'KEY-' + crypto.randomBytes(4).toString('hex').toUpperCase(), status: 'available', order_id: null });
    }
  });
  save();
}

function send(res, code, type, body) { res.writeHead(code, { 'Content-Type': type, 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type, x-admin-token' }); res.end(body); }
function json(res, code, obj) { send(res, code, 'application/json; charset=utf-8', JSON.stringify(obj)); }
function readBody(req) { return new Promise((resolve, reject) => { let b = ''; req.on('data', c => b += c); req.on('end', () => resolve(b)); }); }
function url(req) { const u = new URL(req.url, 'http://x'); return { path: u.pathname, query: Object.fromEntries(u.searchParams) }; }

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
  .top-bar { background:#38bdf8; padding:8px 20px; display:flex; justify-content:space-between; font-size:13px; color:#0f172a; font-weight:500; }
  .header { background:#0f172a; padding:15px 20px; display:flex; justify-content:space-between; align-items:center; border-bottom:2px solid #1e293b; }
  .logo { font-size:24px; font-weight:bold; color:#38bdf8; cursor:pointer;}
  .search-box { display:flex; flex:1; max-width:500px; margin:0 20px; }
  .search-box input { width:100%; padding:10px; border:none; border-radius:4px 0 0 4px; background:#1e293b; color:white; outline:none;}
  .search-box button { padding:10px 20px; background:#38bdf8; border:none; border-radius:0 4px 4px 0; cursor:pointer; font-weight:bold; color:#020617;}
  .auth-area { display:flex; align-items:center; gap:10px; }
  .btn-login { background:transparent; color:#38bdf8; border:1px solid #38bdf8; padding:8px 15px; border-radius:6px; cursor:pointer; font-weight:bold; display:flex; align-items:center; gap:8px;}
  .btn-login:hover { background:#1e293b; }
  .user-widget { display:flex; align-items:center; gap:10px; cursor:pointer; padding:5px 10px; border-radius:8px; transition:0.2s;}
  .user-widget:hover { background:#1e293b; }
  .avatar { width:36px; height:36px; background:#38bdf8; color:#020617; border-radius:50%; display:flex; justify-content:center; align-items:center; font-weight:bold; font-size:16px; }
  .user-details { font-size:13px; line-height:1.2;}
  .user-details b { display:block; color:#f8fafc; }
  .user-details span { color:#22c55e; font-weight:bold; }
  .navbar { background:#1e293b; display:flex; justify-content:space-between; align-items:center; padding:0 20px; }
  .nav-links { display:flex; gap:5px; }
  .nav-links a { padding:15px; font-weight:bold; font-size:14px; cursor:pointer;}
  .nav-links a:hover, .nav-links a.active { color:#38bdf8; border-bottom:2px solid #38bdf8;}
  .container { max-width:1200px; margin:30px auto; padding:0 20px; }
  .section-title { font-size:20px; color:#f8fafc; margin-bottom:20px; }
  .section-title::before { content:'|'; color:#38bdf8; margin-right:8px; font-weight:bold; }
  .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:20px}
  .card{background:#111827;border:1px solid #1f2937;border-radius:12px;padding:15px;cursor:pointer; display:flex; flex-direction:column; transition:.2s;}
  .card:hover{border-color:#38bdf8;transform:translateY(-3px);}
  .card img{width:100%;height:150px;object-fit:contain;background:#1e293b;border-radius:8px;margin-bottom:15px; padding:10px;}
  .card h3{color:#f8fafc;margin-bottom:10px;font-size:16px;}
  .price-range{font-size:15px;font-weight:bold;margin-bottom:10px;color:#38bdf8}
  .card-stats { display:flex; justify-content:space-between; font-size:12px; color:#94a3b8; margin-top:auto;}
  .star { color:#facc15; }
  #detail-view { display:none; }
  .breadcrumb { font-size:13px; color:#94a3b8; margin-bottom:20px; }
  .breadcrumb span { color:#38bdf8; cursor:pointer; }
  .product-layout { display:grid; grid-template-columns: 1fr 350px; gap:25px; align-items:start; }
  .product-main { background:#111827; border:1px solid #1f2937; border-radius:12px; padding:20px; }
  .product-header { display:flex; gap:20px; margin-bottom:20px; }
  .product-image-large { width:250px; height:250px; background:#1e293b; border-radius:12px; object-fit:contain; padding:20px; }
  .product-info h1 { font-size:24px; color:#f8fafc; margin-bottom:10px; }
  .desc { color:#cbd5e1; font-size:14px; line-height:1.6; margin-bottom:20px; padding-bottom:20px; border-bottom:1px solid #1f2937;}
  .variant-section h3 { font-size:16px; color:#38bdf8; margin-bottom:15px; }
  .variant-grid { display:grid; grid-template-columns:1fr 1fr; gap:10px; }
  .variant-item { border:1px solid #334155; background:#1e293b; padding:15px; border-radius:8px; cursor:pointer; display:flex; align-items:center; gap:10px;}
  .variant-item.active { border-color:#38bdf8; background:#0f172a; }
  .variant-radio { width:18px; height:18px; border-radius:50%; border:2px solid #475569; display:flex; justify-content:center; align-items:center; }
  .variant-item.active .variant-radio { border-color:#38bdf8; }
  .variant-item.active .variant-radio::after { content:''; width:10px; height:10px; background:#38bdf8; border-radius:50%; }
  .checkout-sidebar { background:#111827; border:1px solid #1f2937; border-radius:12px; padding:20px; position:sticky; top:20px;}
  .checkout-row { display:flex; justify-content:space-between; align-items:center; margin-bottom:15px; font-size:14px; color:#cbd5e1;}
  .qty-box { display:flex; border:1px solid #334155; border-radius:6px; overflow:hidden; }
  .qty-box button { background:#1e293b; border:none; color:#f8fafc; width:30px; height:30px; cursor:pointer;}
  .qty-box input { width:40px; background:#0f172a; border:none; color:#f8fafc; text-align:center; outline:none;}
  .discount-box { display:flex; gap:10px; margin-bottom:20px; }
  .discount-box input { flex:1; padding:8px; border-radius:6px; border:1px solid #334155; background:#0f172a; color:white; outline:none;}
  .discount-box button { background:#38bdf8; color:#020617; border:none; padding:0 15px; border-radius:6px; font-weight:bold; cursor:pointer;}
  .total-box .price { font-size:24px; color:#ef4444; font-weight:bold; }
  .btn-buy { width:100%; background:#38bdf8; color:#020617; border:none; padding:15px; border-radius:8px; font-size:16px; font-weight:bold; cursor:pointer;}
  #profile-view { display:none; }
  .profile-layout { display:grid; grid-template-columns: 280px 1fr; gap:20px; align-items:start; }
  .profile-sidebar { background:#111827; border:1px solid #1f2937; border-radius:12px; overflow:hidden;}
  .profile-user { padding:20px; display:flex; align-items:center; gap:15px; border-bottom:1px solid #1f2937;}
  .profile-user .avatar { width:50px; height:50px; font-size:20px; }
  .profile-user-info b { display:block; font-size:16px; color:#f8fafc; margin-bottom:5px;}
  .profile-user-info span { color:#22c55e; font-size:13px; font-weight:bold;}
  .side-menu { padding:10px 0; }
  .menu-group-title { font-size:11px; color:#64748b; padding:10px 20px; font-weight:bold; text-transform:uppercase;}
  .menu-item { padding:12px 20px; display:flex; align-items:center; gap:10px; cursor:pointer; color:#cbd5e1; font-size:14px; transition:0.2s;}
  .menu-item:hover, .menu-item.active { background:#1e293b; color:#38bdf8; border-left:3px solid #38bdf8;}
  .btn-logout-sidebar { margin:20px; display:block; text-align:center; padding:10px; background:rgba(239,68,68,0.1); color:#ef4444; border:1px solid #ef4444; border-radius:8px; cursor:pointer; font-weight:bold;}
  .profile-content { background:#111827; border:1px solid #1f2937; border-radius:12px; padding:25px; min-height:500px;}
  .content-header { display:flex; justify-content:space-between; align-items:center; margin-bottom:25px; border-bottom:1px solid #1f2937; padding-bottom:15px;}
  .content-header h2 { font-size:20px; color:#f8fafc; display:flex; align-items:center; gap:10px;}
  .order-tabs { display:flex; background:#0f172a; border-radius:8px; border:1px solid #1f2937; overflow:hidden; margin-bottom:20px;}
  .order-tab { padding:12px 20px; cursor:pointer; font-size:14px; font-weight:bold; color:#94a3b8; flex:1; text-align:center; border-right:1px solid #1f2937;}
  .order-tab:last-child { border-right:none; }
  .order-tab.active { background:#38bdf8; color:#020617; }
  .order-tab span { background:rgba(0,0,0,0.2); padding:2px 8px; border-radius:10px; font-size:12px; margin-left:5px;}
  .order-card { border:1px solid #1f2937; border-radius:8px; margin-bottom:15px; overflow:hidden;}
  .order-card-header { background:#1e293b; padding:12px 15px; display:flex; justify-content:space-between; align-items:center; font-size:14px; border-bottom:1px solid #334155;}
  .order-card-body { padding:15px; display:flex; justify-content:space-between; align-items:center;}
  .order-product { display:flex; align-items:center; gap:15px;}
  .order-product img { width:60px; height:60px; object-fit:contain; background:#1e293b; border-radius:8px; padding:5px;}
  .order-product-info h4 { font-size:15px; color:#f8fafc; margin-bottom:5px;}
  .order-product-info p { font-size:13px; color:#94a3b8;}
  .order-key-box { background:#064e3b; color:#22c55e; padding:10px 15px; border-radius:6px; font-family:monospace; font-weight:bold; font-size:15px; border:1px dashed #22c55e; margin-top:10px; display:inline-block;}
  .empty-state { text-align:center; padding:50px 20px; }
  .empty-state .icon { font-size:50px; color:#334155; margin-bottom:15px;}
  .empty-state h3 { font-size:18px; color:#f8fafc; margin-bottom:10px;}
  .empty-state p { color:#94a3b8; font-size:14px; margin-bottom:20px;}
  .modal { display:none; position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.8); z-index:1000; justify-content:center; align-items:center; }
  .modal-content { background:#111827; padding:30px; border-radius:12px; width:90%; max-width:450px; border:1px solid #38bdf8; text-align:center; position:relative;}
  .payment-info { background:#1e293b; padding:15px; border-radius:8px; text-align:left; margin:15px 0; border: 1px solid #334155;}
  .payment-info b { color:#facc15; }
  .zalo-float { position: fixed; bottom: 30px; right: 30px; background: #0068FF; color: white; width: 60px; height: 60px; border-radius: 50%; display: flex; justify-content: center; align-items: center; font-weight: bold; z-index: 999;}
</style>
</head>
<body>
  <div class="top-bar"><div>Chính sách | FAQ | Liên Hệ</div><div>Tiếng Việt | VND</div></div>
  <header class="header">
    <div class="logo" onclick="showHome()">VANCHO PREMIUM</div>
    <div class="search-box"><input type="text" placeholder="Tìm kiếm sản phẩm..." /><button>🔍</button></div>
    <div id="auth-area" class="auth-area"></div>
  </header>
  <nav class="navbar">
    <div class="nav-links">
      <a id="nav-home" class="active" onclick="showHome()">Sản phẩm</a>
      <a onclick="showProfile('orders')">Đơn hàng</a>
    </div>
  </nav>

  <div class="container">
    <div id="home-view">
      <h2 class="section-title">Tất Cả Sản Phẩm</h2>
      <div id="products-grid" class="grid"></div>
    </div>

    <div id="detail-view">
      <div class="breadcrumb"><span onclick="showHome()">Trang chủ</span> › <span onclick="showHome()">Sản phẩm</span> › <span id="bc-name"></span></div>
      <div class="product-layout">
        <div class="product-main">
          <div class="product-header">
            <img id="detail-img" class="product-image-large" src="" />
            <div class="product-info">
              <h1 id="detail-name"></h1>
              <div style="color:#facc15; font-size:14px; margin-bottom:15px;">★★★★★ <span style="color:#94a3b8">| Đã bán <span id="detail-sold"></span></span></div>
              <p class="desc" id="detail-desc"></p>
              <div style="display:flex; gap:10px; font-size:12px;">
                <span style="background:#1e293b; padding:5px 10px; border-radius:4px;">🛡️ Bảo hành 1 đổi 1</span>
                <span style="background:#1e293b; padding:5px 10px; border-radius:4px;">⚡ Giao ngay lập tức</span>
              </div>
            </div>
          </div>
          <div class="variant-section">
            <h3>Chọn Gói Sản Phẩm</h3>
            <div id="variant-list" class="variant-grid"></div>
          </div>
        </div>
        <div class="checkout-sidebar">
          <div class="checkout-row">
            <span>Số lượng</span>
            <div class="qty-box"><button onclick="changeQty(-1)">-</button><input type="text" id="qty-input" value="1" readonly /><button onclick="changeQty(1)">+</button></div>
          </div>
          <div style="font-size:13px; font-weight:bold; color:#94a3b8; margin-bottom:10px;">Mã giảm giá</div>
          <div class="discount-box"><input type="text" id="discount-code" placeholder="Nhập mã (VD: GIAM10)" /><button onclick="applyDiscount()">Áp dụng</button></div>
          <div class="checkout-row"><span>Tạm tính</span><span id="subtotal-price">0 đ</span></div>
          <div class="checkout-row" style="color:#ef4444; display:none;" id="discount-row"><span>Giảm giá</span><span id="discount-price">-0 đ</span></div>
          <div class="checkout-row" style="margin-top:15px; border-top:1px solid #1f2937; padding-top:15px;">
            <span style="font-weight:bold; color:#f8fafc">Tổng cộng</span><span class="price" id="total-price">0 đ</span>
          </div>
          <div style="background:rgba(34,197,94,0.1); color:#22c55e; text-align:center; padding:10px; border-radius:6px; font-size:13px; margin:15px 0;">✅ Kho hàng: <span id="detail-stock"></span> sản phẩm</div>
          <button class="btn-buy" onclick="processCheckout()">🛒 Đặt hàng ngay</button>
        </div>
      </div>
    </div>

    <div id="profile-view">
      <div class="profile-layout">
        <div class="profile-sidebar">
          <div class="profile-user">
            <div class="avatar" id="profile-avatar">V</div>
            <div class="profile-user-info">
              <b id="profile-name">User</b>
              <span>0 đ</span>
            </div>
          </div>
          <div class="side-menu">
            <div class="menu-group-title">Tài khoản</div>
            <div class="menu-item" onclick="switchProfileTab('info')">👤 Thông tin cá nhân</div>
            <div class="menu-group-title">Giao dịch</div>
            <div class="menu-item active" onclick="switchProfileTab('orders')">📄 Đơn hàng của tôi</div>
            <div class="menu-item" onclick="alert('Tính năng đang phát triển')">💰 Biến động số dư</div>
          </div>
          <div class="btn-logout-sidebar" onclick="logout()">Đăng xuất</div>
        </div>
        <div class="profile-content" id="profile-content-area"></div>
      </div>
    </div>
  </div>

  <div id="paymentModal" class="modal">
    <div class="modal-content">
      <span style="position:absolute; top:15px; right:20px; font-size:24px; cursor:pointer;" onclick="closeModal()">&times;</span>
      <div id="modalBody"></div>
    </div>
  </div>
  <a href="https://zalo.me/0383861615" target="_blank" class="zalo-float">Zalo</a>

<script>
var currentUserEmail = localStorage.getItem('user_email') || null;
var allProducts = [];
var currentProduct = null;
var selectedVariantIdx = 0;
var currentQty = 1;
var discountPercent = 0;
var userOrders = [];

window.onload = function() {
  var urlParams = new URLSearchParams(window.location.search);
  if (urlParams.has('login_email')) {
    currentUserEmail = urlParams.get('login_email');
    localStorage.setItem('user_email', currentUserEmail);
    window.history.replaceState({}, document.title, "/");
  }
  updateAuthUI(); 
  loadProducts();
};

function api(url, opts) { 
  opts = opts || {}; 
  opts.headers = { 'Content-Type': 'application/json' }; 
  return fetch(url, opts).then(function(r) { return r.json(); }); 
}

function esc(s){ 
  return String(s==null?'':s).replace(/[&<>"']/g, function(c){ 
    return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; 
  }); 
}

function logout() { 
  currentUserEmail = null; 
  localStorage.removeItem('user_email'); 
  updateAuthUI(); 
  showHome(); 
}

function updateAuthUI() {
  var authArea = document.getElementById('auth-area');
  if (!authArea) return;
  if (currentUserEmail) {
    var initial = currentUserEmail.charAt(0).toUpperCase();
    var shortName = currentUserEmail.split('@')[0];
    var html = '<div class="user-widget" onclick="showProfile(\'orders\')">';
    html += '<div class="avatar">' + initial + '</div>';
    html += '<div class="user-details"><b>' + esc(shortName) + '</b><span>0 đ</span></div></div>';
    authArea.innerHTML = html;
    
    var pAvatar = document.getElementById('profile-avatar');
    var pName = document.getElementById('profile-name');
    if (pAvatar) pAvatar.innerText = initial;
    if (pName) pName.innerText = shortName;
  } else {
    authArea.innerHTML = '<a href="/auth/google" class="btn-login"><img src="https://upload.wikimedia.org/wikipedia/commons/5/53/Google_%22G%22_Logo.svg" width="16"> Đăng nhập Gmail</a>';
  }
}

function hideAllViews() {
  document.getElementById('home-view').style.display = 'none';
  document.getElementById('detail-view').style.display = 'none';
  document.getElementById('profile-view').style.display = 'none';
  var links = document.querySelectorAll('.nav-links a');
  for(var i=0; i<links.length; i++){ links[i].classList.remove('active'); }
}

function showHome() {
  hideAllViews();
  document.getElementById('home-view').style.display = 'block';
  document.getElementById('nav-home').classList.add('active');
  loadProducts();
}

function showProfile(tab) {
  if (!currentUserEmail) { alert('Vui lòng đăng nhập để xem thông tin!'); return; }
  hideAllViews();
  document.getElementById('profile-view').style.display = 'block';
  switchProfileTab(tab || 'orders');
}

function switchProfileTab(tab) {
  var items = document.querySelectorAll('.menu-item');
  for(var i=0; i<items.length; i++){ items[i].classList.remove('active'); }
  
  if (tab === 'orders') {
    if(items[1]) items[1].classList.add('active');
    fetchAndRenderOrders();
  } else {
    if(items[0]) items[0].classList.add('active');
    var html = '<div class="content-header"><h2>👤 Thông tin cá nhân</h2></div><div style="display:grid; grid-template-columns:1fr 1fr; gap:20px;">';
    html += '<div style="background:#1e293b; padding:15px; border-radius:8px; border:1px solid #334155;"><span style="color:#94a3b8; font-size:13px;">Tên đăng nhập</span><div style="font-size:16px; color:#f8fafc; font-weight:bold; margin-top:5px;">' + esc(currentUserEmail.split('@')[0]) + '</div></div>';
    html += '<div style="background:#1e293b; padding:15px; border-radius:8px; border:1px solid #334155;"><span style="color:#94a3b8; font-size:13px;">Địa chỉ Email</span><div style="font-size:16px; color:#f8fafc; font-weight:bold; margin-top:5px;">' + esc(currentUserEmail) + '</div></div>';
    html += '</div>';
    document.getElementById('profile-content-area').innerHTML = html;
  }
}

async function fetchAndRenderOrders() {
  document.getElementById('profile-content-area').innerHTML = '<div style="text-align:center; padding:50px; color:#94a3b8;">Đang tải đơn hàng...</div>';
  userOrders = await api('/api/orders?email=' + encodeURIComponent(currentUserEmail));
  if (!Array.isArray(userOrders)) userOrders = [];
  var pendingCount = userOrders.filter(function(o){ return o.status === 'pending'; }).length;
  var paidCount = userOrders.filter(function(o){ return o.status === 'paid'; }).length;
  
  var html = '<div class="content-header"><h2>📄 Đơn hàng của tôi</h2><div style="font-size:14px; color:#94a3b8;">Tổng cộng <b>' + userOrders.length + '</b> đơn hàng</div></div>';
  html += '<div class="order-tabs"><div class="order-tab active" onclick="filterOrders(\'all\', this)">Tất cả <span>' + userOrders.length + '</span></div>';
  html += '<div class="order-tab" onclick="filterOrders(\'pending\', this)">Chờ xử lý <span>' + pendingCount + '</span></div>';
  html += '<div class="order-tab" onclick="filterOrders(\'paid\', this)">Hoàn thành <span>' + paidCount + '</span></div></div>';
  html += '<div id="orders-list-container"></div>';
  document.getElementById('profile-content-area').innerHTML = html;
  renderOrdersList('all');
}

function filterOrders(status, el) {
  var tabs = document.querySelectorAll('.order-tab');
  for(var i=0; i<tabs.length; i++){ tabs[i].classList.remove('active'); }
  el.classList.add('active');
  renderOrdersList(status);
}

function renderOrdersList(statusFilter) {
  var filtered = userOrders;
  if (statusFilter !== 'all') filtered = userOrders.filter(function(o){ return o.status === statusFilter; });
  var container = document.getElementById('orders-list-container');
  if (filtered.length === 0) {
    container.innerHTML = '<div class="empty-state"><div class="icon">📦</div><h3>Chưa có đơn hàng nào</h3><p>Bạn chưa có đơn hàng nào. Hãy khám phá sản phẩm của chúng tôi!</p><button class="btn-buy" style="width:200px; margin:0 auto;" onclick="showHome()">🛒 Mua sắm ngay</button></div>';
    return;
  }
  var html = '';
  filtered.forEach(function(o) {
    var statusText = o.status === 'paid' ? '<span style="color:#22c55e">Hoàn thành</span>' : '<span style="color:#facc15">Chờ xử lý</span>';
    var prodImg = '';
    for(var i=0; i<allProducts.length; i++){
      if(allProducts[i].name === o.product_name) { prodImg = allProducts[i].img; break; }
    }
    var keyHtml = o.key ? '<div class="order-key-box">KEY: ' + esc(o.key) + '</div>' : '<div style="color:#facc15; font-size:13px; margin-top:5px;">Đang chờ thanh toán...</div>';
    
    html += '<div class="order-card"><div class="order-card-header"><div>Mã đơn: <b>#' + o.id + '</b> - <span style="color:#94a3b8; font-size:12px;">' + new Date(o.created_at).toLocaleString('vi-VN') + '</span></div><div>' + statusText + '</div></div>';
    html += '<div class="order-card-body"><div class="order-product"><img src="' + prodImg + '"><div class="order-product-info"><h4>' + esc(o.product_name) + '</h4><p>Số tiền: <b style="color:#ef4444">' + o.amount.toLocaleString('vi-VN') + ' đ</b></p>' + keyHtml + '</div></div>';
    html += '<div>' + (o.status === 'pending' ? '<button class="btn-buy" style="padding:10px 20px; font-size:14px;" onclick="payOldOrder(' + o.id + ')">Thanh toán</button>' : '') + '</div></div></div>';
  });
  container.innerHTML = html;
}

function showDetail(productId) {
  for(var i=0; i<allProducts.length; i++){
    if(allProducts[i].id === productId) { currentProduct = allProducts[i]; break; }
  }
  if (!currentProduct) return;
  hideAllViews();
  document.getElementById('detail-view').style.display = 'block';
  selectedVariantIdx = 0; currentQty = 1; discountPercent = 0;
  document.getElementById('discount-code').value = '';
  document.getElementById('discount-row').style.display = 'none';
  document.getElementById('bc-name').innerText = currentProduct.name;
  document.getElementById('detail-img').src = currentProduct.img;
  document.getElementById('detail-name').innerText = currentProduct.name;
  document.getElementById('detail-desc').innerText = currentProduct.desc;
  document.getElementById('detail-sold').innerText = currentProduct.sold;
  document.getElementById('detail-stock').innerText = currentProduct.stock;
  document.getElementById('qty-input').value = currentQty;
  
  var vHtml = '';
  currentProduct.variants.forEach(function(v, idx) {
    vHtml += '<div class="variant-item ' + (idx === 0 ? 'active' : '') + '" onclick="selectVariant(' + idx + ')"><div class="variant-radio"></div><div style="flex:1;"><b style="display:block; color:#f8fafc;">' + v.name + '</b><span style="color:#22c55e; font-size:13px; font-weight:bold;">' + v.price.toLocaleString('vi-VN') + ' đ</span></div></div>';
  });
  document.getElementById('variant-list').innerHTML = vHtml;
  updatePrice();
}

function selectVariant(idx) {
  selectedVariantIdx = idx;
  var items = document.querySelectorAll('.variant-item');
  for(var i=0; i<items.length; i++){
    if (i === idx) items[i].classList.add('active'); 
    else items[i].classList.remove('active'); 
  }
  updatePrice();
}

function changeQty(amount) {
  if (currentQty + amount < 1) return;
  currentQty += amount;
  document.getElementById('qty-input').value = currentQty;
  updatePrice();
}

function applyDiscount() {
  var code = document.getElementById('discount-code').value.trim().toUpperCase();
  if (code === 'GIAM10') { 
    discountPercent = 10; 
    document.getElementById('discount-row').style.display = 'flex'; 
    updatePrice(); 
    alert('Đã áp dụng mã 10%!'); 
  } else if (code === '') { 
    discountPercent = 0; 
    document.getElementById('discount-row').style.display = 'none'; 
    updatePrice(); 
  } else { 
    alert('Mã không hợp lệ!'); 
    discountPercent = 0; 
    document.getElementById('discount-row').style.display = 'none'; 
    updatePrice(); 
  }
}

function updatePrice() {
  var basePrice = currentProduct.variants[selectedVariantIdx].price;
  var subtotal = basePrice * currentQty;
  var discountAmount = subtotal * (discountPercent / 100);
  var total = subtotal - discountAmount;
  document.getElementById('subtotal-price').innerText = subtotal.toLocaleString('vi-VN') + ' đ';
  document.getElementById('discount-price').innerText = '-' + discountAmount.toLocaleString('vi-VN') + ' đ';
  document.getElementById('total-price').innerText = total.toLocaleString('vi-VN') + ' đ';
}

function processCheckout() {
  if (!currentUserEmail) { alert('Vui lòng đăng nhập trước!'); return; }
  var total = currentProduct.variants[selectedVariantIdx].price * currentQty;
  if (discountPercent > 0) total = total * (1 - discountPercent/100);
  api('/api/orders', { method: 'POST', body: JSON.stringify({ email: currentUserEmail, product_id: currentProduct.id, amount: total, qty: currentQty }) })
    .then(function(order) {
      if (order.error) { alert(order.error); return; }
      showPaymentModal(order.order_id, order.amount);
    });
}

function showPaymentModal(orderId, amount) {
  var html = '<h3 style="color:#38bdf8; margin-bottom:15px;">Thanh Toán Đơn Hàng #' + orderId + '</h3>';
  html += '<p style="color:#cbd5e1">Chuyển khoản số tiền: <b style="color:#facc15; font-size:18px">' + amount.toLocaleString('vi-VN') + ' đ</b></p>';
  html += '<div class="payment-info"><p>Ngân hàng: <b>Vietcombank</b></p><p>Số tài khoản: <b>0123456789</b></p><p>Chủ tài khoản: <b>VU VAN CHO</b></p><p>Nội dung CK: <b>NAP ' + orderId + '</b></p></div>';
  html += '<button class="btn-buy" onclick="confirmPayment(' + orderId + ')">Tôi Đã Chuyển Khoản</button>';
  document.getElementById('modalBody').innerHTML = html;
  document.getElementById('paymentModal').style.display = 'flex';
}

function payOldOrder(orderId) {
  var order = null;
  for(var i=0; i<userOrders.length; i++){ if(userOrders[i].id === orderId) order = userOrders[i]; }
  if(order) showPaymentModal(orderId, order.amount);
}

function closeModal() { document.getElementById('paymentModal').style.display = 'none'; }

function confirmPayment(orderId) {
  document.getElementById('modalBody').innerHTML = '<h3 style="color:#facc15; margin:20px 0;">Đang kiểm tra giao dịch...</h3>';
  setTimeout(function() {
    api('/api/orders/' + orderId + '/pay', { method: 'POST' }).then(function(paid) {
      if (paid.error) { alert(paid.error); return; }
      closeModal();
      alert('Thanh toán thành công! Key đã được chuyển vào mục Đơn Hàng Của Tôi.');
      showProfile('orders');
    });
  }, 1500);
}

function loadProducts() {
  var grid = document.getElementById('products-grid');
  if (!grid) return;
  
  fetch('/api/products')
    .then(function(r) { return r.json(); })
    .then(function(list) {
      if (!Array.isArray(list)) {
        grid.innerHTML = '<div style="color:red">Lỗi tải dữ liệu sản phẩm. Vui lòng tải lại trang.</div>';
        return;
      }
      allProducts = list;
      var html = '';
      list.forEach(function(p) {
        var minPrice = Math.min.apply(null, p.variants.map(function(v){ return v.price; }));
        var maxPrice = Math.max.apply(null, p.variants.map(function(v){ return v.price; }));
        var priceText = minPrice === maxPrice ? minPrice.toLocaleString('vi-VN') + ' đ' : minPrice.toLocaleString('vi-VN') + ' đ ~ ' + maxPrice.toLocaleString('vi-VN') + ' đ';
        
        html += '<div class="card" onclick="showDetail(' + p.id + ')"><img src="' + p.img + '"><h3>' + esc(p.name) + '</h3><div class="price-range">' + priceText + '</div>';
        html += '<div class="card-stats"><span class="star">★ ' + p.rating + ' | Đã bán ' + p.sold + '</span><span style="color:#22c55e">⚡ Giao ngay</span></div></div>';
      });
      grid.innerHTML = html;
    })
    .catch(function() {
      grid.innerHTML = '<div style="color:red">Lỗi kết nối đến máy chủ.</div>';
    });
}
</script>
</body>
</html>`;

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

const server = http.createServer(async (req, res) => {
  const { path: p, query } = url(req);
  const m = req.method;
  if (m === 'OPTIONS') return send(res, 204, 'text/plain', '');

  if (p === '/auth/google') {
    const authUrl = 'https://accounts.google.com/o/oauth2/v2/auth?' + querystring.stringify({ client_id: GOOGLE_CLIENT_ID, redirect_uri: REDIRECT_URI, response_type: 'code', scope: 'email profile', access_type: 'online' });
    res.writeHead(302, { Location: authUrl }); return res.end();
  }
  if (p === '/auth/google/callback') {
    const code = query.code;
    if (!code) return send(res, 400, 'text/plain', 'Không có mã xác thực.');
    try {
      const tokenRes = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: querystring.stringify({ code, client_id: GOOGLE_CLIENT_ID, client_secret: GOOGLE_CLIENT_SECRET, redirect_uri: REDIRECT_URI, grant_type: 'authorization_code' }) });
      const tokenData = await tokenRes.json();
      if (tokenData.error) throw new Error(tokenData.error_description);
      const userRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', { headers: { Authorization: 'Bearer ' + tokenData.access_token } });
      const userData = await userRes.json();
      res.writeHead(302, { Location: '/?login_email=' + encodeURIComponent(userData.email) }); return res.end();
    } catch (error) { return send(res, 500, 'text/plain', 'Lỗi: ' + error.message); }
  }

  if (p === '/api/products' && m === 'GET') {
    const products = Array.isArray(db.products) ? db.products : [];
    const keys = Array.isArray(db.keys) ? db.keys : [];
    return json(res, 200, products.filter(x => x.active).map(x => ({ id: x.id, name: x.name, img: x.img, desc: x.desc, variants: x.variants, sold: x.sold, rating: x.rating, stock: keys.filter(k => k.product_id === x.id && k.status === 'available').length })));
  }
  
  if (p === '/api/orders' && m === 'POST') {
    let body = {}; try { body = JSON.parse(await readBody(req) || '{}'); } catch (e) {}
    const email = (body.email || '').trim(); const pid = Number(body.product_id);
    if (!email || !pid) return json(res, 400, { error: 'Thiếu dữ liệu' });
    const products = Array.isArray(db.products) ? db.products : [];
    const keys = Array.isArray(db.keys) ? db.keys : [];
    const prod = products.find(x => x.id === pid && x.active);
    if (!prod) return json(res, 404, { error: 'Sản phẩm không tồn tại' });
    if (keys.filter(k => k.product_id === pid && k.status === 'available').length === 0) return json(res, 400, { error: 'Hết key' });
    const amount = Number(body.amount) || prod.variants[0].price;
    const order = { id: db.nextOrder++, email, product_id: pid, amount: amount, status: 'pending', key: null, created_at: new Date().toISOString() };
    db.orders.push(order); save(); return json(res, 200, { order_id: order.id, amount: order.amount, status: 'pending' });
  }
  
  const payMatch = p.match(/^\/api\/orders\/(\d+)\/pay$/);
  if (payMatch && m === 'POST') {
    const id = Number(payMatch[1]); const orders = Array.isArray(db.orders) ? db.orders : []; const keys = Array.isArray(db.keys) ? db.keys : [];
    const order = orders.find(o => o.id === id);
    if (!order || order.status !== 'pending') return json(res, 400, { error: 'Đơn không hợp lệ' });
    const key = keys.find(k => k.product_id === order.product_id && k.status === 'available');
    if (!key) return json(res, 400, { error: 'Hết key' });
    key.status = 'sold'; key.order_id = id; order.status = 'paid'; order.key = key.code; save();
    return json(res, 200, { status: 'paid', key_code: key.code });
  }
  
  if (p === '/api/orders' && m === 'GET') {
    const email = query.email; if (!email) return json(res, 400, { error: 'Thiếu email' });
    const orders = Array.isArray(db.orders) ? db.orders : []; const products = Array.isArray(db.products) ? db.products : [];
    return json(res, 200, orders.filter(o => o.email === email).sort((a, b) => b.id - a.id).map(o => { const prod = products.find(x => x.id === o.product_id); return { ...o, product_name: prod ? prod.name : '' }; }));
  }
  
  if (p.startsWith('/api/admin/')) {
    if (req.headers['x-admin-token'] !== ADMIN_TOKEN) return json(res, 401, { error: 'Sai token admin' });
    if (p === '/api/admin/keys' && m === 'GET') {
      const keys = Array.isArray(db.keys) ? db.keys : []; const products = Array.isArray(db.products) ? db.products : [];
      return json(res, 200, keys.slice().sort((a, b) => b.id - a.id).slice(0, 500).map(k => { const prod = products.find(x => x.id === k.product_id); return { ...k, product_name: prod ? prod.name : '' }; }));
    }
    if (p === '/api/admin/keys' && m === 'POST') {
      let body = {}; try { body = JSON.parse(await readBody(req) || '{}'); } catch (e) {}
      const pid = Number(body.product_id); const keysArr = Array.isArray(body.keys) ? body.keys : [];
      if (!pid || !keysArr.length) return json(res, 400, { error: 'Sai dữ liệu' });
      if (!Array.isArray(db.keys)) db.keys = [];
      let inserted = 0; keysArr.forEach(c => { c = String(c).trim(); if (!c || db.keys.some(k => k.code === c)) return; db.keys.push({ id: db.nextKey++, product_id: pid, code: c, status: 'available', order_id: null }); inserted++; });
      save(); return json(res, 200, { inserted });
    }
    if (p === '/api/admin/orders' && m === 'GET') {
      const orders = Array.isArray(db.orders) ? db.orders : []; const products = Array.isArray(db.products) ? db.products : [];
      return json(res, 200, orders.slice().sort((a, b) => b.id - a.id).slice(0, 500).map(o => { const prod = products.find(x => x.id === o.product_id); return { ...o, product_name: prod ? prod.name : '' }; }));
    }
    return json(res, 404, { error: 'Không tìm thấy' });
  }

  if (p === '/' || p === '/index.html') return send(res, 200, 'text/html; charset=utf-8', USER_HTML);
  if (p === '/admin') return send(res, 200, 'text/html; charset=utf-8', ADMIN_HTML);
  send(res, 404, 'text/plain', 'Not found');
});

server.listen(PORT, () => { console.log('VanChoPremium Store da chay!'); });
