const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const DB_FILE = path.join(__dirname, 'db.json');

// Khởi tạo Database nếu chưa có
if (!fs.existsSync(DB_FILE)) {
  const initialData = {
    users: [
      { id: "admin", username: "admin", password: "123456", name: "Quản Trị Viên", balance: 9999999, role: "admin" },
      { id: "user1", username: "khachhang", password: "123456", name: "Khách Hàng", balance: 50000, role: "user" }
    ],
    keys: ["ESIGN-KEY-1234", "ESIGN-KEY-5678"] // Kho key mẫu
  };
  fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2));
}

// Hàm hỗ trợ đọc/ghi DB
const getDB = () => JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
const saveDB = (data) => fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));

// Hàm đọc body JSON từ request
const getBody = (req) => {
  return new Promise((resolve) => {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => resolve(JSON.parse(body || '{}')));
  });
};

// ==========================================
// GIAO DIỆN HTML (FRONTEND)
// ==========================================
const HTML = `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<title>VANCHO STORE</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Quicksand:wght@500;700&display=swap');
  *{box-sizing:border-box;margin:0;padding:0; font-family: 'Quicksand', sans-serif;}
  body { background-color: #07080d; color: #fff; min-height: 100vh; padding-bottom: 70px; }
  a { text-decoration: none; color: inherit; }
  
  /* HEADER */
  .top-header { display: flex; justify-content: space-between; align-items: center; padding: 15px 20px; background: rgba(7, 8, 13, 0.9); position: sticky; top: 0; z-index: 100; border-bottom: 1px solid #1f2230; }
  .user-left { display: flex; align-items: center; gap: 10px; }
  .avatar-circle { width: 45px; height: 45px; background: #111; border-radius: 50%; border: 2px solid #00f0ff; box-shadow: 0 0 10px rgba(0, 240, 255, 0.4); display: flex; justify-content: center; align-items: center; font-weight: bold; font-size: 18px; color: #00f0ff; overflow: hidden;}
  .user-info-top { display: flex; flex-direction: column; }
  .user-name-top { font-weight: bold; font-size: 16px; display: flex; align-items: center; gap: 5px;}
  .user-name-top span { color: #00f0ff; font-size: 12px; }
  .user-id-top { font-size: 11px; color: #94a3b8; }
  .action-toggles { display: flex; gap: 8px; margin-left: 15px;}
  .toggle-btn { background: #1e293b; padding: 4px 10px; border-radius: 20px; font-size: 11px; font-weight: bold; display: flex; align-items: center; gap: 5px; border: 1px solid #334155;}
  .user-right { display: flex; flex-direction: column; align-items: flex-end; }
  .balance-text { color: #00f0ff; font-weight: bold; font-size: 18px; text-shadow: 0 0 10px rgba(0, 240, 255, 0.5);}
  .role-badge { font-size: 10px; color: #00f0ff; border: 1px solid #00f0ff; padding: 2px 6px; border-radius: 4px; margin-top: 5px; letter-spacing: 1px;}

  /* MAIN */
  .main-container { padding: 20px; }
  .section-box { background: #0d0f17; border: 1px solid #1f2230; border-radius: 20px; padding: 20px; margin-bottom: 20px; box-shadow: 0 10px 30px rgba(0,0,0,0.5); }
  .section-title { display: flex; align-items: center; gap: 10px; font-size: 16px; font-weight: 700; color: #fff; margin-bottom: 20px; }
  
  /* GRID HOME */
  .app-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 15px; }
  .app-card { background: rgba(30, 41, 59, 0.3); border: 1px solid #1f2230; border-radius: 15px; padding: 20px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 15px; cursor: pointer; transition: 0.2s; }
  .app-card:hover { border-color: #00f0ff; background: rgba(30, 41, 59, 0.6); }
  .app-icon-box { width: 50px; height: 50px; background: #0f172a; border-radius: 12px; border: 1px solid #334155; display: flex; justify-content: center; align-items: center; font-size: 20px;}
  .app-name { font-size: 14px; font-weight: bold; text-align: center; }

  /* AUTH & PROFILE */
  #view-profile { display: none; }
  .profile-auth-box { background: #0d0f17; border: 1px solid #1f2230; border-radius: 12px; padding: 20px; }
  .auth-tabs { display: flex; background: #07080d; border-radius: 8px; overflow: hidden; margin-bottom: 20px; border: 1px solid #1f2230;}
  .auth-tab { flex: 1; text-align: center; padding: 12px; font-size: 14px; font-weight: bold; cursor: pointer; color: #94a3b8; }
  .auth-tab.active { background: #00b4d8; color: #fff; }
  .auth-form { display: none; }
  .auth-form.active { display: block; }
  .auth-input { width: 100%; background: #0f172a; border: 1px solid #334155; padding: 12px 15px; border-radius: 8px; color: #fff; outline: none; font-size: 14px; margin-bottom: 15px;}
  .btn-auth { width: 100%; background: #00b4d8; color: #fff; border: none; padding: 14px; border-radius: 8px; font-weight: bold; font-size: 15px; cursor: pointer; }
  
  /* DASHBOARD & DEPOSIT */
  #profile-dashboard { display: none; }
  .dash-card { background: #0d0f17; border: 1px solid #1f2230; border-radius: 12px; padding: 20px; margin-bottom: 20px; }
  .dash-title { font-size: 14px; color: #00f0ff; margin-bottom: 15px; display: flex; align-items: center; gap: 8px;}
  
  .bank-info { background: #07080d; padding: 15px; border-radius: 8px; border: 1px dashed #00b4d8; margin-bottom: 15px; }
  .bank-info p { font-size: 14px; margin-bottom: 5px; }
  .bank-info span { color: #00f0ff; font-weight: bold;}
  
  /* ADMIN PANEL */
  #admin-panel { display: none; border: 1px solid #ef4444; }
  .admin-title { color: #ef4444; }
  .btn-admin { background: #ef4444; color: #fff; border: none; padding: 10px 15px; border-radius: 8px; font-weight: bold; cursor: pointer; width: 100%; margin-top: 10px;}

  /* ESIGN & BUY */
  #view-esign { display: none; }
  .back-btn { display: flex; align-items: center; justify-content: center; width: 40px; height: 40px; background: #1e293b; border-radius: 8px; cursor: pointer; margin-right: 15px;}
  .esign-header { display: flex; align-items: center; margin-bottom: 20px;}
  .package-list { display: flex; flex-direction: column; gap: 10px; margin-top: 20px;}
  .package-item { display: flex; justify-content: space-between; align-items: center; background: #0f172a; border: 1px solid #1f2230; padding: 15px 20px; border-radius: 10px; cursor: pointer; }
  .package-item.active { border-color: #00f0ff; background: rgba(0, 240, 255, 0.05); }
  .pkg-left h4 { color: #fff; font-size: 15px; margin-bottom: 5px;}
  .pkg-price { background: #1e293b; padding: 8px 15px; border-radius: 20px; font-weight: bold; color: #00f0ff; border: 1px solid #334155;}
  .btn-buy-now { width: 100%; background: #38bdf8; color: #000; border: none; padding: 15px; border-radius: 8px; font-size: 16px; font-weight: bold; cursor: pointer; margin-top: 20px;}

  /* NAV */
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
        <div class="user-name-top" id="user-name">VANCHO STORE <span>✔</span></div>
        <div class="user-id-top" id="user-id">Chưa đăng nhập</div>
      </div>
    </div>
    <div class="user-right">
      <div class="balance-text" id="user-balance">0đ</div>
      <div class="role-badge" id="user-role">GUEST</div>
    </div>
  </div>

  <!-- VIEW 1: TRANG CHỦ -->
  <div id="view-home">
    <div class="main-container">
      <div class="section-box">
        <div class="section-title">🔑 CHỌN ỨNG DỤNG</div>
        <div class="app-grid">
          <div class="app-card" onclick="goToEsign()">
            <div class="app-icon-box">📜</div>
            <div class="app-name">Chứng Chỉ Esign</div>
          </div>
          <div class="app-card" onclick="alert('Tính năng đang phát triển!')">
            <div class="app-icon-box">🎮</div>
            <div class="app-name">FREE FIRE</div>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- VIEW 2: CHI TIẾT ESIGN (MUA HÀNG) -->
  <div id="view-esign">
    <div class="main-container">
      <div class="esign-header">
        <div class="back-btn" onclick="switchTab('home')">←</div>
        <h2>Mua Chứng Chỉ</h2>
      </div>

      <div class="section-box">
        <div class="package-list">
          <div class="package-item active" onclick="selectPkg(this, 50000)">
            <div class="pkg-left"><h4>Không Bảo Hành</h4></div>
            <div class="pkg-price">50.000đ</div>
          </div>
          <div class="package-item" onclick="selectPkg(this, 100000)">
            <div class="pkg-left"><h4>Bảo Hành 40 Ngày</h4></div>
            <div class="pkg-price">100.000đ</div>
          </div>
          <div class="package-item" onclick="selectPkg(this, 150000)">
            <div class="pkg-left"><h4>Bảo Hành 300 Ngày</h4></div>
            <div class="pkg-price">150.000đ</div>
          </div>
        </div>
        <button class="btn-buy-now" onclick="buyNow()">Thanh toán bằng số dư</button>
      </div>
    </div>
  </div>

  <!-- VIEW 3: TRANG CÁ NHÂN (NẠP TIỀN + ADMIN) -->
  <div id="view-profile">
    <div class="main-container">
      
      <!-- ĐĂNG NHẬP / ĐĂNG KÝ -->
      <div id="auth-section">
        <div class="profile-auth-box">
          <div class="auth-tabs">
            <div class="auth-tab active" onclick="switchAuthTab('login')">Đăng Nhập</div>
            <div class="auth-tab" onclick="switchAuthTab('register')">Đăng Ký</div>
          </div>

          <div id="form-login" class="auth-form active">
            <input type="text" id="login-user" class="auth-input" placeholder="Tên đăng nhập (VD: admin)">
            <input type="password" id="login-pass" class="auth-input" placeholder="Mật khẩu (VD: 123456)">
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

      <!-- DASHBOARD KHI ĐÃ ĐĂNG NHẬP -->
      <div id="profile-dashboard">
        
        <!-- NẠP TIỀN -->
        <div class="dash-card">
          <div class="dash-title">💳 Nạp Tiền Vào Tài Khoản</div>
          <p style="font-size:12px; color:#94a3b8; margin-bottom:10px;">Chuyển khoản theo thông tin dưới đây, hệ thống sẽ tự động cộng tiền.</p>
          <div class="bank-info">
            <p>Ngân hàng: <span>MB Bank</span></p>
            <p>Số TK: <span>0123456789</span></p>
            <p>Chủ TK: <span>VANCHO STORE</span></p>
            <p>Nội dung: <span id="bank-memo">NAP TIEN</span></p>
          </div>
          <!-- Form giả lập nạp tiền để test -->
          <input type="number" id="deposit-amount" class="auth-input" placeholder="Nhập số tiền muốn nạp (VD: 50000)">
          <button class="btn-auth" style="background:#22c55e;" onclick="handleDeposit()">Giả Lập Nạp Tiền (Test)</button>
        </div>

        <!-- ADMIN PANEL (Chỉ hiện với Admin) -->
        <div class="dash-card" id="admin-panel">
          <div class="dash-title admin-title">👑 QUẢN TRỊ VIÊN</div>
          <input type="text" id="admin-username" class="auth-input" placeholder="Tên đăng nhập của khách">
          <input type="number" id="admin-amount" class="auth-input" placeholder="Số tiền (VD: 50000 hoặc -50000 để trừ)">
          <button class="btn-admin" onclick="adminChangeBalance()">Cập Nhật Số Dư</button>
        </div>

        <button class="btn-auth" style="background:#334155; margin-top:10px;" onclick="handleLogout()">Đăng Xuất</button>
      </div>
    </div>
  </div>

  <!-- BOTTOM NAV -->
  <div class="bottom-nav">
    <div class="nav-item active" id="nav-home" onclick="switchTab('home')">
      <div class="nav-icon">🔑</div><div>MUA KEY</div>
    </div>
    <div class="nav-item" onclick="alert('Chức năng đang phát triển!')">
      <div class="nav-icon">🎮</div><div>MUA ACC</div>
    </div>
    <div class="nav-item" id="nav-deposit" onclick="switchTab('profile')">
      <div class="nav-icon">💳</div><div>NẠP TIỀN</div>
    </div>
    <div class="nav-item" onclick="alert('Chức năng đang phát triển!')">
      <div class="nav-icon">🏆</div><div>TOP NẠP</div>
    </div>
    <div class="nav-item" id="nav-profile" onclick="switchTab('profile')">
      <div class="nav-icon">👤</div><div>CÁ NHÂN</div>
    </div>
  </div>

<script>
  let currentUser = null;
  let currentPrice = 50000;

  // Khôi phục phiên đăng nhập
  const savedUser = localStorage.getItem('vancho_user');
  if (savedUser) {
    currentUser = JSON.parse(savedUser);
    updateUI();
  }

  // Cập nhật giao diện Header
  function updateUI() {
    if(currentUser) {
      document.getElementById('user-name').innerHTML = currentUser.name + ' <span>✔</span>';
      document.getElementById('user-id').innerText = 'ID: ' + currentUser.username;
      document.getElementById('user-balance').innerText = currentUser.balance.toLocaleString('vi-VN') + 'đ';
      document.getElementById('user-avatar').innerText = currentUser.name.charAt(0).toUpperCase();
      document.getElementById('user-role').innerText = currentUser.role.toUpperCase();
      
      document.getElementById('auth-section').style.display = 'none';
      document.getElementById('profile-dashboard').style.display = 'block';

      // Kiểm tra quyền Admin
      if(currentUser.role === 'admin') {
        document.getElementById('admin-panel').style.display = 'block';
      } else {
        document.getElementById('admin-panel').style.display = 'none';
      }
    } else {
      document.getElementById('user-name').innerHTML = 'VANCHO STORE <span>✔</span>';
      document.getElementById('user-id').innerText = 'Chưa đăng nhập';
      document.getElementById('user-balance').innerText = '0đ';
      document.getElementById('user-role').innerText = 'GUEST';
      document.getElementById('user-avatar').innerText = 'V';
      
      document.getElementById('auth-section').style.display = 'block';
      document.getElementById('profile-dashboard').style.display = 'none';
    }
  }

  // API GỌI SERVER
  async function apiCall(endpoint, data) {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return await res.json();
  }

  // XỬ LÝ ĐĂNG NHẬP / ĐĂNG KÝ
  async function handleLogin() {
    const username = document.getElementById('login-user').value;
    const password = document.getElementById('login-pass').value;
    const res = await apiCall('/api/login', { username, password });
    
    if(res.success) {
      currentUser = res.user;
      localStorage.setItem('vancho_user', JSON.stringify(currentUser));
      updateUI();
      alert('Đăng nhập thành công!');
    } else {
      alert(res.message);
    }
  }

  async function handleRegister() {
    const name = document.getElementById('reg-name').value;
    const username = document.getElementById('reg-user').value;
    const password = document.getElementById('reg-pass').value;
    const res = await apiCall('/api/register', { name, username, password });
    
    if(res.success) {
      alert('Đăng ký thành công, hãy đăng nhập!');
      switchAuthTab('login');
    } else {
      alert(res.message);
    }
  }

  function handleLogout() {
    currentUser = null;
    localStorage.removeItem('vancho_user');
    updateUI();
    switchTab('home');
  }

  // NẠP TIỀN (GIẢ LẬP)
  async function handleDeposit() {
    const amount = parseInt(document.getElementById('deposit-amount').value);
    if(!amount || amount < 10000) return alert('Số tiền nạp tối thiểu là 10.000đ');
    
    const res = await apiCall('/api/deposit', { username: currentUser.username, amount });
    if(res.success) {
      currentUser.balance = res.newBalance;
      localStorage.setItem('vancho_user', JSON.stringify(currentUser));
      updateUI();
      alert('Nạp thành công ' + amount.toLocaleString('vi-VN') + 'đ!');
      document.getElementById('deposit-amount').value = '';
    }
  }

  // ADMIN CẬP NHẬT SỐ DƯ
  async function adminChangeBalance() {
    const targetUser = document.getElementById('admin-username').value;
    const amount = parseInt(document.getElementById('admin-amount').value);
    
    if(!targetUser || isNaN(amount)) return alert('Vui lòng nhập đúng thông tin!');

    const res = await apiCall('/api/admin/update-balance', { 
      adminUsername: currentUser.username, 
      targetUser, 
      amount 
    });

    if(res.success) {
      alert('Đã cập nhật số dư cho ' + targetUser);
      // Nếu admin tự cập nhật chính mình, load lại số dư
      if(targetUser === currentUser.username) {
        currentUser.balance = res.newBalance;
        localStorage.setItem('vancho_user', JSON.stringify(currentUser));
        updateUI();
      }
    } else {
      alert(res.message);
    }
  }

  // MUA HÀNG
  async function buyNow() {
    if(!currentUser) {
      alert('Vui lòng đăng nhập để mua hàng!');
      switchTab('profile');
      return;
    }

    if(currentUser.balance < currentPrice) {
      return alert('Số dư không đủ! Vui lòng nạp thêm tiền.');
    }

    if(!confirm('Xác nhận thanh toán ' + currentPrice.toLocaleString('vi-VN') + 'đ bằng số dư?')) return;

    const res = await apiCall('/api/buy', { username: currentUser.username, price: currentPrice });
    
    if(res.success) {
      currentUser.balance = res.newBalance;
      localStorage.setItem('vancho_user', JSON.stringify(currentUser));
      updateUI();
      alert('Mua thành công!\\nMã Key của bạn là: ' + res.key);
      switchTab('home');
    } else {
      alert(res.message);
    }
  }

  // ĐIỀU HƯỚNG TAB
  function switchTab(tab) {
    document.getElementById('view-home').style.display = 'none';
    document.getElementById('view-esign').style.display = 'none';
    document.getElementById('view-profile').style.display = 'none';
    
    document.getElementById('nav-home').classList.remove('active');
    document.getElementById('nav-profile').classList.remove('active');
    document.getElementById('nav-deposit').classList.remove('active');

    if(tab === 'home') {
      document.getElementById('view-home').style.display = 'block';
      document.getElementById('nav-home').classList.add('active');
    } else if(tab === 'profile') {
      document.getElementById('view-profile').style.display = 'block';
      document.getElementById('nav-profile').classList.add('active');
    }
    window.scrollTo(0, 0);
  }

  function goToEsign() {
    document.getElementById('view-home').style.display = 'none';
    document.getElementById('view-esign').style.display = 'block';
  }

  function selectPkg(el, price) {
    document.querySelectorAll('.package-item').forEach(item => item.classList.remove('active'));
    el.classList.add('active');
    currentPrice = price;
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
</script>
</body>
</html>`;

