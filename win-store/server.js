const http = require('http');

const PORT = process.env.PORT || 3000;

const HTML = `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<title>LaiQHuy Shop - Clone</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Quicksand:wght@500;700&display=swap');
  
  *{box-sizing:border-box;margin:0;padding:0; font-family: 'Quicksand', sans-serif;}
  body { 
    background-color: #05050a; 
    color: #fff; 
    min-height: 100vh; 
    padding-bottom: 70px; /* Chừa chỗ cho thanh menu dưới */
    background-image: radial-gradient(circle at 50% 0%, #171a2b 0%, #05050a 70%);
  }
  a { text-decoration: none; color: inherit; }
  
  /* HEADER */
  .top-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 15px 20px;
    background: rgba(5, 5, 10, 0.8);
    backdrop-filter: blur(10px);
    position: sticky;
    top: 0;
    z-index: 100;
  }
  .user-left { display: flex; align-items: center; gap: 10px; }
  .avatar-circle {
    width: 45px; height: 45px;
    background: #111;
    border-radius: 50%;
    border: 2px solid #38bdf8;
    box-shadow: 0 0 10px rgba(56, 189, 248, 0.4);
  }
  .user-info-top { display: flex; flex-direction: column; }
  .user-name-top { font-weight: bold; font-size: 16px; display: flex; align-items: center; gap: 5px;}
  .user-name-top span { color: #38bdf8; font-size: 12px; }
  .user-id-top { font-size: 11px; color: #94a3b8; }
  
  .action-toggles { display: flex; gap: 8px; margin-left: 15px;}
  .toggle-btn { background: #1e293b; padding: 4px 10px; border-radius: 20px; font-size: 11px; font-weight: bold; display: flex; align-items: center; gap: 5px; border: 1px solid #334155;}
  
  .user-right { display: flex; flex-direction: column; align-items: flex-end; }
  .balance-text { color: #38bdf8; font-weight: bold; font-size: 18px; text-shadow: 0 0 10px rgba(56, 189, 248, 0.5);}
  .role-badge { font-size: 10px; color: #38bdf8; border: 1px solid #38bdf8; padding: 2px 6px; border-radius: 4px; margin-top: 5px; letter-spacing: 1px;}

  /* HERO SECTION */
  .hero {
    padding: 30px 20px 20px;
    display: flex;
    flex-direction: column;
    gap: 5px;
  }
  .hero-title { font-size: 24px; font-weight: 700; display: flex; align-items: center; gap: 10px; color: #fff; text-shadow: 0 0 10px rgba(255,255,255,0.2);}
  .hero-title img { width: 24px; }
  .hero-sub { font-size: 13px; color: #94a3b8; margin-left: 34px;}

  /* MAIN CONTENT */
  .main-container { padding: 0 20px; }
  .section-box {
    background: rgba(17, 24, 39, 0.6);
    border: 1px solid rgba(56, 189, 248, 0.2);
    border-radius: 20px;
    padding: 20px;
    box-shadow: 0 10px 30px rgba(0,0,0,0.5);
  }
  .section-title {
    display: flex; align-items: center; gap: 10px;
    font-size: 16px; font-weight: 700; color: #fff; margin-bottom: 20px;
  }
  .title-pill { background: #0ea5e9; padding: 4px 12px; border-radius: 20px; font-size: 12px;}

  /* GRID APP */
  .app-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 15px;
  }
  .app-card {
    background: rgba(30, 41, 59, 0.5);
    border: 1px solid #1e293b;
    border-radius: 15px;
    padding: 20px 10px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 15px;
    cursor: pointer;
    transition: 0.2s;
  }
  .app-card:hover { border-color: #38bdf8; background: rgba(30, 41, 59, 0.8); }
  .app-icon-box {
    width: 50px; height: 50px;
    background: #0f172a;
    border-radius: 12px;
    border: 1px solid #334155;
    box-shadow: inset 0 0 10px rgba(0,0,0,0.5);
    display: flex; justify-content: center; align-items: center;
  }
  .app-name { font-size: 12px; font-weight: bold; text-align: center; }

  /* BOTTOM NAV */
  .bottom-nav {
    position: fixed;
    bottom: 0; left: 0; right: 0;
    background: rgba(15, 23, 42, 0.95);
    backdrop-filter: blur(10px);
    display: flex;
    justify-content: space-around;
    padding: 10px 5px;
    border-top: 1px solid #1e293b;
    z-index: 100;
  }
  .nav-item {
    display: flex; flex-direction: column; align-items: center; gap: 5px;
    font-size: 10px; color: #94a3b8; cursor: pointer; transition: 0.2s;
  }
  .nav-item.active { color: #38bdf8; }
  .nav-item.active .nav-icon { text-shadow: 0 0 10px rgba(56, 189, 248, 0.8); }
  .nav-icon { font-size: 20px; }

  /* MODAL ĐĂNG NHẬP */
  .modal { display: none; position: fixed; inset: 0; background: rgba(0,0,0,0.8); z-index: 1000; justify-content: center; align-items: center;}
  .modal-content { background: #111827; padding: 30px; border-radius: 15px; border: 1px solid #38bdf8; text-align: center; width: 90%; max-width: 350px;}
  .btn-google { background: #fff; color: #333; padding: 12px 20px; border-radius: 8px; font-weight: bold; border: none; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 10px; width: 100%; margin-top: 20px;}

  /* Responsive cho điện thoại */
  @media (max-width: 768px) {
    .app-grid { grid-template-columns: repeat(2, 1fr); }
    .action-toggles { display: none; }
  }
</style>
</head>
<body>

  <!-- HEADER -->
  <div class="top-header">
    <div class="user-left">
      <div class="avatar-circle" id="user-avatar"></div>
      <div class="user-info-top">
        <div class="user-name-top" id="user-name">Khách <span>✔</span></div>
        <div class="user-id-top">ID: laiqhuyshop.site</div>
      </div>
      <div class="action-toggles">
        <div class="toggle-btn">🇻🇳 VI</div>
        <div class="toggle-btn">🌙</div>
        <div class="toggle-btn">🔥 Tin tức</div>
      </div>
    </div>
    <div class="user-right">
      <div class="balance-text">0đ</div>
      <div class="role-badge" id="user-role">CUSTOMER</div>
    </div>
  </div>

  <!-- HERO -->
  <div class="hero">
    <div class="hero-title">
      <span style="color:#38bdf8; font-size:20px;">🔑</span> Mua Key Game
    </div>
    <div class="hero-sub">Hệ thống tự động cấp Key</div>
  </div>

  <!-- MAIN CONTENT -->
  <div class="main-container">
    <div class="section-box">
      <div class="section-title">
        <span class="title-pill">AUTO</span> CHỌN ỨNG DỤNG
      </div>
      
      <div class="app-grid">
        <!-- App 1 -->
        <div class="app-card" onclick="alert('Chức năng đang phát triển!')">
          <div class="app-icon-box"></div>
          <div class="app-name">Chứng Chỉ Esign</div>
        </div>
        <!-- App 2 -->
        <div class="app-card" onclick="alert('Chức năng đang phát triển!')">
          <div class="app-icon-box"></div>
          <div class="app-name">FREE FIRE</div>
        </div>
        <!-- App 3 -->
        <div class="app-card" onclick="alert('Chức năng đang phát triển!')">
          <div class="app-icon-box"></div>
          <div class="app-name">Liên Quân</div>
        </div>
        <!-- App 4 -->
        <div class="app-card" onclick="alert('Chức năng đang phát triển!')">
          <div class="app-icon-box"></div>
          <div class="app-name">8 Ball Pool</div>
        </div>
      </div>
    </div>
  </div>

  <!-- BOTTOM NAVIGATION -->
  <div class="bottom-nav">
    <div class="nav-item active">
      <div class="nav-icon">🔑</div>
      <div>MUA KEY</div>
    </div>
    <div class="nav-item" onclick="alert('Chức năng đang phát triển!')">
      <div class="nav-icon">🎮</div>
      <div>MUA ACC</div>
    </div>
    <div class="nav-item" onclick="alert('Chức năng đang phát triển!')">
      <div class="nav-icon">💳</div>
      <div>NẠP TIỀN</div>
    </div>
    <div class="nav-item" onclick="alert('Chức năng đang phát triển!')">
      <div class="nav-icon">🏆</div>
      <div>TOP NẠP</div>
    </div>
    <div class="nav-item" onclick="alert('Chức năng đang phát triển!')">
      <div class="nav-icon">🎁</div>
      <div>NHẬN KEY</div>
    </div>
    <div class="nav-item" onclick="openLogin()">
      <div class="nav-icon">👤</div>
      <div>CÁ NHÂN</div>
    </div>
  </div>

  <!-- MODAL ĐĂNG NHẬP -->
  <div id="loginModal" class="modal">
    <div class="modal-content">
      <h3 style="color:#38bdf8; margin-bottom:10px;">Đăng Nhập</h3>
      <p style="color:#94a3b8; font-size:13px;">Vui lòng đăng nhập để sử dụng</p>
      <button class="btn-google" onclick="fakeLogin()">
        <img src="https://upload.wikimedia.org/wikipedia/commons/5/53/Google_%22G%22_Logo.svg" width="18"> Đăng nhập Gmail
      </button>
      <button style="background:transparent; border:none; color:#ef4444; margin-top:15px; cursor:pointer;" onclick="document.getElementById('loginModal').style.display='none'">Đóng</button>
    </div>
  </div>

<script>
  let user = localStorage.getItem('user_email');

  function checkLogin() {
    if(user) {
      document.getElementById('user-name').innerHTML = user.split('@')[0] + ' <span>✔</span>';
      document.getElementById('user-role').innerText = 'MEMBER';
      document.getElementById('user-role').style.color = '#22c55e';
      document.getElementById('user-role').style.borderColor = '#22c55e';
    }
  }

  function openLogin() {
    if(user) {
      if(confirm('Bạn đã đăng nhập. Bạn có muốn đăng xuất?')) {
        localStorage.removeItem('user_email');
        window.location.reload();
      }
    } else {
      document.getElementById('loginModal').style.display = 'flex';
    }
  }

  function fakeLogin() {
    let email = prompt("Nhập Gmail để đăng nhập (Demo):", "quanghuy@gmail.com");
    if(email && email.includes('@')) {
      localStorage.setItem('user_email', email);
      window.location.reload();
    }
  }

  window.onload = checkLogin;
</script>
</body>
</html>`;

const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(HTML);
});

server.listen(PORT, () => { console.log('Web dang chay!'); });
