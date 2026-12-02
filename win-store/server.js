const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data.json');

// 1. TẠO DỮ LIỆU MẪU TỰ ĐỘNG (Chống lỗi file cũ)
let db = { products: [], orders: [] };
if (fs.existsSync(DATA_FILE)) {
  try { 
    const parsed = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    // Nếu dữ liệu cũ bị sai cấu trúc (không có price), ta bỏ qua và tạo mới
    if (parsed && parsed.products && parsed.products.length > 0 && parsed.products[0].price) {
      db = parsed;
    }
  } catch (e) {}
}

// Luôn đảm bảo có sản phẩm mẫu nếu file trống hoặc lỗi
if (!db.products || db.products.length === 0) {
  db.products = [
    { id: 1, name: 'Windows 11 Pro', img: 'https://cdn-icons-png.flaticon.com/512/888/888882.png', price: 250000, desc: 'Key bản quyền vĩnh viễn.' },
    { id: 2, name: 'Office 2021 Pro', img: 'https://cdn-icons-png.flaticon.com/512/732/732220.png', price: 350000, desc: 'Word, Excel, PowerPoint.' }
  ];
  db.orders = [];
  fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2));
}
function save() { fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2)); }

// 2. GIAO DIỆN HTML
const HTML = `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>VanCho Store</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:system-ui,Arial,sans-serif;background:#0b1120;color:#e5e7eb;}
  .header{background:#0f172a; padding:15px 20px; display:flex; justify-content:space-between; align-items:center; border-bottom:2px solid #1e293b;}
  .logo{font-size:24px; font-weight:bold; color:#38bdf8; cursor:pointer;}
  .auth-area button{background:#38bdf8; color:#020617; padding:8px 15px; border:none; border-radius:6px; font-weight:bold; cursor:pointer;}
  .user-info{display:none; align-items:center; gap:10px; background:#1e293b; padding:5px 15px; border-radius:20px; border:1px solid #334155;}
  .avatar{width:30px; height:30px; background:#38bdf8; color:#020617; border-radius:50%; display:flex; justify-content:center; align-items:center; font-weight:bold;}
  .container{max-width:1000px; margin:30px auto; padding:0 20px;}
  .grid{display:grid; grid-template-columns:repeat(auto-fill,minmax(280px,1fr)); gap:20px;}
  .card{background:#111827; border:1px solid #1f2937; border-radius:12px; padding:15px; text-align:center; cursor:pointer; transition:0.2s;}
  .card:hover{border-color:#38bdf8; transform:translateY(-3px);}
  .card img{width:100px; height:100px; object-fit:contain; margin-bottom:10px;}
  .card h3{color:#f8fafc; font-size:16px; margin-bottom:10px;}
  .card .price{color:#ef4444; font-weight:bold; font-size:18px;}
  
  /* TRANG CHI TIẾT */
  #detail-view{display:none;}
  .detail-layout{display:grid; grid-template-columns: 1fr 350px; gap:20px;}
  .product-info-box{background:#111827; border:1px solid #1f2937; border-radius:12px; padding:20px;}
  .product-info-box img{width:150px; height:150px; object-fit:contain; margin-bottom:15px;}
  .checkout-box{background:#111827; border:1px solid #1f2937; border-radius:12px; padding:20px;}
  .checkout-row{display:flex; justify-content:space-between; margin-bottom:15px; color:#cbd5e1;}
  .total-price{color:#ef4444; font-size:24px; font-weight:bold;}
  .btn-buy{width:100%; background:#f8fafc; color:#0f172a; padding:15px; border:none; border-radius:8px; font-size:16px; font-weight:bold; cursor:pointer; margin-top:20px;}
  .btn-buy:hover{background:#e2e8f0;}
  
  /* MODAL */
  .modal{display:none; position:fixed; inset:0; background:rgba(0,0,0,0.8); justify-content:center; align-items:center; z-index:100;}
  .modal-content{background:#111827; padding:30px; border-radius:12px; max-width:400px; width:90%; border:1px solid #38bdf8; text-align:center;}
  .key-box{background:#064e3b; color:#22c55e; padding:15px; border-radius:8px; font-family:monospace; font-size:20px; font-weight:bold; margin:15px 0; border:1px dashed #22c55e;}
</style>
</head>
<body>
  <div class="header">
    <!-- ĐÃ ĐỔI TÊN THÀNH VANCHO STORE -->
    <div class="logo" onclick="showHome()">VANCHO STORE</div>
    <div class="auth-area">
      <button id="btn-login" onclick="login()">Đăng nhập Gmail</button>
      <div id="user-info" class="user-info">
        <div class="avatar" id="user-avatar">V</div>
        <div style="font-size:14px;">
          <b id="user-name" style="display:block; color:#fff;">User</b>
          <span style="color:#22c55e;">0 đ</span>
        </div>
      </div>
    </div>
  </div>

  <div class="container">
    <!-- TRANG CHỦ -->
    <div id="home-view">
      <h2 style="color:#38bdf8; margin-bottom:20px;">| Sản phẩm</h2>
      <div class="grid" id="product-list"></div>
    </div>

    <!-- CHI TIẾT -->
    <div id="detail-view">
      <p style="color:#94a3b8; margin-bottom:20px; cursor:pointer;" onclick="showHome()">← Quay lại trang chủ</p>
      <div class="detail-layout">
        <div class="product-info-box">
          <img id="dt-img" src="">
          <h2 id="dt-name" style="color:#fff; margin-bottom:10px;"></h2>
          <p id="dt-desc" style="color:#cbd5e1; font-size:14px;"></p>
        </div>
        <div class="checkout-box">
          <div class="checkout-row"><span>Tạm tính</span> <span id="dt-price"></span></div>
          <div class="checkout-row" style="border-top:1px solid #334155; padding-top:15px; margin-top:15px;">
            <span>Tổng cộng</span> <span class="total-price" id="dt-total"></span>
          </div>
          <button class="btn-buy" onclick="buy()">Đặt hàng ngay</button>
        </div>
      </div>
    </div>
  </div>

  <!-- MODAL THANH TOÁN -->
  <div id="modal" class="modal">
    <div class="modal-content" id="modal-body"></div>
  </div>

<script>
  let currentUser = localStorage.getItem('user') || null;
  // Nhúng dữ liệu an toàn
  let products = [];
  try {
    products = ${JSON.stringify(db.products)};
  } catch(e) { console.log(e); }

  let selectedProduct = null;

  function updateUI() {
    if (currentUser) {
      document.getElementById('btn-login').style.display = 'none';
      document.getElementById('user-info').style.display = 'flex';
      document.getElementById('user-name').innerText = currentUser.split('@')[0];
      document.getElementById('user-avatar').innerText = currentUser.charAt(0).toUpperCase();
    } else {
      document.getElementById('btn-login').style.display = 'block';
      document.getElementById('user-info').style.display = 'none';
    }
  }

  function login() {
    let email = prompt("Nhập Gmail của bạn để đăng nhập:", "khach@gmail.com");
    if (email && email.includes('@')) {
      currentUser = email;
      localStorage.setItem('user', currentUser);
      updateUI();
      alert("Đăng nhập thành công!");
    }
  }

  function loadProducts() {
    let html = '';
    if (products && products.length > 0) {
      products.forEach(p => {
        let priceTxt = p.price ? p.price.toLocaleString('vi-VN') + ' đ' : 'Liên hệ';
        html += '<div class="card" onclick="showDetail(' + p.id + ')">';
        html += '<img src="' + p.img + '">';
        html += '<h3>' + p.name + '</h3>';
        html += '<div class="price">' + priceTxt + '</div>';
        html += '</div>';
      });
    } else {
      html = '<p style="color:white">Không có sản phẩm nào.</p>';
    }
    document.getElementById('product-list').innerHTML = html;
  }

  function showHome() {
    document.getElementById('home-view').style.display = 'block';
    document.getElementById('detail-view').style.display = 'none';
  }

  function showDetail(id) {
    selectedProduct = products.find(p => p.id === id);
    if(!selectedProduct) return;
    
    document.getElementById('dt-img').src = selectedProduct.img;
    document.getElementById('dt-name').innerText = selectedProduct.name;
    document.getElementById('dt-desc').innerText = selectedProduct.desc;
    let priceTxt = selectedProduct.price ? selectedProduct.price.toLocaleString('vi-VN') + ' đ' : '0 đ';
    document.getElementById('dt-price').innerText = priceTxt;
    document.getElementById('dt-total').innerText = priceTxt;
    
    document.getElementById('home-view').style.display = 'none';
    document.getElementById('detail-view').style.display = 'block';
  }

  function buy() {
    if (!currentUser) { alert("Vui lòng đăng nhập trước!"); return; }
    let key = 'KEY-' + Math.random().toString(36).substring(2, 10).toUpperCase();
    let html = '<h3 style="color:#38bdf8; margin-bottom:15px;">Thanh Toán Thành Công</h3>';
    html += '<p style="color:#cbd5e1; margin-bottom:15px;">Cảm ơn bạn đã mua <b>' + selectedProduct.name + '</b></p>';
    html += '<div class="key-box">' + key + '</div>';
    html += '<button class="btn-buy" onclick="document.getElementById(\'modal\').style.display=\'none\'">Đóng</button>';
    document.getElementById('modal-body').innerHTML = html;
    document.getElementById('modal').style.display = 'flex';
  }

  window.onload = () => {
    updateUI();
    loadProducts();
  };
</script>
</body>
</html>`;

const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(HTML);
});

server.listen(PORT, () => { console.log('Web dang chay!'); });