// ==========================================
// SERVER & API ROUTING
// ==========================================
const server = http.createServer(async (req, res) => {
  // Xử lý CORS (nếu cần thiết)
  res.setHeader('Access-Control-Allow-Origin', '*');
  
  // Nếu là request HTML
  if (req.method === 'GET' && req.url === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end(HTML);
  }

  // Xử lý API POST
  if (req.method === 'POST') {
    const body = await getBody(req);
    const db = getDB();
    res.setHeader('Content-Type', 'application/json');

    // 1. API ĐĂNG NHẬP
    if (req.url === '/api/login') {
      const user = db.users.find(u => u.username === body.username && u.password === body.password);
      if (user) return res.end(JSON.stringify({ success: true, user }));
      return res.end(JSON.stringify({ success: false, message: 'Sai tên đăng nhập hoặc mật khẩu!' }));
    }

    // 2. API ĐĂNG KÝ
    if (req.url === '/api/register') {
      if (db.users.find(u => u.username === body.username)) {
        return res.end(JSON.stringify({ success: false, message: 'Tên đăng nhập đã tồn tại!' }));
      }
      const newUser = {
        id: Date.now().toString(),
        username: body.username,
        password: body.password,
        name: body.name,
        balance: 0, // Đăng ký mới mặc định 0đ
        role: 'user'
      };
      db.users.push(newUser);
      saveDB(db);
      return res.end(JSON.stringify({ success: true }));
    }

    // 3. API NẠP TIỀN
    if (req.url === '/api/deposit') {
      const user = db.users.find(u => u.username === body.username);
      if (!user) return res.end(JSON.stringify({ success: false, message: 'Không tìm thấy user' }));
      
      user.balance += body.amount;
      saveDB(db);
      return res.end(JSON.stringify({ success: true, newBalance: user.balance }));
    }

    // 4. API MUA HÀNG (Trừ tiền & Trả Key)
    if (req.url === '/api/buy') {
      const user = db.users.find(u => u.username === body.username);
      if (!user) return res.end(JSON.stringify({ success: false, message: 'Không tìm thấy user' }));
      if (user.balance < body.price) return res.end(JSON.stringify({ success: false, message: 'Số dư không đủ!' }));
      if (db.keys.length === 0) return res.end(JSON.stringify({ success: false, message: 'Kho đã hết Key!' }));

      // Trừ tiền và lấy key
      user.balance -= body.price;
      const keyPurchased = db.keys.shift(); // Lấy key đầu tiên
      saveDB(db);
      return res.end(JSON.stringify({ success: true, newBalance: user.balance, key: keyPurchased }));
    }

    // 5. API ADMIN CẬP NHẬT SỐ DƯ
    if (req.url === '/api/admin/update-balance') {
      const admin = db.users.find(u => u.username === body.adminUsername);
      if (!admin || admin.role !== 'admin') {
        return res.end(JSON.stringify({ success: false, message: 'Bạn không có quyền Admin!' }));
      }
      
      const targetUser = db.users.find(u => u.username === body.targetUser);
      if (!targetUser) return res.end(JSON.stringify({ success: false, message: 'Không tìm thấy user cần sửa' }));

      targetUser.balance += body.amount;
      if (targetUser.balance < 0) targetUser.balance = 0; // Không cho âm tiền
      
      saveDB(db);
      return res.end(JSON.stringify({ success: true, newBalance: targetUser.balance }));
    }
  }

  // 404
  res.writeHead(404);
  res.end('Not Found');
});

server.listen(PORT, () => { console.log('Server đang chạy tại http://localhost:' + PORT); });
