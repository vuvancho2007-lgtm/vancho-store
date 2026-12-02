const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const querystring = require('querystring');

const PORT = process.env.PORT || 3000;
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || 'admin123';
const DATA_FILE = path.join(__dirname, 'data.json');

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
const REDIRECT_URI = 'https://vancho-store.onrender.com/auth/google/callback';

let db = { products: [], keys: [], orders: [], nextProduct: 1, nextKey: 1, nextOrder: 1 };
if (fs.existsSync(DATA_FILE)) {
  try { db = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')); } catch (e) {}
}
function save() { fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2)); }

// ==============================================================
// 🟢 CHỖ NÀY LÀ NƠI BẠN THAY ẢNH VÀ TÊN SẢN PHẨM CỦA BẠN 🟢
// ==============================================================
if (!db.products || db.products.length === 0 || !db.products[0].variants) {
  db.products = []; db.keys = []; db.orders = []; db.nextProduct = 1; db.nextKey = 1;
  
  const sampleProducts = [
    { 
      // 1. Thay link ảnh của bạn vào đây
      img: 'https://cdn-icons-png.flaticon.com/512/888/888882.png', 
      // 2. Thay tên sản phẩm
      name: 'Windows 11 Pro', 
      desc: 'Bản quyền vĩnh viễn, kích hoạt online 100%.', 
      detailBox: 'HỆ THỐNG KÍCH HOẠT BẢN QUYỀN<br><b>WINDOWS 11 PRO</b><br><span style="background:#334155; padding:3px 10px; border-radius:10px; font-size:12px; margin-top:10px; display:inline-block;">🛡️ Bảo hành 1 đổi 1</span>',
      // 3. Thay tên gói và giá tiền
      variants: [
        {name: 'KEY 1 NGÀY', price: 20000}, 
        {name: 'KEY 7 NGÀY', price: 70000},
        {name: 'KEY 1 THÁNG', price: 150000}
      ] 
    },
    { 
      img: 'https://cdn-icons-png.flaticon.com/512/732/732220.png', 
      name: 'Office 2021 Pro', 
      desc: 'Word, Excel, PowerPoint bản quyền.', 
      detailBox: 'BỘ CÔNG CỤ VĂN PHÒNG<br><b>OFFICE 2021 PRO PLUS</b><br><span style="background:#334155; padding:3px 10px; border-radius:10px; font-size:12px; margin-top:10px; display:inline-block;">🛡️ Bảo hành 1 đổi 1</span>',
      variants: [
        {name: 'KEY VĨNH VIỄN', price: 350000}
      ] 
    }
  ];
  
  sampleProducts.forEach(p => {
    db.products.push({ 
      id: db.nextProduct++, 
      name: p.name, 
      img: p.img, 
      desc: p.desc, 
      detailBox: p.detailBox,
      variants: p.variants, 
      active: true, 
      sold: Math.floor(Math.random() * 500) + 10, 
      rating: 5.0 
    });
    for (let i = 1; i <= 20; i++) {
      db.keys.push({ 
        id: db.nextKey++, 
        product_id: db.nextProduct - 1, 
        code: 'KEY-' + crypto.randomBytes(4).toString('hex').toUpperCase(), 
        status: 'available', 
        order_id: null 
      });
    }
  });
  save();
}
// ==============================================================

function send(res, code, type, body) { res.writeHead(code, { 'Content-Type': type }); res.end(body); }
function json(res, code, obj) { send(res, code, 'application/json; charset=utf-8', JSON.stringify(obj)); }
function readBody(req) { return new Promise((resolve) => { let b = ''; req.on('data', c => b += c); req.on('end', () => resolve(b)); }); }
function url(req) { const u = new URL(req.url, 'http://x'); return { path: u.pathname, query: Object.fromEntries(u.searchParams) }; }

const PRODUCTS_HTML = db.products.filter(x => x.active).map(p => {
  let minPrice = Math.min(...p.variants.map(v => v.price));
  let maxPrice = Math.max(...p.variants.map(v => v.price));
  let priceText = minPrice === maxPrice ? minPrice.toLocaleString('vi-VN') + 'đ' : minPrice.toLocaleString('vi-VN') + 'đ ~ ' + maxPrice.toLocaleString('vi-VN') + 'đ';
  return '<div class="card" onclick="showDetail(' + p.id + ')"><img src="' + p.img + '"><h3>' + p.name + '</h3><div class="price-range">' + priceText + '</div><div class="card-stats"><span class="star">★ ' + p.rating + ' | Đã bán ' + p.sold + '</span><span style="color:#22c55e">⚡ Giao ngay</span></div></div>';
}).join('');

const ALL_PRODUCTS_JSON = JSON.stringify(db.products.map(p => ({
  id: p.id, name: p.name, img: p.img, desc: p.desc, detailBox: p.detailBox, variants: p.variants,
  stock: db.keys.filter(k => k.product_id === p.id && k.status === 'available').length
})));

