const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const DB_FILE = path.join(__dirname, 'db.json');

// Khởi tạo Database mẫu (Blox Fruit)
if (!fs.existsSync(DB_FILE)) {
  const initialData = {
    users: [
      { id: "admin", username: "admin", password: "123456", name: "Chủ Shop", balance: 9999999, role: "admin" },
      { id: "user1", username: "khach", password: "123456", name: "Khách Hàng", balance: 50000, role: "user" }
    ],
    products: [
      { id: "p1", type: "account", name: "Acc Blox Fruit VIP", price: 150000, stock: 2, desc: "Level 1500+, Có Kitsune, Dragon, Leopard. Đầy đủ cốt truyện." },
      { id: "p2", type: "account", name: "Acc Blox Fruit Cày Cuốc", price: 50000, stock: 5, desc: "Level 700+, Có Dough, Buddha, Từng mua Robux." },
      { id: "f1", type: "fruit", name: "Trái Kitsune (Cáo)", price: 80000, stock: 10, desc: "Trái mới nhất, cực mạnh, bay lượn và biến hình." },
      { id: "f2", type: "fruit", name: "Trái Dragon (Rồng)", price: 60000, stock: 8, desc: "Trái Rồng huyền thoại, sát thương diện rộng." },
      { id: "f3", type: "fruit", name: "Trái Leopard (Báo)", price: 40000, stock: 15, desc: "Tốc độ đánh nhanh, cực mạnh trong PvP." }
    ],
    history: []
  };
  fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2));
}

const getDB = () => JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
const saveDB = (data) => fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));

const getBody = (req) => {
  return new Promise((resolve) => {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => resolve(JSON.parse(body || '{}')));
  });
};

