const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const DB_FILE = path.join(__dirname, 'db.json');

// ==========================================
// CẤU HÌNH TỶ LỆ CHIẾT KHẤU (CARD RATE)
// Bạn có thể chỉnh sửa trực tiếp tại đây
// ==========================================
const CARD_RATES = {
  VIETTEL: 0.18, // Chiết khấu 18% (Thực nhận 82%)
  GARENA: 0.20   // Chiết khấu 20% (Thực nhận 80%)
};
// Mệnh giá thẻ hỗ trợ
const CARD_AMOUNTS = [10000, 20000, 30000, 50000, 100000, 200000, 300000, 500000, 1000000];

// Khởi tạo Database nếu chưa có
if (!fs.existsSync(DB_FILE)) {
  const initialData = {
    users: [
      { id: "admin", username: "admin", password: "123456", name: "Quản Trị Viên", balance: 9999999, role: "admin" },
      { id: "user1", username: "khachhang", password: "123456", name: "Khách Hàng", balance: 50000, role: "user" }
    ],
    keys: ["ESIGN-KEY-1234", "ESIGN-KEY-5678"],
    history: [] // Lịch sử nạp tiền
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
  .user-right { display: flex; flex-direction: column; align-items: flex-end; }
  .balance-text { color: #00f0ff; font-weight: bold; font-size: 18px; text-shadow: 0 0 10px rgba(0, 240, 255, 0.5);}
  .role-badge { font-size: 10px; color: #00f0ff; border: 1px solid #00f0ff; padding: 2px 6px; border-radius: 4px; margin-top: 5px; letter-spacing: 1px;}

  /* MAIN */
  .main-container { padding: 20px; }
  .section-box { background: #0d0f17; border: 1px solid #1f2230; border-radius: 20px; padding: 20px; margin-bottom: 20px; box-shadow: 0 10px 30px rgba(0,0,0,0.5); }
  .section-title { display: flex; align-items: center; gap: 10px; font-size: 16px; font-weight: 700; color: #fff; margin-bottom: 20px; }
  
  /* HOME */
  .app-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 15px; }
  .app-card { background: rgba(30, 41, 59, 0.3); border: 1px solid #1f2230; border-radius: 15px; padding: 20px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 15px; cursor: pointer; transition: 0.2s; }
  .app-card:hover { border-color: #00f0ff; background: rgba(30, 41, 59, 0.6); }
  .app-icon-box { width: 50px; height: 50px; background: #0f172a; border-radius: 12px; border: 1px solid #334155; display: flex; justify-content: center; align-items: center; font-size: 20px;}
  .app-name { font-size: 14px; font-weight: bold; text-align: center; }

  /* VIEW NẠP TIỀN */
  #view-deposit { display: none; }
  .deposit-tabs { display: flex; background: #07080d; border-radius: 8px; overflow: hidden; margin-bottom: 20px; border: 1px solid #1f2230;}
  .deposit-tab { flex: 1; text-align: center; padding: 12px; font-size: 14px; font-weight: bold; cursor: pointer; color: #94a3b8; }
  .deposit-tab.active { background: #f59e0b; color: #fff; } /* Màu cam giống ảnh */
  
  .deposit-form { display: none; }
  .deposit-form.active { display: block; }

  .input-group { margin-bottom: 15px; }
  .input-group label { display: block; color: #cbd5e1; font-size: 13px; margin-bottom: 8px;}
  .input-group input, .input-group select { width: 100%; background: #0f172a; border: 1px solid #334155; padding: 12px 15px; border-radius: 8px; color: #fff; outline: none; font-size: 14px;}
  
  .btn-submit { width: 100%; background: #f59e0b; color: #fff; border: none; padding: 15px; border-radius: 8px; font-size: 16px; font-weight: bold; cursor: pointer; margin-top: 10px;}

  .bank-info { background: #07080d; padding: 15px; border-radius: 8px; border: 1px dashed #f59e0b; margin-bottom: 15px; }
  .bank-info p { font-size: 14px; margin-bottom: 5px; }
  .bank-info span { color: #00f0ff; font-weight: bold;}

  /* LỊCH SỬ NẠP */
  .history-list { max-height: 300px; overflow-y: auto; }
  .history-item { display: flex; justify-content: space-between; align-items: center; background: #07080d; padding: 12px 15px; border-radius: 8px; margin-bottom: 10px; border: 1px solid #1f2230;}
  .history-item .info { font-size: 13px; }
  .history-item .status { font-size: 12px; font-weight: bold; }
  .status-pending { color: #f59e0b; }
  .status-success { color: #22c55e; }
  .status-failed { color: #ef4444; }

  /* AUTH */
  #view-profile { display: none; }
  .profile-auth-box { background: #0d0f17; border: 1px solid #1f2230; border-radius: 12px; padding: 20px; }
  .auth-tabs { display: flex; background: #07080d; border-radius: 8px; overflow: hidden; margin-bottom: 20px; border: 1px solid #1f2230;}
  .auth-tab { flex: 1; text-align: center; padding: 12px; font-size: 14px; font-weight: bold; cursor: pointer; color: #94a3b8; }
  .auth-tab.active { background: #00b4d8; color: #fff; }
  .auth-form { display: none; }
  .auth-form.active { display: block; }
  .auth-input { width: 100%; background: #0f172a; border: 1px solid #334155; padding: 12px 15px; border-radius: 8px; color: #fff; outline: none; font-size: 14px; margin-bottom: 15px;}
  .btn-auth { width: 100%; background: #00b4d8; color: #fff; border: none; padding: 14px; border-radius: 8px; font-weight: bold; font-size: 15px; cursor: pointer; }
  
  /* DASHBOARD & ADMIN */
  #profile-dashboard { display: none; }
  .dash-card { background: #0d0f17; border: 1px solid #1f2230; border-radius: 12px; padding: 20px; margin-bottom: 20px; }
  .dash-title { font-size: 14px; color: #00f0ff; margin-bottom: 15px; display: flex; align-items: center; gap: 8px;}
  
  #admin-panel { display: none; border: 1px solid #ef4444; }
  .admin-title { color: #ef4444; }
  .admin-request-item { background: #07080d; padding: 10px; border-radius: 8px; margin-bottom: 8px; display: flex; justify-content: space-between; align-items: center; font-size: 12px; border: 1px solid #1f2230;}
  .btn-approve { background: #22c55e; color: #fff; border: none; padding: 5px 10px; border-radius: 5px; cursor: pointer; font-weight: bold;}
  .btn-reject { background: #ef4444; color: #fff; border: none; padding: 5px 10px; border-radius: 5px; cursor: pointer; font-weight: bold; margin-left: 5px;}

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

  <!-- VIEW 2: NẠP TIỀN (MỚI) -->
  <div id="view-deposit">
    <div class="main-container">
      <div class="section-box">
        <div class="deposit-tabs">
          <div class="deposit-tab active" onclick="switchDepositTab('bank')">🏦 Nạp Ngân Hàng</div>
          <div class="deposit-tab" onclick="switchDepositTab('card')">💳 Nạp Thẻ</div>
        </div>

        <!-- TAB NẠP NGÂN HÀNG -->
        <div id="form-bank" class="deposit-form active">
          <p style="font-size:12px; color:#94a3b8; margin-bottom:15px;">Chuyển khoản theo thông tin dưới đây, hệ thống sẽ tự động cộng tiền.</p>
          <div class="bank-info">
            <p>Ngân hàng: <span>MB Bank</span></p>
            <p>Số TK: <span>0123456789</span></p>
            <p>Chủ TK: <span>VANCHO STORE</span></p>
            <p>Nội dung: <span id="bank-memo">NAP TIEN</span></p>
          </div>
          <input type="number" id="deposit-amount" class="auth-input" placeholder="Nhập số tiền muốn nạp (VD: 50000)">
          <button class="btn-submit" onclick="handleDeposit()">Giả Lập Nạp Tiền (Test)</button>
        </div>

        <!-- TAB NẠP THẺ -->
        <div id="form-card" class="deposit-form">
          <p style="font-size:12px; color:#94a3b8; margin-bottom:15px;">Gạch thẻ tự động, xử lý nhanh trong 3-10 giây.</p>
          
          <div class="input-group">
            <label>1. Chọn nhà mạng</label>
            <select id="card-telco">
              <option value="VIETTEL">Viettel (Chiết khấu 18%)</option>
              <option value="GARENA">Garena (Chiết khấu 20%)</option>
            </select>
          </div>

          <div class="input-group">
            <label>2. Chọn mệnh giá</label>
            <select id="card-amount">
              <!-- Sẽ được điền bằng JS -->
            </select>
          </div>

          <div class="input-group">
            <label>3. Nhập Serial</label>
            <input type="text" id="card-serial" placeholder="Nhập serial trên thẻ cào...">
          </div>
          <div class="input-group">
            <label>4. Nhập Mã Thẻ</label>
            <input type="text" id="card-code" placeholder="Nhập mã trên thẻ cào...">
          </div>

          <div style="background: rgba(245, 158, 11, 0.1); border: 1px solid #f59e0b; padding: 10px; border-radius: 8px; margin-bottom: 15px; font-size: 13px; color: #f59e0b;">
            ⚠️ Quy định: Vui lòng chọn đúng mệnh giá. Sai mệnh giá sẽ bị phạt thẻ và không được cộng tiền!
          </div>

          <div style="text-align: right; font-size: 14px; margin-bottom: 10px;">
            Thực nhận: <span id="card-received" style="color: #00f0ff; font-weight: bold;">0đ</span>
          </div>

          <button class="btn-submit" onclick="handleCardDeposit()">🚀 NẠP THẺ</button>
        </div>
      </div>

      <!-- LỊCH SỬ NẠP -->
      <div class="section-box">
        <div class="section-title">📜 Lịch Sử Nạp Của Bạn</div>
        <div class="history-list" id="history-list">
          <!-- Sẽ được điền bằng JS -->
        </div>
      </div>
    </div>
  </div>

  <!-- VIEW 3: CÁ NHÂN / ADMIN -->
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

      <!-- DASHBOARD -->
      <div id="profile-dashboard">
        <!-- ADMIN PANEL -->
        <div class="dash-card" id="admin-panel">
          <div class="dash-title admin-title">👑 QUẢN TRỊ VIÊN</div>
          <p style="font-size:12px; color:#94a3b8; margin-bottom:10px;">Duyệt yêu cầu nạp tiền (nếu có).</p>
          <div id="admin-requests"></div>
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
    <div class="nav-item" id="nav-deposit" onclick="switchTab('deposit')">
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

  // Khôi phục phiên đăng nhập
  const savedUser = localStorage.getItem('vancho_user');
  if (savedUser) {
    currentUser = JSON.parse(savedUser);
    updateUI();
  }

  // Khởi tạo danh sách mệnh giá
  function initCardOptions() {
    const select = document.getElementById('card-amount');
    const amounts = [10000, 20000, 30000, 50000, 100000, 200000, 300000, 500000, 1000000];
    select.innerHTML = amounts.map(a => `<option value="${a}">${a.toLocaleString('vi-VN')}đ</option>`).join('');
    updateReceivedAmount();
  }

  // Tính toán số tiền thực nhận
  function updateReceivedAmount() {
    const telco = document.getElementById('card-telco').value;
    const amount = parseInt(document.getElementById('card-amount').value);
    let rate = 0;
    if (telco === 'VIETTEL') rate = 0.18;
    else if (telco === 'GARENA') rate = 0.20;
    
    const received = amount * (1 - rate);
    document.getElementById('card-received').innerText = received.toLocaleString('vi-VN') + 'đ';
  }

  document.getElementById('card-telco')?.addEventListener('change', updateReceivedAmount);
  document.getElementById('card-amount')?.addEventListener('change', updateReceivedAmount);

  // Cập nhật UI
  function updateUI() {
    if(currentUser) {
      document.getElementById('user-name').innerHTML = currentUser.name + ' <span>✔</span>';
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
      document.getElementById('user-name').innerHTML = 'VANCHO STORE <span>✔</span>';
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

  // ĐĂNG NHẬP / ĐĂNG KÝ
  async function handleLogin() {
    const username = document.getElementById('login-user').value;
    const password = document.getElementById('login-pass').value;
    const res = await apiCall('/api/login', { username, password });
    if(res.success) {
      currentUser = res.user;
      localStorage.setItem('vancho_user', JSON.stringify(currentUser));
      updateUI();
      alert('Đăng nhập thành công!');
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
    localStorage.removeItem('vancho_user');
    updateUI();
    switchTab('home');
  }

  // CHUYỂN TAB NẠP TIỀN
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

  // XỬ LÝ NẠP TIỀN
  async function handleDeposit() {
    if(!currentUser) return alert('Vui lòng đăng nhập!');
    const amount = parseInt(document.getElementById('deposit-amount').value);
    if(!amount || amount < 10000) return alert('Số tiền nạp tối thiểu là 10.000đ');
    
    const res = await apiCall('/api/deposit', { username: currentUser.username, amount });
    if(res.success) {
      currentUser.balance = res.newBalance;
      localStorage.setItem('vancho_user', JSON.stringify(currentUser));
      updateUI();
      alert('Nạp thành công ' + amount.toLocaleString('vi-VN') + 'đ!');
      document.getElementById('deposit-amount').value = '';
      loadHistory();
    }
  }

  // XỬ LÝ NẠP THẺ (GỬI YÊU CẦU LÊN SERVER)
  async function handleCardDeposit() {
    if(!currentUser) return alert('Vui lòng đăng nhập!');
    const telco = document.getElementById('card-telco').value;
    const amount = parseInt(document.getElementById('card-amount').value);
    const serial = document.getElementById('card-serial').value.trim();
    const code = document.getElementById('card-code').value.trim();

    if(!serial || !code) return alert('Vui lòng nhập đầy đủ Serial và Mã thẻ!');

    const res = await apiCall('/api/card-deposit', { 
      username: currentUser.username, telco, amount, serial, code 
    });

    if(res.success) {
      alert(res.message);
      document.getElementById('card-serial').value = '';
      document.getElementById('card-code').value = '';
      loadHistory();
    } else {
      alert(res.message);
    }
  }

  // ADMIN DUYỆT YÊU CẦU
  async function loadAdminRequests() {
    const res = await apiCall('/api/admin/get-requests', { adminUsername: currentUser.username });
    const container = document.getElementById('admin-requests');
    if(res.success && res.requests.length > 0) {
      container.innerHTML = res.requests.map(r => `
        <div class="admin-request-item">
          <div>
            <div><b>${r.username}</b> - ${r.amount.toLocaleString('vi-VN')}đ</div>
            <div style="font-size:10px; color:#94a3b8;">${r.telco} | ${r.serial}</div>
          </div>
          <div>
            <button class="btn-approve" onclick="approveRequest('${r.id}', true)">Duyệt</button>
            <button class="btn-reject" onclick="approveRequest('${r.id}', false)">Từ chối</button>
          </div>
        </div>
      `).join('');
    } else {
      container.innerHTML = '<p style="font-size:12px; color:#64748b;">Không có yêu cầu nào.</p>';
    }
  }

  async function approveRequest(requestId, isApproved) {
    if(!confirm('Xác nhận?')) return;
    const res = await apiCall('/api/admin/approve-request', { 
      adminUsername: currentUser.username, requestId, isApproved 
    });
    if(res.success) {
      alert(res.message);
      loadAdminRequests();
    } else alert(res.message);
  }

  // TẢI LỊCH SỬ
  async function loadHistory() {
    if(!currentUser) return;
    const res = await apiCall('/api/get-history', { username: currentUser.username });
    const container = document.getElementById('history-list');
    if(res.success && res.history.length > 0) {
      container.innerHTML = res.history.map(h => `
        <div class="history-item">
          <div class="info">
            <b>${h.type}</b><br>
            <span style="font-size:11px; color:#94a3b8;">${h.date}</span>
          </div>
          <div style="text-align:right;">
            <div style="font-weight:bold; color:${h.status === 'success' ? '#22c55e' : '#f59e0b'};">+${h.amount.toLocaleString('vi-VN')}đ</div>
            <div class="status status-${h.status}">${h.status === 'success' ? 'Thành công' : 'Chờ duyệt'}</div>
          </div>
        </div>
      `).join('');
    } else {
      container.innerHTML = '<p style="font-size:12px; color:#64748b;">Chưa có giao dịch nào.</p>';
    }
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

  function goToEsign() {
    document.getElementById('view-home').style.display = 'none';
    document.getElementById('view-esign').style.display = 'block';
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

  window.onload = () => { initCardOptions(); };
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
        id: Date.now().toString(), username: body.username, password: body.password,
        name: body.name, balance: 0, role: 'user'
      };
      db.users.push(newUser);
      saveDB(db);
      return res.end(JSON.stringify({ success: true }));
    }

    // 3. API NẠP TIỀN (GIẢ LẬP)
    if (req.url === '/api/deposit') {
      const user = db.users.find(u => u.username === body.username);
      if (!user) return res.end(JSON.stringify({ success: false, message: 'Không tìm thấy user' }));
      
      user.balance += body.amount;
      db.history.push({
        id: Date.now().toString(),
        username: user.username,
        type: 'Nạp Ngân Hàng',
        amount: body.amount,
        date: new Date().toLocaleString('vi-VN'),
        status: 'success'
      });
      saveDB(db);
      return res.end(JSON.stringify({ success: true, newBalance: user.balance }));
    }

    // 4. API NẠP THẺ (GỬI YÊU CẦU)
    if (req.url === '/api/card-deposit') {
      const user = db.users.find(u => u.username === body.username);
      if (!user) return res.end(JSON.stringify({ success: false, message: 'Không tìm thấy user' }));

      const rate = CARD_RATES[body.telco] || 0.2;
      const received = body.amount * (1 - rate);

      // Tạo yêu cầu chờ duyệt
      const newRequest = {
        id: Date.now().toString(),
        username: user.username,
        telco: body.telco,
        amount: received,
        serial: body.serial,
        code: body.code,
        date: new Date().toLocaleString('vi-VN'),
        status: 'pending'
      };

      // Lưu vào lịch sử chung (để admin duyệt)
      db.history.push({
        ...newRequest,
        type: 'Nạp Thẻ (' + body.telco + ')'
      });
      saveDB(db);
      
      return res.end(JSON.stringify({ 
        success: true, 
        message: 'Đã gửi yêu cầu nạp thẻ! Vui lòng chờ Admin duyệt.' 
      }));
    }

    // 5. API LẤY LỊCH SỬ
    if (req.url === '/api/get-history') {
      const userHistory = db.history.filter(h => h.username === body.username).reverse();
      return res.end(JSON.stringify({ success: true, history: userHistory }));
    }

    // 6. API ADMIN LẤY YÊU CẦU CHỜ DUYỆT
    if (req.url === '/api/admin/get-requests') {
      const admin = db.users.find(u => u.username === body.adminUsername);
      if (!admin || admin.role !== 'admin') {
        return res.end(JSON.stringify({ success: false, message: 'Không có quyền!' }));
      }
      const requests = db.history.filter(h => h.status === 'pending');
      return res.end(JSON.stringify({ success: true, requests }));
    }

    // 7. API ADMIN DUYỆT YÊU CẦU
    if (req.url === '/api/admin/approve-request') {
      const admin = db.users.find(u => u.username === body.adminUsername);
      if (!admin || admin.role !== 'admin') {
        return res.end(JSON.stringify({ success: false, message: 'Không có quyền!' }));
      }

      const request = db.history.find(h => h.id === body.requestId);
      if (!request) return res.end(JSON.stringify({ success: false, message: 'Không tìm thấy yêu cầu!' }));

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
      return res.end(JSON.stringify({ success: true, message: 'Đã xử lý yêu cầu!' }));
    }
  }

  res.writeHead(404);
  res.end('Not Found');
});

server.listen(PORT, () => { console.log('Server đang chạy tại http://localhost:' + PORT); });
