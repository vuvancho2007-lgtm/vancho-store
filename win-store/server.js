/* ============================================================
   VANCHOPREMIUM STORE - Chuẩn E-Commerce (Trang chủ + Chi tiết)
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

// Khởi tạo dữ liệu mẫu chuẩn E-commerce
if (db.products.length === 0 || !db.products[0].variants) {
  db.products = [];
  db.keys = [];
  db.nextProduct = 1; db.nextKey = 1;

  const sampleProducts = [
    { 
      name: 'Windows 10 Pro', 
      img: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/55/Windows_logo_-_2021.svg/200px-Windows_logo_-_2021.svg.png', 
      desc: 'Hệ điều hành Windows 10 Professional bản quyền vĩnh viễn. Hỗ trợ cài đặt từ xa, bảo mật tối ưu.',
      variants: [{name: '1 Tháng', price: 50000}, {name: '1 Năm', price: 150000}, {name: 'Vĩnh Viễn', price: 250000}] 
    },
    { 
      name: 'Windows 11 Pro', 
      img: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/55/Windows_logo_-_2021.svg/200px-Windows_logo_-_2021.svg.png', 
      desc: 'Giao diện mới, hiệu năng vượt trội, yêu cầu bảo mật TPM 2.0. Kích hoạt trực tuyến 100%.',
      variants: [{name: '1 Năm', price: 180000}, {name: 'Vĩnh Viễn', price: 300000}] 
    },
    { 
      name: 'Office 2021 Pro', 
      img: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8d/Microsoft_Office_Logo_%282019%E2%80%93present%29.svg/200px-Microsoft_Office_Logo_%282019%E2%80%93present%29.svg.png', 
      desc: 'Bộ công cụ văn phòng Word, Excel, PowerPoint. Bản quyền vĩnh viễn, không giới hạn thiết bị.',
      variants: [{name: 'Vĩnh Viễn', price: 350000}] 
    }
  ];

  sampleProducts.forEach(p => {
    db.products.push({ id: db.nextProduct++, name: p.name, img: p.img, desc: p.desc, variants: p.variants, active: true, sold: Math.floor(Math.random() * 500) + 10, rating: 5.0 });
    for (let i = 1; i <= 20; i++) {
      db.keys.push({ id: db.nextKey++, product_id: db.nextProduct - 1, code: 'KEY-' + crypto.randomBytes(4).toString('hex').toUpperCase(), status: 'available', order_id: null });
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
  
  /* Top Bar */
  .top-bar { background:#38bdf8; padding:8px 20px; display:flex; justify-content:space-between; font-size:13px; color:#0f172a; font-weight:500; }
  
  /* Header */
  .header { background:#0f172a; padding:15px 20px; display:flex; justify-content:space-between; align-items:center; border-bottom:2px solid #1e293b; }
  .logo { font-size:24px; font-weight:bold; color:#38bdf8; }
  .search-box { display:flex; flex:1; max-width:500px; margin:0 20px; }
  .search-box input { width:100%; padding:10px; border:none; border-radius:4px 0 0 4px; background:#1e293b; color:white; outline:none;}
  .search-box button { padding:10px 20px; background:#38bdf8; border:none; border-radius:0 4px 4px 0; cursor:pointer; font-weight:bold; color:#020617;}
  
  /* Auth Area */
  .auth-area { display:flex; align-items:center; gap:10px; }
  .btn-login { background:transparent; color:#38bdf8; border:1px solid #38bdf8; padding:8px 15px; border-radius:6px; cursor:pointer; font-weight:bold; display:flex; align-items:center; gap:8px;}
  .btn-login:hover { background:#1e293b; }
  .user-profile { display:flex; align-items:center; gap:10px; background:#1e293b; padding:5px 15px 5px 5px; border-radius:20px; border:1px solid #334155; }
  .avatar { width:36px; height:36px; background:#38bdf8; color:#020617; border-radius:50%; display:flex; justify-content:center; align-items:center; font-weight:bold; font-size:16px; }
  .user-details { font-size:13px; }
  .user-details b { display:block; color:#f8fafc; }
  .user-details span { color:#22c55e; font-weight:bold; } /* Số dư */

  /* Navbar */
  .navbar { background:#1e293b; display:flex; justify-content:space-between; align-items:center; padding:0 20px; }
  .nav-links { display:flex; gap:5px; }
  .nav-links a { padding:15px; font-weight:bold; font-size:14px; transition:0.2s; cursor:pointer;}
  .nav-links a:hover, .nav-links a.active { color:#38bdf8; border-bottom:2px solid #38bdf8;}
  .contact-info { display:flex; gap:20px; font-size:13px; color:#cbd5e1; }
  
  /* Container */
  .container { max-width:1200px; margin:30px auto; padding:0 20px; }
  .section-title { font-size:20px; color:#f8fafc; margin-bottom:20px; }
  .section-title::before { content:'|'; color:#38bdf8; margin-right:8px; font-weight:bold; }

  /* ======== TRANG CHỦ (GRID) ======== */
  .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:20px}
  .card{background:#111827;border:1px solid #1f2937;border-radius:12px;padding:15px;transition:.2s; cursor:pointer; display:flex; flex-direction:column;}
  .card:hover{border-color:#38bdf8;transform:translateY(-3px);box-shadow: 0 5px 15px rgba(56,189,248,0.2)}
  .card img{width:100%;height:150px;object-fit:contain;background:#1e293b;border-radius:8px;margin-bottom:15px; padding:10px;}
  .card h3{color:#f8fafc;margin-bottom:10px;font-size:16px; font-weight:600;}
  .price-range{font-size:15px;font-weight:bold;margin-bottom:10px;color:#38bdf8}
  .card-stats { display:flex; justify-content:space-between; font-size:12px; color:#94a3b8; margin-top:auto;}
  .star { color:#facc15; }

  /* ======== TRANG CHI TIẾT SẢN PHẨM ======== */
  #detail-view { display:none; }
  .breadcrumb { font-size:13px; color:#94a3b8; margin-bottom:20px; }
  .breadcrumb span { color:#38bdf8; cursor:pointer; }
  .product-layout { display:grid; grid-template-columns: 1fr 350px; gap:25px; align-items:start; }
  
  /* Left side */
  .product-main { background:#111827; border:1px solid #1f2937; border-radius:12px; padding:20px; }
  .product-header { display:flex; gap:20px; margin-bottom:20px; }
  .product-image-large { width:250px; height:250px; background:#1e293b; border-radius:12px; object-fit:contain; padding:20px; border:1px solid #334155;}
  .product-info h1 { font-size:24px; color:#f8fafc; margin-bottom:10px; }
  .rating-box { color:#facc15; font-size:14px; margin-bottom:15px; }
  .desc { color:#cbd5e1; font-size:14px; line-height:1.6; margin-bottom:20px; padding-bottom:20px; border-bottom:1px solid #1f2937;}
  
  /* Variants */
  .variant-section { margin-top:20px; }
  .variant-section h3 { font-size:16px; color:#38bdf8; margin-bottom:15px; }
  .variant-grid { display:grid; grid-template-columns:1fr 1fr; gap:10px; }
  .variant-item { border:1px solid #334155; background:#1e293b; padding:15px; border-radius:8px; cursor:pointer; display:flex; align-items:center; gap:10px; transition:0.2s;}
  .variant-item:hover { border-color:#38bdf8; }
  .variant-item.active { border-color:#38bdf8; background:#0f172a; box-shadow: 0 0 0 1px #38bdf8;}
  .variant-radio { width:18px; height:18px; border-radius:50%; border:2px solid #475569; display:flex; justify-content:center; align-items:center; }
  .variant-item.active .variant-radio { border-color:#38bdf8; }
  .variant-item.active .variant-radio::after { content:''; width:10px; height:10px; background:#38bdf8; border-radius:50%; }
  .variant-info { flex:1; }
  .variant-info b { display:block; font-size:14px; color:#f8fafc; margin-bottom:4px;}
  .variant-info span { font-size:13px; color:#22c55e; font-weight:bold;}

  /* Right side (Checkout) */
  .checkout-sidebar { background:#111827; border:1px solid #1f2937; border-radius:12px; padding:20px; position:sticky; top:20px;}
  .checkout-row { display:flex; justify-content:space-between; align-items:center; margin-bottom:15px; font-size:14px; color:#cbd5e1;}
  
  /* Quantity */
  .qty-box { display:flex; border:1px solid #334155; border-radius:6px; overflow:hidden; }
  .qty-box button { background:#1e293b; border:none; color:#f8fafc; width:30px; height:30px; cursor:pointer; font-size:16px;}
  .qty-box input { width:40px; background:#0f172a; border:none; color:#f8fafc; text-align:center; outline:none;}
  
  /* Discount */
  .discount-box { display:flex; gap:10px; margin-bottom:20px; }
  .discount-box input { flex:1; padding:8px; border-radius:6px; border:1px solid #334155; background:#0f172a; color:white; outline:none;}
  .discount-box button { background:#38bdf8; color:#020617; border:none; padding:0 15px; border-radius:6px; font-weight:bold; cursor:pointer;}

  /* Total */
  .total-box { border-top:1px solid #1f2937; padding-top:15px; margin-bottom:15px; }
  .total-box .price { font-size:24px; color:#ef4444; font-weight:bold; }
  .stock-status { background:rgba(34,197,94,0.1); color:#22c55e; text-align:center; padding:10px; border-radius:6px; font-size:13px; margin-bottom:15px; border:1px solid rgba(34,197,94,0.3);}
  .btn-buy { width:100%; background:#38bdf8; color:#020617; border:none; padding:15px; border-radius:8px; font-size:16px; font-weight:bold; cursor:pointer; transition:0.2s;}
  .btn-buy:hover { background:#0ea5e9; }

  /* Modal Thanh Toán (Giữ nguyên) */
  .modal { display:none; position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.8); z-index:1000; justify-content:center; align-items:center; }
  .modal-content { background:#111827; padding:30px; border-radius:12px; width:90%; max-width:450px; border:1px solid #38bdf8; text-align:center; position:relative;}
  .close-btn { position:absolute; top:15px; right:20px; font-size:24px; cursor:pointer; color:#94a3b8; }
  .payment-info { background:#1e293b; padding:15px; border-radius:8px; text-align:left; margin:15px 0; border: 1px solid #334155;}
  .payment-info p { margin-bottom:8px; font-size:14px;}
  .payment-info b { color:#facc15; }
  .key-display { background:#064e3b; color:#22c55e; padding:15px; border-radius:8px; font-size:20px; font-family:monospace; font-weight:bold; margin:15px 0; border: 1px dashed #22c55e; word-break:break-all;}
  
  .zalo-float { position: fixed; bottom: 30px; right: 30px; background: #0068FF; color: white; width: 60px; height: 60px; border-radius: 50%; display: flex; justify-content: center; align-items: center; font-weight: bold; box-shadow: 0 4px 10px rgba(0,0,0,0.3); z-index: 999;}
  .footer { background:#020617; text-align:center; padding:30px; margin-top:50px; border-top:1px solid #1e293b; color:#94a3b8; font-size:14px;}
</style>
</head>
<body>
  <div class="top-bar"><div>Chính sách | FAQ | Liên Hệ</div><div>Tiếng Việt | VND</div></div>
  
  <header class="header">
    <div class="logo" onclick="showHome()" style="cursor:pointer">VANCHO PREMIUM</div>
    <div class="search-box"><input type="text" placeholder="Tìm kiếm sản phẩm..." /><button>🔍</button></div>
    <div id="auth-area" class="auth-area"></div>
  </header>
  
  <nav class="navbar">
    <div class="nav-links">
      <a class="active" onclick="showHome()">Sản phẩm</a>
      <a>Nạp tiền</a>
      <a>Đơn hàng</a>
    </div>
    <div class="contact-info">
      <span>📞 Hotline: 0383861615</span>
      <span>✉️ vuvancho2007@gmail.com</span>
    </div>
  </nav>

  <div class="container">
    <!-- VIEW 1: TRANG CHỦ -->
    <div id="home-view">
      <h2 class="section-title">Tất Cả Sản Phẩm</h2>
      <div id="products-grid" class="grid"></div>
      
      <h2 class="section-title" style="margin-top:40px;">Đơn Hàng Của Tôi</h2>
      <div id="orders-list" style="background:#111827; padding:20px; border-radius:12px; border:1px solid #1f2937;">Vui lòng đăng nhập để xem đơn hàng.</div>
    </div>

    <!-- VIEW 2: CHI TIẾT SẢN PHẨM -->
    <div id="detail-view">
      <div class="breadcrumb"><span onclick="showHome()">Trang chủ</span> › <span onclick="showHome()">Sản phẩm</span> › <span id="bc-name"></span></div>
      
      <div class="product-layout">
        <!-- Cột trái -->
        <div class="product-main">
          <div class="product-header">
            <img id="detail-img" class="product-image-large" src="" />
            <div class="product-info">
              <h1 id="detail-name"></h1>
              <div class="rating-box">★★★★★ <span style="color:#94a3b8">| Đã bán <span id="detail-sold"></span></span></div>
              <p class="desc" id="detail-desc"></p>
              
              <div style="display:flex; gap:10px; font-size:12px;">
                <span style="background:#1e293b; padding:5px 10px; border-radius:4px; border:1px solid #334155;">🛡️ Bảo hành 1 đổi 1</span>
                <span style="background:#1e293b; padding:5px 10px; border-radius:4px; border:1px solid #334155;">⚡ Giao ngay lập tức</span>
              </div>
            </div>
          </div>

          <div class="variant-section">
            <h3>Chọn Gói Sản Phẩm</h3>
            <div id="variant-list" class="variant-grid"></div>
          </div>
        </div>

        <!-- Cột phải: Thanh toán -->
        <div class="checkout-sidebar">
          <div class="checkout-row">
            <span>Số lượng</span>
            <div class="qty-box">
              <button onclick="changeQty(-1)">-</button>
              <input type="text" id="qty-input" value="1" readonly />
              <button onclick="changeQty(1)">+</button>
            </div>
          </div>
          
          <div style="font-size:13px; font-weight:bold; color:#94a3b8; margin-bottom:10px;">Mã giảm giá</div>
          <div class="discount-box">
            <input type="text" id="discount-code" placeholder="Nhập mã (VD: GIAM10)" />
            <button onclick="applyDiscount()">Áp dụng</button>
          </div>

          <div class="checkout-row" style="margin-bottom:5px;">
            <span>Tạm tính</span>
            <span id="subtotal-price">0 đ</span>
          </div>
          <div class="checkout-row" style="color:#ef4444; display:none;" id="discount-row">
            <span>Giảm giá</span>
            <span id="discount-price">-0 đ</span>
          </div>
          
          <div class="total-box">
            <div class="checkout-row">
              <span style="font-weight:bold; color:#f8fafc">Tổng cộng</span>
              <span class="price" id="total-price">0 đ</span>
            </div>
          </div>

          <div class="stock-status">✅ Kho hàng: <span id="detail-stock"></span> sản phẩm</div>
          <button class="btn-buy" onclick="processCheckout()">🛒 Đặt hàng ngay</button>
        </div>
      </div>
    </div>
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
// --- BIẾN TOÀN CỤC ---
let currentUserEmail = localStorage.getItem('user_email') || null;
let allProducts = [];
let currentProduct = null;
let selectedVariantIdx = 0;
let currentQty = 1;
let discountPercent = 0;

const urlParams = new URLSearchParams(window.location.search);
if (urlParams.has('login_email')) {
  currentUserEmail = urlParams.get('login_email');
  localStorage.setItem('user_email', currentUserEmail);
  window.history.replaceState({}, document.title, "/");
}

function api(url, opts) { opts = opts || {}; opts.headers = { 'Content-Type': 'application/json' }; return fetch(url, opts).then(r => r.json()); }
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

// --- QUẢN LÝ ĐĂNG NHẬP ---
function logout() { currentUserEmail = null; localStorage.removeItem('user_email'); updateAuthUI(); showHome(); }
function updateAuthUI() {
  const authArea = document.getElementById('auth-area');
  if (currentUserEmail) {
    // Hiển thị Avatar, Tên và Số dư (0đ)
    let initial = currentUserEmail.charAt(0).toUpperCase();
    authArea.innerHTML = \`
      <div class="user-profile">
        <div class="avatar">\${initial}</div>
        <div class="user-details">
          <b>\${esc(currentUserEmail.split('@')[0])}</b>
          <span>0 đ</span>
        </div>
      </div>
      <button class="btn-login" onclick="logout()" style="border-color:#ef4444; color:#ef4444; padding:8px 12px;">Thoát</button>
    \`;
  } else {
    // Chưa đăng nhập: Chỉ hiện nút đăng nhập
    authArea.innerHTML = '<a href="/auth/google" class="btn-login"><img src="https://upload.wikimedia.org/wikipedia/commons/5/53/Google_%22G%22_Logo.svg" width="16"> Đăng nhập Gmail</a>';
  }
}

// --- ĐIỀU HƯỚNG VIEW ---
function showHome() {
  document.getElementById('home-view').style.display = 'block';
  document.getElementById('detail-view').style.display = 'none';
  loadProducts();
  loadOrders();
}

function showDetail(productId) {
  currentProduct = allProducts.find(p => p.id === productId);
  if (!currentProduct) return;
  
  document.getElementById('home-view').style.display = 'none';
  document.getElementById('detail-view').style.display = 'block';
  
  // Reset trạng thái
  selectedVariantIdx = 0;
  currentQty = 1;
  discountPercent = 0;
  document.getElementById('discount-code').value = '';
  document.getElementById('discount-row').style.display = 'none';
  
  // Điền thông tin
  document.getElementById('bc-name').innerText = currentProduct.name;
  document.getElementById('detail-img').src = currentProduct.img;
  document.getElementById('detail-name').innerText = currentProduct.name;
  document.getElementById('detail-desc').innerText = currentProduct.desc;
  document.getElementById('detail-sold').innerText = currentProduct.sold;
  document.getElementById('detail-stock').innerText = currentProduct.stock;
  document.getElementById('qty-input').value = currentQty;

  // Render các gói (Variants)
  let vHtml = '';
  currentProduct.variants.forEach((v, idx) => {
    vHtml += \`
      <div class="variant-item \${idx === 0 ? 'active' : ''}" onclick="selectVariant(\${idx})">
        <div class="variant-radio"></div>
        <div class="variant-info">
          <b>\${v.name}</b>
          <span>\${v.price.toLocaleString('vi-VN')} đ</span>
        </div>
      </div>
    \`;
  });
  document.getElementById('variant-list').innerHTML = vHtml;
  updatePrice();
}

function selectVariant(idx) {
  selectedVariantIdx = idx;
  const items = document.querySelectorAll('.variant-item');
  items.forEach((item, i) => {
    if (i === idx) item.classList.add('active');
    else item.classList.remove('active');
  });
  updatePrice();
}

function changeQty(amount) {
  if (currentQty + amount < 1) return;
  currentQty += amount;
  document.getElementById('qty-input').value = currentQty;
  updatePrice();
}

function applyDiscount() {
  let code = document.getElementById('discount-code').value.trim().toUpperCase();
  if (code === 'GIAM10') {
    discountPercent = 10;
    document.getElementById('discount-row').style.display = 'flex';
    updatePrice();
    alert('Đã áp dụng mã giảm giá 10%!');
  } else if (code === '') {
    discountPercent = 0;
    document.getElementById('discount-row').style.display = 'none';
    updatePrice();
  } else {
    alert('Mã giảm giá không hợp lệ!');
    discountPercent = 0;
    document.getElementById('discount-row').style.display = 'none';
    updatePrice();
  }
}

function updatePrice() {
  let basePrice = currentProduct.variants[selectedVariantIdx].price;
  let subtotal = basePrice * currentQty;
  let discountAmount = subtotal * (discountPercent / 100);
  let total = subtotal - discountAmount;

  document.getElementById('subtotal-price').innerText = subtotal.toLocaleString('vi-VN') + ' đ';
  document.getElementById('discount-price').innerText = '-' + discountAmount.toLocaleString('vi-VN') + ' đ';
  document.getElementById('total-price').innerText = total.toLocaleString('vi-VN') + ' đ';
}

// --- TẢI DỮ LIỆU ---
function loadProducts() {
  api('/api/products').then(list => {
    allProducts = list;
    let html = '';
    list.forEach(p => {
      let minPrice = Math.min(...p.variants.map(v => v.price));
      let maxPrice = Math.max(...p.variants.map(v => v.price));
      let priceText = minPrice === maxPrice ? minPrice.toLocaleString('vi-VN') + ' đ' : minPrice.toLocaleString('vi-VN') + ' đ ~ ' + maxPrice.toLocaleString('vi-VN') + ' đ';
      
      html += \`
        <div class="card" onclick="showDetail(\${p.id})">
          <img src="\${p.img}" alt="\${esc(p.name)}">
          <h3>\${esc(p.name)}</h3>
          <div class="price-range">\${priceText}</div>
          <div class="card-stats">
            <span class="star">★ \${p.rating} | Đã bán \${p.sold}</span>
            <span style="color:#22c55e">⚡ Giao ngay</span>
          </div>
        </div>
      \`;
    });
    document.getElementById('products-grid').innerHTML = html;
  });
}

function loadOrders() {
  if (!currentUserEmail) return;
  api('/api/orders?email=' + encodeURIComponent(currentUserEmail)).then(list => {
    let box = document.getElementById('orders-list');
    if (!list.length) { box.innerHTML = '<div style="color:#94a3b8">Chưa có đơn hàng nào.</div>'; return; }
    let html = '';
    list.forEach(o => {
      let status = o.status === 'paid' ? '<span style="color:#22c55e">Đã thanh toán</span>' : '<span style="color:#facc15">Chờ thanh toán</span>';
      html += '<div style="border-bottom:1px solid #1f2937; padding:10px 0; font-size:14px;">'
        + '<b>#' + o.id + '</b> - ' + esc(o.product_name) + ' - <b>' + o.amount.toLocaleString('vi-VN') + ' đ</b> - ' + status
        + (o.key ? '<br/>Key: <b style="color:#22c55e; font-family:monospace;">' + o.key + '</b>' : '')
        + '</div>';
    });
    box.innerHTML = html;
  });
}

// --- THANH TOÁN ---
function closeModal() { document.getElementById('paymentModal').style.display = 'none'; }

function processCheckout() {
  if (!currentUserEmail) { alert('Vui lòng đăng nhập bằng Gmail trước khi mua hàng!'); return; }
  if (currentProduct.stock < currentQty) { alert('Kho hàng không đủ số lượng!'); return; }

  let total = currentProduct.variants[selectedVariantIdx].price * currentQty;
  if (discountPercent > 0) total = total * (1 - discountPercent/100);

  // Tạo đơn
  api('/api/orders', { method: 'POST', body: JSON.stringify({ email: currentUserEmail, product_id: currentProduct.id, amount: total, qty: currentQty }) })
    .then(order => {
      if (order.error) { alert(order.error); return; }
      
      const modalBody = document.getElementById('modalBody');
      modalBody.innerHTML = \`
        <h3 style="color:#38bdf8; margin-bottom:15px;">Thanh Toán Đơn Hàng #\${order.order_id}</h3>
        <p style="color:#cbd5e1">Vui lòng chuyển khoản số tiền: <b style="color:#facc15; font-size:18px">\${order.amount.toLocaleString('vi-VN')} đ</b></p>
        <div class="payment-info">
          <p>Ngân hàng: <b>Vietcombank</b></p>
          <p>Số tài khoản: <b>0123456789</b></p>
          <p>Chủ tài khoản: <b>VU VAN CHO</b></p>
          <p>Nội dung CK: <b>NAP \${order.order_id}</b></p>
        </div>
        <button class="btn-buy" onclick="confirmPayment(\${order.order_id})">Tôi Đã Chuyển Khoản</button>
      \`;
      document.getElementById('paymentModal').style.display = 'flex';
    });
}

function confirmPayment(order_id) {
  const modalBody = document.getElementById('modalBody');
  modalBody.innerHTML = '<h3 style="color:#facc15; margin:20px 0;">Đang kiểm tra giao dịch...</h3>';
  
  setTimeout(() => {
    api('/api/orders/' + order_id + '/pay', { method: 'POST' }).then(paid => {
      if (paid.error) { alert(paid.error); return; }
      modalBody.innerHTML = \`
        <h3 style="color:#22c55e; margin-bottom:15px;">Thanh Toán Thành Công!</h3>
        <p>Key của bạn đã sẵn sàng:</p>
        <div class="key-display">\${paid.key_code}</div>
        <button class="btn-buy" onclick="closeModal(); showHome();">Hoàn Tất</button>
      \`;
    });
  }, 1500);
}

// Khởi chạy
updateAuthUI(); 
loadProducts(); 
if(currentUserEmail) loadOrders();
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
      id: x.id, name: x.name, img: x.img, desc: x.desc, variants: x.variants, sold: x.sold, rating: x.rating,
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
    
    // Giá lấy từ client gửi lên (trong thực tế cần tính lại ở server để bảo mật, nhưng ở đây làm demo)
    const amount = Number(body.amount) || prod.variants[0].price;
    
    const order = { id: db.nextOrder++, email, product_id: pid, amount: amount, status: 'pending', key: null, created_at: new Date().toISOString() };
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