// ==========================================
// GIAO DIỆN HTML
// ==========================================
const HTML = `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<title>VANCHO BLOX FRUIT</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Quicksand:wght@500;700&display=swap');
  *{box-sizing:border-box;margin:0;padding:0; font-family: 'Quicksand', sans-serif;}
  body { background-color: #07080d; color: #fff; min-height: 100vh; padding-bottom: 70px; }
  
  /* HEADER */
  .top-header { display: flex; justify-content: space-between; align-items: center; padding: 15px 20px; background: rgba(7, 8, 13, 0.9); position: sticky; top: 0; z-index: 100; border-bottom: 1px solid #1f2230; }
  .user-left { display: flex; align-items: center; gap: 10px; }
  .avatar-circle { width: 45px; height: 45px; background: #111; border-radius: 50%; border: 2px solid #00f0ff; box-shadow: 0 0 10px rgba(0, 240, 255, 0.4); display: flex; justify-content: center; align-items: center; font-weight: bold; font-size: 18px; color: #00f0ff; }
  .user-info-top { display: flex; flex-direction: column; }
  .user-name-top { font-weight: bold; font-size: 16px; }
  .user-id-top { font-size: 11px; color: #94a3b8; }
  .user-right { display: flex; flex-direction: column; align-items: flex-end; }
  .balance-text { color: #00f0ff; font-weight: bold; font-size: 18px; text-shadow: 0 0 10px rgba(0, 240, 255, 0.5);}
  .role-badge { font-size: 10px; color: #00f0ff; border: 1px solid #00f0ff; padding: 2px 6px; border-radius: 4px; margin-top: 5px; }

  /* MAIN */
  .main-container { padding: 20px; }
  .section-box { background: #0d0f17; border: 1px solid #1f2230; border-radius: 20px; padding: 20px; margin-bottom: 20px; }
  .section-title { font-size: 18px; font-weight: 700; margin-bottom: 15px; color: #00f0ff; border-bottom: 1px solid #1f2230; padding-bottom: 10px; }

  /* PRODUCT GRID */
  .product-grid { display: grid; grid-template-columns: 1fr; gap: 15px; }
  .product-card { background: #07080d; border: 1px solid #1f2230; border-radius: 12px; padding: 15px; display: flex; flex-direction: column; gap: 10px;}
  .product-header { display: flex; justify-content: space-between; align-items: center;}
  .product-name { font-weight: bold; font-size: 16px; color: #fff; }
  .product-price { color: #f59e0b; font-weight: bold; font-size: 16px; }
  .product-desc { font-size: 12px; color: #94a3b8; }
  .product-bottom { display: flex; justify-content: space-between; align-items: center; margin-top: 10px;}
  .product-stock { font-size: 12px; color: #22c55e; }
  .btn-buy { background: #00f0ff; color: #000; border: none; padding: 8px 20px; border-radius: 8px; font-weight: bold; cursor: pointer;}

  /* AUTH & DEPOSIT */
  #view-profile, #view-deposit { display: none; }
  .auth-box, .deposit-box { background: #0d0f17; border: 1px solid #1f2230; border-radius: 12px; padding: 20px; }
  .auth-tabs { display: flex; background: #07080d; border-radius: 8px; overflow: hidden; margin-bottom: 20px; border: 1px solid #1f2230;}
  .auth-tab { flex: 1; text-align: center; padding: 12px; font-size: 14px; font-weight: bold; cursor: pointer; color: #94a3b8; }
  .auth-tab.active { background: #00b4d8; color: #fff; }
  .auth-form { display: none; }
  .auth-form.active { display: block; }
  .auth-input { width: 100%; background: #0f172a; border: 1px solid #334155; padding: 12px; border-radius: 8px; color: #fff; outline: none; margin-bottom: 15px;}
  .btn-auth { width: 100%; background: #00b4d8; color: #fff; border: none; padding: 14px; border-radius: 8px; font-weight: bold; cursor: pointer; }
  
  .deposit-tabs { display: flex; background: #07080d; border-radius: 8px; overflow: hidden; margin-bottom: 20px; border: 1px solid #1f2230;}
  .deposit-tab { flex: 1; text-align: center; padding: 12px; font-size: 14px; font-weight: bold; cursor: pointer; color: #94a3b8; }
  .deposit-tab.active { background: #f59e0b; color: #fff; }
  .deposit-form { display: none; }
  .deposit-form.active { display: block; }
  .bank-info { background: #07080d; padding: 15px; border-radius: 8px; border: 1px dashed #f59e0b; margin-bottom: 15px; }
  .bank-info p { font-size: 14px; margin-bottom: 5px; }
  .bank-info span { color: #00f0ff; font-weight: bold;}
  .btn-submit { width: 100%; background: #f59e0b; color: #fff; border: none; padding: 15px; border-radius: 8px; font-size: 16px; font-weight: bold; cursor: pointer; margin-top: 10px;}

  #profile-dashboard { display: none; }
  #admin-panel { display: none; border: 1px solid #ef4444; margin-top: 20px; background: rgba(239, 68, 68, 0.05);}
  .admin-request-item { background: #07080d; padding: 10px; border-radius: 8px; margin-bottom: 8px; display: flex; justify-content: space-between; align-items: center; font-size: 12px; border: 1px solid #1f2230;}
  .btn-approve { background: #22c55e; color: #fff; border: none; padding: 5px 10px; border-radius: 5px; cursor: pointer; font-weight: bold;}
  .btn-reject { background: #ef4444; color: #fff; border: none; padding: 5px 10px; border-radius: 5px; cursor: pointer; font-weight: bold; margin-left: 5px;}

  /* HISTORY */
  .history-list { max-height: 300px; overflow-y: auto; }
  .history-item { display: flex; justify-content: space-between; align-items: center; background: #07080d; padding: 12px; border-radius: 8px; margin-bottom: 10px; border: 1px solid #1f2230;}
  .history-item .status { font-size: 12px; font-weight: bold; }
  .status-pending { color: #f59e0b; }
  .status-success { color: #22c55e; }
  .status-failed { color: #ef4444; }

  /* BOTTOM NAV */
  .bottom-nav { position: fixed; bottom: 0; left: 0; right: 0; background: rgba(7, 8, 13, 0.95); backdrop-filter: blur(10px); display: flex; justify-content: space-around; padding: 10px 5px; border-top: 1px solid #1f2230; z-index: 100; }
  .nav-item { display: flex; flex-direction: column; align-items: center; gap: 5px; font-size: 10px; color: #94a3b8; cursor: pointer; }
  .nav-item.active { color: #00f0ff; }
  .nav-icon { font-size: 20px; }
</style>
</head>
<body>

  <div class="top-header">
    <div class="user-left">
      <div class="avatar-circle" id="user-avatar">V</div>
      <div class="user-info-top">
        <div class="user-name-top" id="user-name">VANCHO BLOX</div>
        <div class="user-id-top" id="user-id">Chưa đăng nhập</div>
      </div>
    </div>
    <div class="user-right">
      <div class="balance-text" id="user-balance">0đ</div>
      <div class="role-badge" id="user-role">GUEST</div>
    </div>
  </div>

  <!-- VIEW 1: TRANG CHỦ (MUA HÀNG) -->
  <div id="view-home">
    <div class="main-container">
      
      <div class="section-box">
        <div class="section-title">👤 BÁN TÀI KHOẢN (ACC)</div>
        <div class="product-grid" id="list-account">
          <!-- Render Accounts here -->
        </div>
      </div>

      <div class="section-box">
        <div class="section-title">🍎 BÁN TRÁI (FRUIT)</div>
        <div class="product-grid" id="list-fruit">
          <!-- Render Fruits here -->
        </div>
      </div>

    </div>
  </div>

  <!-- VIEW 2: NẠP TIỀN -->
  <div id="view-deposit">
    <div class="main-container">
      <div class="deposit-box">
        <div class="deposit-tabs">
          <div class="deposit-tab active" onclick="switchDepositTab('bank')">🏦 Nạp Bank</div>
          <div class="deposit-tab" onclick="switchDepositTab('card')">💳 Nạp Thẻ</div>
        </div>

        <div id="form-bank" class="deposit-form active">
          <div class="bank-info">
            <p>Ngân hàng: <span>MB Bank</span></p>
            <p>Số TK: <span>0123456789</span></p>
            <p>Chủ TK: <span>VANCHO BLOX</span></p>
            <p>Nội dung: <span id="bank-memo">NAP TIEN</span></p>
          </div>
          <p style="font-size:12px; color:#f59e0b; margin-bottom:15px;">* Vui lòng chuyển khoản đúng nội dung. Tiền sẽ vào ví sau 1-2 phút (Admin duyệt).</p>
          <input type="number" id="deposit-amount" class="auth-input" placeholder="Nhập số tiền đã chuyển (VD: 50000)">
          <button class="btn-submit" onclick="handleBankDeposit()">Báo Cáo Đã Chuyển Khoản</button>
        </div>

        <div id="form-card" class="deposit-form">
          <div class="auth-input" style="display:flex; justify-content:space-between;">
             <select id="card-telco" style="background:transparent; border:none; color:#fff; outline:none; width:100%;">
               <option value="VIETTEL">Viettel</option>
               <option value="GARENA">Garena</option>
             </select>
          </div>
          <input type="number" id="card-amount" class="auth-input" placeholder="Mệnh giá thẻ (VD: 50000)">
          <input type="text" id="card-serial" class="auth-input" placeholder="Nhập Serial">
          <input type="text" id="card-code" class="auth-input" placeholder="Nhập Mã thẻ">
          <p style="font-size:12px; color:#f59e0b; margin-bottom:15px;">* Chiết khấu: Viettel 18% | Garena 20%. Thẻ sai mệnh giá sẽ bị phạt.</p>
          <button class="btn-submit" onclick="handleCardDeposit()">Gửi Thẻ (Chờ Duyệt)</button>
        </div>
      </div>

      <div class="section-box" style="margin-top:20px;">
        <div class="section-title">📜 Lịch Sử Nạp</div>
        <div class="history-list" id="history-list"></div>
      </div>
    </div>
  </div>

  <!-- VIEW 3: CÁ NHÂN / ADMIN -->
  <div id="view-profile">
    <div class="main-container">
      <div id="auth-section">
        <div class="auth-box">
          <div class="auth-tabs">
            <div class="auth-tab active" onclick="switchAuthTab('login')">Đăng Nhập</div>
            <div class="auth-tab" onclick="switchAuthTab('register')">Đăng Ký</div>
          </div>
          <div id="form-login" class="auth-form active">
            <input type="text" id="login-user" class="auth-input" placeholder="Tên đăng nhập (admin)">
            <input type="password" id="login-pass" class="auth-input" placeholder="Mật khẩu (123456)">
            <button class="btn-auth" onclick="handleLogin()">Đăng Nhập</button>
          </div>
          <div id="form-register" class="auth-form">
            <input type="text" id="reg-name" class="auth-input" placeholder="Họ và tên">
            <input type="text" id="reg-user" class="auth-input" placeholder="Tên đăng nhập">
            <input type="password" id="reg-pass" class="auth-input" placeholder="Mật khẩu">
            <button class="btn-auth" onclick="handleRegister()">Đăng Ký</button>
          </div>
        </div>
      </div>

      <div id="profile-dashboard">
        <div class="auth-box" style="margin-bottom:20px;">
          <h3 style="text-align:center; color:#00f0ff; margin-bottom:15px;">THÔNG TIN CÁ NHÂN</h3>
          <button class="btn-auth" style="background:#334155;" onclick="handleLogout()">Đăng Xuất</button>
        </div>

        <!-- ADMIN PANEL -->
        <div class="auth-box" id="admin-panel">
          <h3 style="color:#ef4444; margin-bottom:10px;">👑 DUYỆT NẠP TIỀN (ADMIN)</h3>
          <div id="admin-requests"></div>
        </div>
      </div>
    </div>
  </div>

  <!-- BOTTOM NAV -->
  <div class="bottom-nav">
    <div class="nav-item active" id="nav-home" onclick="switchTab('home')">
      <div class="nav-icon">🏠</div><div>CỬA HÀNG</div>
    </div>
    <div class="nav-item" id="nav-deposit" onclick="switchTab('deposit')">
      <div class="nav-icon">💳</div><div>NẠP TIỀN</div>
    </div>
    <div class="nav-item" id="nav-profile" onclick="switchTab('profile')">
      <div class="nav-icon">👤</div><div>CÁ NHÂN</div>
    </div>
  </div>

<script>
  let currentUser = null;
  let allProducts = [];

  // Load session
  const savedUser = localStorage.getItem('blox_user');
  if (savedUser) {
    currentUser = JSON.parse(savedUser);
    updateUI();
  }

  // Khởi tạo sản phẩm
  async function loadProducts() {
    const res = await fetch('/api/products');
    allProducts = await res.json();
    
    let accHtml = '';
    let fruitHtml = '';

    allProducts.forEach(p => {
      const pCard = \`
        <div class="product-card">
          <div class="product-header">
            <div class="product-name">\${p.name}</div>
            <div class="product-price">\${p.price.toLocaleString('vi-VN')}đ</div>
          </div>
          <div class="product-desc">\${p.desc}</div>
          <div class="product-bottom">
            <div class="product-stock">Kho: \${p.stock}</div>
            <button class="btn-buy" onclick="buyProduct('\${p.id}')">Mua Ngay</button>
          </div>
        </div>
      \`;
      if (p.type === 'account') accHtml += pCard;
      if (p.type === 'fruit') fruitHtml += pCard;
    });

    document.getElementById('list-account').innerHTML = accHtml || '<p>Hết hàng</p>';
    document.getElementById('list-fruit').innerHTML = fruitHtml || '<p>Hết hàng</p>';
  }

  function updateUI() {
    if(currentUser) {
      document.getElementById('user-name').innerText = currentUser.name;
      document.getElementById('user-id').innerText = 'ID: ' + currentUser.username;
      document.getElementById('user-balance').innerText = currentUser.balance.toLocaleString('vi-VN') + 'đ';
      document.getElementById('user-avatar').innerText = currentUser.name.charAt(0).toUpperCase();
      document.getElementById('user-role').innerText = currentUser.role.toUpperCase();
      
      document.getElementById('auth-section').style.display = 'none';
      document.getElementById('profile-dashboard').style.display = 'block';

      if(currentUser.role === 'admin') {
        document.getElementById('admin-panel').style.display = 'block';
        loadAdminRequests();
      } else {
        document.getElementById('admin-panel').style.display = 'none';
      }
    } else {
      document.getElementById('user-name').innerText = 'VANCHO BLOX';
      document.getElementById('user-id').innerText = 'Chưa đăng nhập';
      document.getElementById('user-balance').innerText = '0đ';
      document.getElementById('user-role').innerText = 'GUEST';
      document.getElementById('user-avatar').innerText = 'V';
      
      document.getElementById('auth-section').style.display = 'block';
      document.getElementById('profile-dashboard').style.display = 'none';
    }
  }

  async function apiCall(endpoint, data) {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return await res.json();
  }

  // MUA HÀNG
  async function buyProduct(productId) {
    if(!currentUser) return alert('Vui lòng đăng nhập để mua hàng!');
    
    const product = allProducts.find(p => p.id === productId);
    if(!confirm(\`Bạn muốn mua \${product.name} với giá \${product.price.toLocaleString('vi-VN')}đ?\`)) return;

    const res = await apiCall('/api/buy', { username: currentUser.username, productId });
    
    if(res.success) {
      currentUser.balance = res.newBalance;
      localStorage.setItem('blox_user', JSON.stringify(currentUser));
      updateUI();
      loadProducts(); // Update stock
      alert('Mua thành công!\\nThông tin sản phẩm: ' + res.productInfo);
    } else {
      alert(res.message);
    }
  }

  // ĐĂNG NHẬP / ĐĂNG KÝ
  async function handleLogin() {
    const username = document.getElementById('login-user').value;
    const password = document.getElementById('login-pass').value;
    const res = await apiCall('/api/login', { username, password });
    if(res.success) {
      currentUser = res.user;
      localStorage.setItem('blox_user', JSON.stringify(currentUser));
      updateUI();
      switchTab('home');
    } else alert(res.message);
  }

  async function handleRegister() {
    const name = document.getElementById('reg-name').value;
    const username = document.getElementById('reg-user').value;
    const password = document.getElementById('reg-pass').value;
    const res = await apiCall('/api/register', { name, username, password });
    if(res.success) {
      alert('Đăng ký thành công, hãy đăng nhập!');
      switchAuthTab('login');
    } else alert(res.message);
  }

  function handleLogout() {
    currentUser = null;
    localStorage.removeItem('blox_user');
    updateUI();
    switchTab('home');
  }

  // NẠP TIỀN
  function switchDepositTab(tab) {
    document.querySelectorAll('.deposit-tab').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.deposit-form').forEach(el => el.classList.remove('active'));
    if(tab === 'bank') {
      document.querySelectorAll('.deposit-tab')[0].classList.add('active');
      document.getElementById('form-bank').classList.add('active');
    } else {
      document.querySelectorAll('.deposit-tab')[1].classList.add('active');
      document.getElementById('form-card').classList.add('active');
    }
  }

  async function handleBankDeposit() {
    if(!currentUser) return alert('Vui lòng đăng nhập!');
    const amount = parseInt(document.getElementById('deposit-amount').value);
    if(!amount || amount < 10000) return alert('Số tiền tối thiểu 10.000đ');
    
    const res = await apiCall('/api/deposit', { 
      username: currentUser.username, 
      type: 'Nạp Bank', 
      amount: amount 
    });
    if(res.success) {
      alert('Đã gửi báo cáo! Vui lòng chờ Admin duyệt.');
      document.getElementById('deposit-amount').value = '';
      loadHistory();
    }
  }

  async function handleCardDeposit() {
    if(!currentUser) return alert('Vui lòng đăng nhập!');
    const telco = document.getElementById('card-telco').value;
    const amount = parseInt(document.getElementById('card-amount').value);
    const serial = document.getElementById('card-serial').value.trim();
    const code = document.getElementById('card-code').value.trim();

    if(!amount || !serial || !code) return alert('Vui lòng nhập đủ thông tin thẻ!');

    const res = await apiCall('/api/deposit', { 
      username: currentUser.username, 
      type: 'Nạp Thẻ ' + telco, 
      amount: amount,
      serial: serial,
      code: code
    });
    if(res.success) {
      alert('Đã gửi thẻ! Vui lòng chờ Admin duyệt (1-5 phút).');
      document.getElementById('card-serial').value = '';
      document.getElementById('card-code').value = '';
      document.getElementById('card-amount').value = '';
      loadHistory();
    }
  }

  // LỊCH SỬ & ADMIN
  async function loadHistory() {
    if(!currentUser) return;
    const res = await apiCall('/api/get-history', { username: currentUser.username });
    const container = document.getElementById('history-list');
    if(res.success && res.history.length > 0) {
      let html = '';
      res.history.forEach(h => {
        const color = h.status === 'success' ? '#22c55e' : (h.status === 'pending' ? '#f59e0b' : '#ef4444');
        const statusText = h.status === 'success' ? 'Thành công' : (h.status === 'pending' ? 'Chờ duyệt' : 'Từ chối');
        html += \`
          <div class="history-item">
            <div><b>\${h.type}</b><br><span style="font-size:11px; color:#94a3b8;">\${h.date}</span></div>
            <div style="text-align:right;">
              <div style="font-weight:bold; color:\${color};">+\${h.amount.toLocaleString('vi-VN')}đ</div>
              <div class="status status-\${h.status}">\${statusText}</div>
            </div>
          </div>
        \`;
      });
      container.innerHTML = html;
    } else {
      container.innerHTML = '<p style="font-size:12px; color:#64748b; text-align:center;">Chưa có giao dịch nào.</p>';
    }
  }

  async function loadAdminRequests() {
    const res = await apiCall('/api/admin/get-requests', { adminUsername: currentUser.username });
    const container = document.getElementById('admin-requests');
    if(res.success && res.requests.length > 0) {
      let html = '';
      res.requests.forEach(r => {
        html += \`
          <div class="admin-request-item">
            <div>
              <div><b>\${r.username}</b> - \${r.amount.toLocaleString('vi-VN')}đ</div>
              <div style="font-size:10px; color:#94a3b8;">\${r.type} | \${r.serial || 'Bank'}</div>
            </div>
            <div>
              <button class="btn-approve" onclick="approveRequest('\${r.id}', true)">Duyệt</button>
              <button class="btn-reject" onclick="approveRequest('\${r.id}', false)">Hủy</button>
            </div>
          </div>
        \`;
      });
      container.innerHTML = html;
    } else {
      container.innerHTML = '<p style="font-size:12px; color:#64748b;">Không có yêu cầu nào.</p>';
    }
  }

  async function approveRequest(requestId, isApproved) {
    if(!confirm('Xác nhận xử lý yêu cầu này?')) return;
    const res = await apiCall('/api/admin/approve-request', { 
      adminUsername: currentUser.username, requestId, isApproved 
    });
    if(res.success) {
      alert(res.message);
      loadAdminRequests();
    } else alert(res.message);
  }

  // ĐIỀU HƯỚNG
  function switchTab(tab) {
    document.getElementById('view-home').style.display = 'none';
    document.getElementById('view-deposit').style.display = 'none';
    document.getElementById('view-profile').style.display = 'none';
    
    document.getElementById('nav-home').classList.remove('active');
    document.getElementById('nav-deposit').classList.remove('active');
    document.getElementById('nav-profile').classList.remove('active');

    if(tab === 'home') {
      document.getElementById('view-home').style.display = 'block';
      document.getElementById('nav-home').classList.add('active');
      loadProducts();
    } else if(tab === 'deposit') {
      document.getElementById('view-deposit').style.display = 'block';
      document.getElementById('nav-deposit').classList.add('active');
      loadHistory();
    } else if(tab === 'profile') {
      document.getElementById('view-profile').style.display = 'block';
      document.getElementById('nav-profile').classList.add('active');
    }
    window.scrollTo(0, 0);
  }

  function switchAuthTab(tab) {
    document.querySelectorAll('.auth-tab').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.auth-form').forEach(el => el.classList.remove('active'));
    if(tab === 'login') {
      document.querySelectorAll('.auth-tab')[0].classList.add('active');
      document.getElementById('form-login').classList.add('active');
    } else {
      document.querySelectorAll('.auth-tab')[1].classList.add('active');
      document.getElementById('form-register').classList.add('active');
    }
  }

  window.onload = () => { loadProducts(); };
</script>
</body>
</html>`;