const USER_HTML = `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>VanChoPremium</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:system-ui,Arial,sans-serif;background:#0b1120;color:#e5e7eb;min-height:100vh}
  a{text-decoration:none;color:inherit}
  
  /* TOP BAR & HEADER */
  .top-bar { background:#38bdf8; padding:8px 20px; display:flex; justify-content:space-between; font-size:13px; color:#0f172a; font-weight:500; }
  .header { background:#0f172a; padding:15px 20px; display:flex; justify-content:space-between; align-items:center; border-bottom:2px solid #1e293b; }
  .logo { font-size:24px; font-weight:bold; color:#38bdf8; cursor:pointer; display:flex; align-items:center; gap:10px;}
  .search-box { display:flex; flex:1; max-width:500px; margin:0 20px; }
  .search-box input { width:100%; padding:10px; border:none; border-radius:4px 0 0 4px; background:#1e293b; color:white; outline:none;}
  .search-box button { padding:10px 20px; background:#38bdf8; border:none; border-radius:0 4px 4px 0; cursor:pointer; font-weight:bold; color:#020617;}
  
  .header-icons { display:flex; align-items:center; gap:15px; }
  .icon-box { background:#1e293b; width:40px; height:40px; border-radius:8px; display:flex; justify-content:center; align-items:center; cursor:pointer; color:#94a3b8; border:1px solid #334155;}
  .icon-box:hover { color:#38bdf8; border-color:#38bdf8;}
  
  /* AUTH & USER WIDGET */
  .auth-area { display:flex; align-items:center; gap:10px; }
  .btn-login { background:transparent; color:#38bdf8; border:1px solid #38bdf8; padding:8px 15px; border-radius:8px; cursor:pointer; font-weight:bold; display:flex; align-items:center; gap:8px;}
  .btn-login:hover { background:#1e293b; }
  .user-widget { display:flex; align-items:center; gap:10px; cursor:pointer; padding:5px 15px 5px 5px; border-radius:20px; background:#1e293b; border:1px solid #334155;}
  .avatar { width:36px; height:36px; background:#38bdf8; color:#020617; border-radius:50%; display:flex; justify-content:center; align-items:center; font-weight:bold; }
  .user-details { font-size:13px; line-height:1.3;}
  .user-details b { display:block; color:#f8fafc; }
  .user-details span { color:#22c55e; font-weight:bold; }

  /* NAVBAR */
  .navbar { background:#1e293b; display:flex; justify-content:space-between; align-items:center; padding:0 20px; }
  .nav-links { display:flex; gap:5px; }
  .nav-links a { padding:15px; font-weight:bold; font-size:14px; cursor:pointer; display:flex; align-items:center; gap:5px;}
  .nav-links a:hover, .nav-links a.active { color:#38bdf8; border-bottom:2px solid #38bdf8;}
  .contact-info { display:flex; gap:30px; font-size:13px; color:#cbd5e1; align-items:center;}
  .contact-info div { display:flex; flex-direction:column; }
  .contact-info span.lbl { font-size:10px; color:#94a3b8; font-weight:bold; }
  .contact-info span.val { font-weight:bold; color:#f8fafc; }

  /* MAIN CONTAINER */
  .container { max-width:1200px; margin:30px auto; padding:0 20px; }
  .section-title { font-size:20px; color:#f8fafc; margin-bottom:20px; }
  .section-title::before { content:'|'; color:#38bdf8; margin-right:8px; font-weight:bold; }
  
  /* GRID TRANG CHỦ */
  .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:20px}
  .card{background:#111827;border:1px solid #1f2937;border-radius:12px;padding:15px;cursor:pointer; display:flex; flex-direction:column; transition:.2s;}
  .card:hover{border-color:#38bdf8;transform:translateY(-3px);}
  .card img{width:100%;height:160px;object-fit:contain;background:#1e293b;border-radius:8px;margin-bottom:15px; padding:20px;}
  .card h3{color:#f8fafc;margin-bottom:10px;font-size:16px;}
  .price-range{font-size:15px;font-weight:bold;margin-bottom:10px;color:#ef4444}
  .card-stats { display:flex; justify-content:space-between; font-size:12px; color:#94a3b8; margin-top:auto; padding-top:10px; border-top:1px dashed #334155;}
  .star { color:#facc15; }

  /* TRANG CHI TIẾT SẢN PHẨM (GIAO DIỆN CHUẨN ẢNH) */
  #detail-view, #profile-view { display:none; }
  .product-layout { display:grid; grid-template-columns: 1fr 360px; gap:25px; align-items:start; }
  
  /* CỘT TRÁI */
  .product-left { display:flex; flex-direction:column; gap:20px;}
  .variant-list-box { background:transparent; }
  .variant-grid { display:grid; grid-template-columns:1fr 1fr; gap:15px; }
  
  .variant-item { border:1px solid #334155; background:#111827; padding:15px; border-radius:8px; cursor:pointer; display:flex; justify-content:space-between; align-items:center; transition:0.2s;}
  .variant-item:hover { border-color:#38bdf8; }
  .variant-item.active { border-color:#38bdf8; background:#111827; box-shadow: 0 0 0 1px #38bdf8;}
  
  .variant-content { display:flex; align-items:center; gap:15px; width:100%;}
  .variant-thumb { width:45px; height:45px; background:#1e293b; border-radius:6px; object-fit:contain; padding:5px;}
  .variant-info b { display:block; color:#f8fafc; font-size:14px; margin-bottom:5px; }
  .variant-info span { color:#ef4444; font-weight:bold; font-size:15px; }
  .variant-info .green-txt { color:#22c55e; font-size:12px; font-weight:normal; margin-left:10px;}
  
  .radio-circle { min-width:20px; height:20px; border-radius:50%; border:2px solid #475569; display:flex; justify-content:center; align-items:center; margin-left:auto;}
  .variant-item.active .radio-circle { border-color:#38bdf8; }
  .variant-item.active .radio-circle::after { content:''; width:10px; height:10px; background:#38bdf8; border-radius:50%; }
  
  .detail-box { background:#111827; border:1px solid #1f2937; border-radius:12px; padding:20px; }
  .detail-box-header { color:#38bdf8; font-size:15px; font-weight:bold; display:flex; align-items:center; gap:10px; margin-bottom:20px;}
  .detail-box-header span.icon { background:#1e293b; padding:8px; border-radius:8px; font-size:18px;}
  .detail-box-content { text-align:center; border:1px dashed #ef4444; border-radius:12px; padding:40px 20px; background:#0f172a; line-height:1.8; color:#cbd5e1;}

  /* CỘT PHẢI (THANH TOÁN) */
  .checkout-sidebar { background:#111827; border:1px solid #1f2937; border-radius:12px; padding:20px;}
  .checkout-sidebar h3 { font-size:15px; color:#f8fafc; margin-bottom:10px;}
  .checkout-note { color:#64748b; font-size:13px; font-style:italic; margin-bottom:25px;}
  
  .checkout-row { display:flex; justify-content:space-between; align-items:center; margin-bottom:15px; font-size:14px; color:#cbd5e1;}
  .qty-box { display:flex; border:1px solid #334155; border-radius:6px; overflow:hidden; }
  .qty-box button { background:#1e293b; border:none; color:#f8fafc; width:35px; height:35px; cursor:pointer; font-size:16px;}
  .qty-box input { width:45px; background:#0f172a; border:none; color:#f8fafc; text-align:center; font-weight:bold;}
  
  .discount-accordion { background:#0f172a; border:1px solid #334155; border-radius:8px; padding:12px 15px; margin-bottom:20px; display:flex; justify-content:space-between; align-items:center; cursor:pointer;}
  .discount-input-group { display:flex; gap:10px; margin-bottom:20px; display:none;}
  .discount-input-group input { flex:1; padding:10px; border-radius:6px; border:1px solid #334155; background:#0f172a; color:white; outline:none;}
  .discount-input-group button { background:#38bdf8; border:none; padding:0 15px; border-radius:6px; font-weight:bold; cursor:pointer; color:#020617;}
  
  .summary-box { border-top:1px solid #1f2937; padding-top:15px; margin-bottom:20px;}
  .total-box .price { font-size:24px; color:#ef4444; font-weight:bold; }
  
  .stock-status { background:rgba(34,197,94,0.1); color:#22c55e; padding:12px; border-radius:6px; font-size:13px; margin-bottom:20px; display:flex; align-items:center; gap:10px;}
  
  .action-buttons { display:flex; gap:10px; }
  .btn-buy { flex:1; background:#f8fafc; color:#0f172a; border:none; padding:15px; border-radius:8px; font-size:16px; font-weight:bold; cursor:pointer; display:flex; justify-content:center; align-items:center; gap:10px; transition:0.2s;}
  .btn-buy:hover { background:#e2e8f0; }
  .btn-cart { background:#111827; color:#f8fafc; border:1px solid #334155; padding:15px; border-radius:8px; cursor:pointer; display:flex; justify-content:center; align-items:center; font-size:18px;}
  .btn-cart:hover { border-color:#38bdf8; color:#38bdf8; }

  /* PROFILE & ORDERS */
  .profile-layout { display:grid; grid-template-columns: 280px 1fr; gap:20px; }
  .profile-sidebar { background:#111827; border:1px solid #1f2937; border-radius:12px; overflow:hidden;}
  .profile-user { padding:20px; display:flex; align-items:center; gap:15px; border-bottom:1px solid #1f2937;}
  .profile-user .avatar { width:50px; height:50px; font-size:20px; }
  .profile-user .user-details b { font-size:16px; margin-bottom:5px;}
  .menu-item { padding:12px 20px; cursor:pointer; color:#cbd5e1; font-size:14px; display:flex; align-items:center; gap:10px;}
  .menu-item:hover, .menu-item.active { background:#1e293b; color:#38bdf8; border-left:3px solid #38bdf8;}
  .btn-logout { margin:20px; display:block; text-align:center; padding:10px; background:rgba(239,68,68,0.1); color:#ef4444; border:1px solid #ef4444; border-radius:8px; cursor:pointer; font-weight:bold;}
  .profile-content { background:#111827; border:1px solid #1f2937; border-radius:12px; padding:0; min-height:500px; overflow:hidden;}
  .profile-banner { background:linear-gradient(135deg, #0ea5e9, #38bdf8); padding:30px; color:#0f172a; border-radius:12px 12px 0 0; display:flex; flex-direction:column; gap:20px;}
  .profile-banner h2 { font-size:16px; font-weight:bold;}
  .profile-banner .balance { font-size:36px; font-weight:bold;}
  .banner-stats { display:flex; gap:15px; }
  .banner-box { background:rgba(255,255,255,0.2); padding:15px; border-radius:8px; flex:1; border:1px solid rgba(255,255,255,0.3);}
  .banner-box span { font-size:12px; font-weight:bold; display:block; margin-bottom:5px;}
  .banner-box b { font-size:18px;}
  .profile-info-section { padding:25px; }
  .info-grid { display:grid; grid-template-columns:1fr 1fr; gap:20px;}
  .info-item { background:#1e293b; padding:15px; border-radius:8px; border:1px solid #334155;}
  .info-item span { font-size:12px; color:#94a3b8; display:block; margin-bottom:5px;}
  .info-item b { font-size:15px; color:#f8fafc;}
  .orders-container { padding:25px; }
  .order-card { border:1px solid #1f2937; border-radius:8px; margin-bottom:15px; overflow:hidden;}
  .order-card-header { background:#1e293b; padding:12px 15px; display:flex; justify-content:space-between; align-items:center; font-size:14px; border-bottom:1px solid #334155;}
  .order-card-body { padding:15px; display:flex; justify-content:space-between; align-items:center;}
  .order-key-box { background:#064e3b; color:#22c55e; padding:10px 15px; border-radius:6px; font-family:monospace; font-weight:bold; font-size:16px; border:1px dashed #22c55e; margin-top:10px; display:inline-block; letter-spacing:1px;}
  .empty-orders { text-align:center; padding:50px 20px; color:#94a3b8;}
  
  .modal { display:none; position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.8); z-index:1000; justify-content:center; align-items:center; }
  .modal-content { background:#111827; padding:30px; border-radius:12px; max-width:450px; border:1px solid #38bdf8; text-align:center; position:relative;}
  .zalo-float { position: fixed; bottom: 30px; right: 30px; background: #0068FF; color: white; width: 60px; height: 60px; border-radius: 50%; display: flex; justify-content: center; align-items: center; font-weight: bold; z-index: 999; font-size: 14px;}
</style>
</head>
<body>
  <div class="top-bar"><div>Chính sách | FAQ | Liên Hệ</div><div>Tiếng Việt | VND</div></div>
  <header class="header">
    <div class="logo" onclick="showHome()">👑 VANCHO PREMIUM</div>
    <div class="search-box"><input type="text" placeholder="Tìm kiếm sản phẩm..." /><button>🔍</button></div>
    <div class="header-icons">
      <div class="icon-box">🛒</div>
      <div class="icon-box">❤️</div>
      <div class="icon-box">💬</div>
      <div id="auth-area" class="auth-area">
        <!-- Nút Đăng nhập Gmail sẽ hiện ở đây -->
      </div>
    </div>
  </header>
  <nav class="navbar">
    <div class="nav-links">
      <a id="nav-home" class="active" onclick="showHome()">🖥️ Sản phẩm</a>
      <a onclick="alert('Chức năng đang phát triển')">💰 Nạp tiền</a>
      <a onclick="showProfile('orders')">🔒 Đơn hàng</a>
    </div>
    <div class="contact-info">
      <div style="flex-direction:row; align-items:center; gap:10px;">
        <span style="font-size:24px;">🎧</span>
        <div><span class="lbl">HOTLINE ZALO 24/7</span><span class="val">0383861615</span></div>
      </div>
      <div style="flex-direction:row; align-items:center; gap:10px;">
        <span style="font-size:24px;">✉️</span>
        <div><span class="lbl">EMAIL</span><span class="val">vuvancho2007@gmail.com</span></div>
      </div>
    </div>
  </nav>

  <div class="container">
    <!-- TRANG CHỦ -->
    <div id="home-view">
      <h2 class="section-title">Tất Cả Sản Phẩm</h2>
      <div id="products-grid" class="grid">${PRODUCTS_HTML}</div>
    </div>

    <!-- TRANG CHI TIẾT SẢN PHẨM (GIỐNG ẢNH 100%) -->
    <div id="detail-view">
      <div style="font-size:13px; color:#94a3b8; margin-bottom:20px;">
        <span style="color:#38bdf8; cursor:pointer;" onclick="showHome()">Trang chủ</span> › <span id="bc-name"></span>
      </div>
      <div class="product-layout">
        
        <!-- BÊN TRÁI -->
        <div class="product-left">
          <div class="variant-list-box">
            <div id="variant-list" class="variant-grid"></div>
          </div>
          
          <div class="detail-box">
            <div class="detail-box-header">
              <span class="icon">📦</span> CHI TIẾT GÓI: <span id="current-variant-name" style="color:#ef4444"></span>
            </div>
            <div class="detail-box-content" id="detail-box-content"></div>
          </div>
        </div>

        <!-- BÊN PHẢI -->
        <div class="checkout-sidebar">
          <h3>Thông tin Order</h3>
          <div class="checkout-note">Không có trường thông tin nào cần điền</div>
          
          <div class="checkout-row">
            <span>Số lượng</span>
            <div class="qty-box"><button onclick="changeQty(-1)">-</button><input type="text" id="qty-input" value="1" readonly /><button onclick="changeQty(1)">+</button></div>
          </div>

          <div class="discount-accordion" onclick="toggleDiscount()">
            <span>🎟️ Bạn có mã giảm giá?</span>
            <span>▼</span>
          </div>
          <div class="discount-input-group" id="discount-group">
            <input type="text" id="discount-code" placeholder="Nhập mã..." />
            <button onclick="applyDiscount()">Áp dụng</button>
          </div>
          
          <div class="summary-box">
            <div class="checkout-row"><span>Tạm tính</span><span id="subtotal-price">0 đ</span></div>
            <div class="checkout-row total-box" style="margin-bottom:0; margin-top:10px;">
              <span style="font-weight:bold; color:#f8fafc">Tổng cộng</span><span class="price" id="total-price">0 đ</span>
            </div>
          </div>
          
          <div class="stock-status">✅ Kho hàng: <span id="detail-stock"></span> sản phẩm</div>
          
          <div class="action-buttons">
            <button class="btn-buy" onclick="processCheckout()">🛒 Đặt hàng ngay</button>
            <button class="btn-cart" onclick="processCheckout()">🛒</button>
          </div>
        </div>

      </div>
    </div>

    <!-- TRANG CÁ NHÂN -->
    <div id="profile-view">
      <div class="profile-layout">
        <div class="profile-sidebar">
          <div class="profile-user">
            <div class="avatar" id="profile-avatar">V</div>
            <div class="user-details">
              <b id="profile-name">User</b>
              <span>0 đ</span>
            </div>
          </div>
          <div class="menu-item active" onclick="switchProfileTab('info')">👤 Thông tin cá nhân</div>
          <div class="menu-item" onclick="switchProfileTab('orders')">📄 Đơn hàng của tôi</div>
          <div class="btn-logout" onclick="logout()">Đăng xuất</div>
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
var allProducts = ${ALL_PRODUCTS_JSON};
var currentUserEmail = localStorage.getItem('user_email') || null;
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
};

// HIỂN THỊ NÚT ĐĂNG NHẬP GMAIL HOẶC AVATAR
function updateAuthUI() {
  var authArea = document.getElementById('auth-area');
  if (currentUserEmail) {
    var initial = currentUserEmail.charAt(0).toUpperCase();
    var shortName = currentUserEmail.split('@')[0];
    authArea.innerHTML = '<div class="user-widget" onclick="showProfile(\'info\')">' +
                         '<div class="avatar">' + initial + '</div>' +
                         '<div class="user-details"><b>' + shortName + '</b><span>0 đ</span></div></div>';
    document.getElementById('profile-avatar').innerText = initial;
    document.getElementById('profile-name').innerText = shortName;
  } else {
    // ĐÂY LÀ NÚT ĐĂNG NHẬP GMAIL
    authArea.innerHTML = '<a href="/auth/google" class="btn-login"><img src="https://upload.wikimedia.org/wikipedia/commons/5/53/Google_%22G%22_Logo.svg" width="16"> Đăng nhập Gmail</a>';
  }
}

function logout() { 
  currentUserEmail = null; 
  localStorage.removeItem('user_email'); 
  updateAuthUI();
  showHome();
}

function hideAllViews() {
  document.getElementById('home-view').style.display = 'none';
  document.getElementById('detail-view').style.display = 'none';
  document.getElementById('profile-view').style.display = 'none';
}

function showHome() {
  hideAllViews();
  document.getElementById('home-view').style.display = 'block';
}

function showProfile(tab) {
  if (!currentUserEmail) { alert('Vui lòng đăng nhập để xem thông tin!'); return; }
  hideAllViews();
  document.getElementById('profile-view').style.display = 'block';
  switchProfileTab(tab);
}

function switchProfileTab(tab) {
  var container = document.getElementById('profile-content-area');
  if (tab === 'info') {
    var html = '<div class="profile-banner"><h2>💳 Số dư hiện tại</h2><div class="balance">0đ</div><div class="banner-stats"><div class="banner-box"><span>📥 Tổng tiền nạp</span><b>0đ</b></div><div class="banner-box"><span>💸 Đã sử dụng</span><b>0đ</b></div><div class="banner-box"><span>🏷️ Giảm giá</span><b>0%</b></div></div></div>';
    html += '<div class="profile-info-section"><h3>👤 THÔNG TIN TÀI KHOẢN</h3><div class="info-grid">';
    html += '<div class="info-item"><span>Tên đăng nhập</span><b>' + currentUserEmail.split('@')[0] + '</b></div>';
    html += '<div class="info-item"><span>Địa chỉ Email</span><b>' + currentUserEmail + '</b></div>';
    html += '<div class="info-item"><span>Số điện thoại</span><b>Chưa cập nhật</b></div>';
    html += '<div class="info-item"><span>Họ và Tên</span><b>Chưa cập nhật</b></div>';
    html += '</div></div>';
    container.innerHTML = html;
  } else if (tab === 'orders') {
    container.innerHTML = '<div class="orders-container"><h3 style="color:#f8fafc; margin-bottom:20px;">📄 Đơn hàng của tôi</h3><div id="orders-list"></div></div>';
    fetchAndRenderOrders();
  }
}

function fetchAndRenderOrders() {
  fetch('/api/orders?email=' + encodeURIComponent(currentUserEmail))
  .then(function(r) { return r.json(); })
  .then(function(list) {
    userOrders = list;
    var box = document.getElementById('orders-list');
    if (userOrders.length === 0) {
      box.innerHTML = '<div class="empty-orders"><h2 style="font-size:40px; margin-bottom:15px;">📦</h2><h4>Chưa có đơn hàng nào</h4><p style="margin-top:10px; font-size:14px;">Hãy khám phá sản phẩm của chúng tôi!</p></div>';
    } else {
      var html = '';
      userOrders.forEach(function(o) {
        var statusText = o.status === 'paid' ? '<span style="color:#22c55e; font-weight:bold;">Hoàn thành</span>' : '<span style="color:#facc15; font-weight:bold;">Chờ thanh toán</span>';
        var keyHtml = o.key ? '<div class="order-key-box">🔑 KEY: ' + o.key + '</div>' : '<div style="color:#facc15; font-size:13px; margin-top:10px;">(Đang chờ thanh toán để lấy Key)</div>';
        html += '<div class="order-card"><div class="order-card-header"><div>Mã đơn: <b>#' + o.id + '</b> - <span style="color:#94a3b8; font-size:12px;">' + new Date(o.created_at).toLocaleString('vi-VN') + '</span></div><div>' + statusText + '</div></div>';
        html += '<div class="order-card-body"><div><h4 style="color:#38bdf8; font-size:16px; margin-bottom:5px;">' + o.product_name + '</h4><p style="color:#ef4444; font-weight:bold; font-size:15px;">' + o.amount.toLocaleString('vi-VN') + ' đ</p>' + keyHtml + '</div>';
        html += '<div>' + (o.status === 'pending' ? '<button class="btn-buy" style="padding:10px 20px; width:auto; font-size:14px;" onclick="showPaymentModal(' + o.id + ', ' + o.amount + ')">Thanh toán ngay</button>' : '') + '</div></div></div>';
      });
      box.innerHTML = html;
    }
  });
}

// XỬ LÝ CHI TIẾT SẢN PHẨM KHI CLICK VÀO
function showDetail(productId) {
  productId = Number(productId);
  for(var i=0; i<allProducts.length; i++){
    if(allProducts[i].id === productId) { currentProduct = allProducts[i]; break; }
  }
  if (!currentProduct) return;
  
  hideAllViews();
  document.getElementById('detail-view').style.display = 'block';
  selectedVariantIdx = 0; currentQty = 1; discountPercent = 0;
  document.getElementById('discount-code').value = '';
  document.getElementById('discount-group').style.display = 'none';
  
  document.getElementById('bc-name').innerText = currentProduct.name;
  document.getElementById('detail-stock').innerText = currentProduct.stock;
  document.getElementById('qty-input').value = currentQty;
  
  renderVariants();
  updatePrice();
}

// RENDER CÁC GÓI BÊN TRÁI
function renderVariants() {
  var vHtml = '';
  currentProduct.variants.forEach(function(v, idx) {
    var isActive = (idx === selectedVariantIdx) ? 'active' : '';
    vHtml += '<div class="variant-item ' + isActive + '" onclick="selectVariant(' + idx + ')">' +
             '<div class="variant-content">' +
             '<img src="' + currentProduct.img + '" class="variant-thumb">' +
             '<div class="variant-info">' +
             '<b>' + v.name + '</b>' +
             '<span>' + v.price.toLocaleString('vi-VN') + 'đ <span class="green-txt">⚡ Giao ngay</span></span>' +
             '</div>' +
             '</div>' +
             '<div class="radio-circle"></div>' +
             '</div>';
  });
  document.getElementById('variant-list').innerHTML = vHtml;
  
  // Cập nhật chi tiết gói bên dưới
  document.getElementById('current-variant-name').innerText = currentProduct.variants[selectedVariantIdx].name;
  document.getElementById('detail-box-content').innerHTML = currentProduct.detailBox || currentProduct.desc;
}

function selectVariant(idx) {
  selectedVariantIdx = idx;
  renderVariants();
  updatePrice();
}

function toggleDiscount() {
  var el = document.getElementById('discount-group');
  if (el.style.display === 'flex') el.style.display = 'none';
  else el.style.display = 'flex';
}

function changeQty(amount) {
  if (currentQty + amount < 1) return;
  currentQty += amount;
  document.getElementById('qty-input').value = currentQty;
  updatePrice();
}

function applyDiscount() {
  var code = document.getElementById('discount-code').value.trim().toUpperCase();
  if (code === 'GIAM10') { discountPercent = 10; alert('Đã áp dụng mã 10%!'); } 
  else { discountPercent = 0; alert('Mã không hợp lệ!'); }
  updatePrice();
}

function updatePrice() {
  var basePrice = currentProduct.variants[selectedVariantIdx].price;
  var subtotal = basePrice * currentQty;
  var discountAmount = subtotal * (discountPercent / 100);
  var total = subtotal - discountAmount;
  document.getElementById('subtotal-price').innerText = subtotal.toLocaleString('vi-VN') + ' đ';
  document.getElementById('total-price').innerText = total.toLocaleString('vi-VN') + ' đ';
}

function processCheckout() {
  if (!currentUserEmail) { alert('Vui lòng đăng nhập trước khi đặt hàng!'); return; }
  var total = currentProduct.variants[selectedVariantIdx].price * currentQty;
  if (discountPercent > 0) total = total * (1 - discountPercent/100);
  
  fetch('/api/orders', { 
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: currentUserEmail, product_id: currentProduct.id, amount: total, qty: currentQty }) 
  })
  .then(function(r) { return r.json(); })
  .then(function(order) {
    if (order.error) { alert(order.error); return; }
    showPaymentModal(order.order_id, order.amount);
  });
}

function showPaymentModal(orderId, amount) {
  var html = '<h3 style="color:#38bdf8; margin-bottom:15px;">Thanh Toán Đơn Hàng #' + orderId + '</h3>';
  html += '<p style="color:#cbd5e1">Vui lòng chuyển khoản: <b style="color:#facc15; font-size:20px">' + amount.toLocaleString('vi-VN') + ' đ</b></p>';
  html += '<div style="background:#1e293b; padding:15px; border-radius:8px; text-align:left; margin:20px 0; border:1px solid #334155;"><p style="margin-bottom:5px;">Ngân hàng: <b>Vietcombank</b></p><p style="margin-bottom:5px;">Số tài khoản: <b>0123456789</b></p><p style="margin-bottom:5px;">Chủ tài khoản: <b>VU VAN CHO</b></p><p>Nội dung CK: <b style="color:#ef4444">NAP ' + orderId + '</b></p></div>';
  html += '<button class="btn-buy" onclick="confirmPayment(' + orderId + ')">Tôi Đã Chuyển Khoản</button>';
  document.getElementById('modalBody').innerHTML = html;
  document.getElementById('paymentModal').style.display = 'flex';
}

function closeModal() { document.getElementById('paymentModal').style.display = 'none'; }

function confirmPayment(orderId) {
  document.getElementById('modalBody').innerHTML = '<h3 style="color:#facc15; margin:30px 0;">Đang kiểm tra giao dịch...</h3>';
  setTimeout(function() {
    fetch('/api/orders/' + orderId + '/pay', { method: 'POST' })
    .then(function(r) { return r.json(); })
    .then(function(paid) {
      if (paid.error) { alert(paid.error); return; }
      closeModal();
      showProfile('orders');
    });
  }, 1500);
}
</script>
</body>
</html>`;