// ==========================================
// SERVER & API ROUTING
// ==========================================
const server = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  
  if (req.method === 'GET' && req.url === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end(HTML);
  }

  if (req.method === 'GET' && req.url === '/api/products') {
    const db = getDB();
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify(db.products));
  }

  if (req.method === 'POST') {
    try {
      const body = await getBody(req);
      const db = getDB();
      res.setHeader('Content-Type', 'application/json');

      // ĐĂNG NHẬP
      if (req.url === '/api/login') {
        const user = db.users.find(u => u.username === body.username && u.password === body.password);
        if (user) return res.end(JSON.stringify({ success: true, user }));
        return res.end(JSON.stringify({ success: false, message: 'Sai tài khoản hoặc mật khẩu!' }));
      }

      // ĐĂNG KÝ
      if (req.url === '/api/register') {
        if (db.users.find(u => u.username === body.username)) {
          return res.end(JSON.stringify({ success: false, message: 'Tên đăng nhập đã tồn tại!' }));
        }
        db.users.push({ id: Date.now().toString(), username: body.username, password: body.password, name: body.name, balance: 0, role: 'user' });
        saveDB(db);
        return res.end(JSON.stringify({ success: true }));
      }

      // MUA HÀNG
      if (req.url === '/api/buy') {
        const user = db.users.find(u => u.username === body.username);
        const product = db.products.find(p => p.id === body.productId);
        
        if (!user || !product) return res.end(JSON.stringify({ success: false, message: 'Lỗi dữ liệu!' }));
        if (product.stock <= 0) return res.end(JSON.stringify({ success: false, message: 'Sản phẩm đã hết hàng!' }));
        if (user.balance < product.price) return res.end(JSON.stringify({ success: false, message: 'Số dư không đủ! Vui lòng nạp thêm.' }));

        user.balance -= product.price;
        product.stock -= 1;
        db.history.push({
          id: Date.now().toString(), username: user.username, type: 'Mua ' + product.name,
          amount: -product.price, date: new Date().toLocaleString('vi-VN'), status: 'success'
        });
        saveDB(db);
        
        return res.end(JSON.stringify({ 
          success: true, 
          newBalance: user.balance, 
          productInfo: product.type === 'account' ? 'Tài khoản: bloxuser123 | Pass: 123456' : 'Đã cộng trái vào kho đồ in-game của bạn.' 
        }));
      }

      // NẠP TIỀN (BANK / CARD)
      if (req.url === '/api/deposit') {
        const user = db.users.find(u => u.username === body.username);
        if (!user) return res.end(JSON.stringify({ success: false, message: 'Không tìm thấy user' }));

        let realAmount = body.amount;
        if (body.type.includes('Thẻ')) {
           // Chiết khấu: Viettel 18%, Garena 20%
           const rate = body.type.includes('VIETTEL') ? 0.18 : 0.20;
           realAmount = body.amount * (1 - rate);
        }

        db.history.push({
          id: Date.now().toString(), username: user.username, type: body.type,
          amount: realAmount, serial: body.serial, code: body.code,
          date: new Date().toLocaleString('vi-VN'), status: 'pending'
        });
        saveDB(db);
        return res.end(JSON.stringify({ success: true }));
      }

      // LẤY LỊCH SỬ
      if (req.url === '/api/get-history') {
        const userHistory = db.history.filter(h => h.username === body.username).reverse();
        return res.end(JSON.stringify({ success: true, history: userHistory }));
      }

      // ADMIN LẤY YÊU CẦU
      if (req.url === '/api/admin/get-requests') {
        const admin = db.users.find(u => u.username === body.adminUsername);
        if (!admin || admin.role !== 'admin') return res.end(JSON.stringify({ success: false, message: 'Không có quyền!' }));
        const requests = db.history.filter(h => h.status === 'pending');
        return res.end(JSON.stringify({ success: true, requests }));
      }

      // ADMIN DUYỆT
      if (req.url === '/api/admin/approve-request') {
        const admin = db.users.find(u => u.username === body.adminUsername);
        if (!admin || admin.role !== 'admin') return res.end(JSON.stringify({ success: false, message: 'Không có quyền!' }));

        const request = db.history.find(h => h.id === body.requestId);
        if (!request) return res.end(JSON.stringify({ success: false, message: 'Không tìm thấy!' }));

        if (body.isApproved) {
          const user = db.users.find(u => u.username === request.username);
          if (user) {
            user.balance += request.amount;
            request.status = 'success';
          }
        } else {
          request.status = 'failed';
        }
        saveDB(db);
        return res.end(JSON.stringify({ success: true, message: 'Đã xử lý!' }));
      }
      
    } catch (error) {
      console.error(error);
      res.writeHead(500);
      return res.end(JSON.stringify({ success: false, message: 'Lỗi Server!' }));
    }
  }

  res.writeHead(404);
  res.end('Not Found');
});

server.listen(PORT, () => { console.log('Web đang chạy tại http://localhost:' + PORT); });