// ==========================================
// PHẦN ADMIN VÀ SERVER (GIỮ NGUYÊN)
// ==========================================
const ADMIN_HTML = `<!DOCTYPE html>
<html lang="vi"><head><meta charset="UTF-8" /><title>Admin</title>
<style>*{box-sizing:border-box;margin:0;padding:0}body{font-family:system-ui;background:#0f172a;color:#e5e7eb;padding:20px}.wrap{max-width:1100px;margin:0 auto}h1{color:#38bdf8;margin-bottom:20px}h2{color:#38bdf8;font-size:18px;margin:22px 0 10px}input,textarea{width:100%;padding:9px;border-radius:8px;border:1px solid #334155;background:#020617;color:#e5e7eb;font-size:14px;margin-bottom:8px}button{background:#38bdf8;color:#020617;font-weight:bold;border:0;padding:9px 16px;border-radius:8px;cursor:pointer;margin:4px}table{width:100%;border-collapse:collapse;font-size:13px;margin-top:8px;background:#111827;border-radius:10px;overflow:hidden}th,td{border-bottom:1px solid #1f2937;padding:8px;text-align:left}th{background:#020617;color:#38bdf8}.key{font-family:monospace;color:#22c55e}.panel{background:#111827;border:1px solid #1f2937;border-radius:12px;padding:16px;margin-bottom:16px}</style>
</head><body><div class="wrap"><h1>Admin - VanChoPremium Store</h1>
<div class="panel"><h2>1. Token admin</h2><input id="token" value="admin123" /></div>
<div class="panel"><h2>2. Nhập key mới vào kho</h2><input id="pid" type="number" placeholder="Product ID (1, 2...)" /><textarea id="keys" rows="4" placeholder="Mỗi dòng 1 key"></textarea><button onclick="addKeys()">Nhập key</button></div>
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
      const userRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', { headers: { Authorization: 'Bearer ' + tokenData.access_token } });
      const userData = await userRes.json();
      res.writeHead(302, { Location: '/?login_email=' + encodeURIComponent(userData.email) }); return res.end();
    } catch (error) { return send(res, 500, 'text/plain', 'Lỗi đăng nhập'); }
  }

  if (p === '/api/orders' && m === 'POST') {
    let body = {}; try { body = JSON.parse(await readBody(req) || '{}'); } catch (e) {}
    const email = (body.email || '').trim(); const pid = Number(body.product_id);
    const prod = db.products.find(x => x.id === pid && x.active);
    if (!prod) return json(res, 404, { error: 'Sản phẩm không tồn tại' });
    if (db.keys.filter(k => k.product_id === pid && k.status === 'available').length === 0) return json(res, 400, { error: 'Hết key' });
    const amount = Number(body.amount) || prod.variants[0].price;
    const order = { id: db.nextOrder++, email, product_id: pid, amount: amount, status: 'pending', key: null, created_at: new Date().toISOString() };
    db.orders.push(order); save(); return json(res, 200, { order_id: order.id, amount: order.amount });
  }
  
  const payMatch = p.match(/^\/api\/orders\/(\d+)\/pay$/);
  if (payMatch && m === 'POST') {
    const id = Number(payMatch[1]); const order = db.orders.find(o => o.id === id);
    const key = db.keys.find(k => k.product_id === order.product_id && k.status === 'available');
    if (!key) return json(res, 400, { error: 'Hết key' });
    key.status = 'sold'; key.order_id = id; order.status = 'paid'; order.key = key.code; save();
    return json(res, 200, { status: 'paid', key_code: key.code });
  }
  
  if (p === '/api/orders' && m === 'GET') {
    const email = query.email;
    return json(res, 200, db.orders.filter(o => o.email === email).sort((a, b) => b.id - a.id).map(o => { const prod = db.products.find(x => x.id === o.product_id); return { ...o, product_name: prod ? prod.name : '' }; }));
  }

  if (p.startsWith('/api/admin/')) {
    if (req.headers['x-admin-token'] !== ADMIN_TOKEN) return json(res, 401, { error: 'Sai token' });
    if (p === '/api/admin/keys' && m === 'GET') return json(res, 200, db.keys.slice().sort((a, b) => b.id - a.id).map(k => { const prod = db.products.find(x => x.id === k.product_id); return { ...k, product_name: prod ? prod.name : '' }; }));
    if (p === '/api/admin/keys' && m === 'POST') {
      let body = {}; try { body = JSON.parse(await readBody(req) || '{}'); } catch (e) {}
      const pid = Number(body.product_id); const keysArr = body.keys || [];
      let inserted = 0; keysArr.forEach(c => { if (!db.keys.some(k => k.code === c)) { db.keys.push({ id: db.nextKey++, product_id: pid, code: c, status: 'available', order_id: null }); inserted++; } });
      save(); return json(res, 200, { inserted });
    }
    if (p === '/api/admin/orders' && m === 'GET') return json(res, 200, db.orders.slice().sort((a, b) => b.id - a.id).map(o => { const prod = db.products.find(x => x.id === o.product_id); return { ...o, product_name: prod ? prod.name : '' }; }));
    return json(res, 404, { error: 'Not found' });
  }

  if (p === '/' || p === '/index.html') return send(res, 200, 'text/html; charset=utf-8', USER_HTML);
  if (p === '/admin') return send(res, 200, 'text/html; charset=utf-8', ADMIN_HTML);
  send(res, 404, 'text/plain', 'Not found');
});

server.listen(PORT, () => { console.log('Server running'); });
