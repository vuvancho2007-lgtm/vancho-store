const http = require('http');

const PORT = process.env.PORT || 3000;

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

  /* HERO */
  .hero { padding: 30px 20px 20px; display: flex; flex-direction: column; gap: 5px; }
  .hero-title { font-size: 24px; font-weight: 700; display: flex; align-items: center; gap: 10px; color: #fff; text-shadow: 0 0 10px rgba(255,255,255,0.2);}
  .hero-sub { font-size: 13px; color: #94a3b8; margin-left: 34px;}

  /* MAIN */
  .main-container { padding: 0 20px; }
  .section-box { background: #0d0f17; border: 1px solid #1f2230; border-radius: 20px; padding: 20px; margin-bottom: 20px; box-shadow: 0 10px 30px rgba(0,0,0,0.5); }
  .section-title { display: flex; align-items: center; gap: 10px; font-size: 16px; font-weight: 700; color: #fff; margin-bottom: 20px; }
  .title-pill { background: #00f0ff; color: #000; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: bold;}

  /* GRID HOME */
  .app-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 15px; }
  .app-card { background: rgba(30, 41, 59, 0.3); border: 1px solid #1f2230; border-radius: 15px; padding: 20px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 15px; cursor: pointer; transition: 0.2s; }
  .app-card:hover { border-color: #00f0ff; background: rgba(30, 41, 59, 0.6); }
  .app-icon-box { width: 50px; height: 50px; background: #0f172a; border-radius: 12px; border: 1px solid #334155; display: flex; justify-content: center; align-items: center; font-size: 20px;}
  .app-name { font-size: 14px; font-weight: bold; text-align: center; }

  /* TRANG CHI TIẾT ESIGN */
  #view-esign { display: none; }
  .back-btn { display: flex; align-items: center; justify-content: center; width: 40px; height: 40px; background: #1e293b; border-radius: 8px; cursor: pointer; margin-right: 15px;}
  .esign-header { display: flex; align-items: center; margin-bottom: 20px;}
  .esign-header .icon { width: 50px; height: 50px; background: #38bdf8; border-radius: 10px; display: flex; justify-content: center; align-items: center; color: #000; font-weight: bold; font-size: 20px;}
  
  .desc-box { background: rgba(30, 41, 59, 0.3); border: 1px solid #1f2230; border-radius: 12px; padding: 15px; font-size: 13px; line-height: 1.6; margin-bottom: 20px;}
  .desc-box h4 { color: #00f0ff; margin-bottom: 10px; display: flex; align-items: center; gap: 5px;}
  
  .vip-box { border: 1px solid #38bdf8; border-radius: 15px; padding: 20px; position: relative; background: rgba(56, 189, 248, 0.05);}
  .vip-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; border-bottom: 1px dashed #334155; padding-bottom: 15px;}
  .vip-title { color: #fff; font-weight: bold; font-size: 16px; display: flex; align-items: center; gap: 10px;}
  .vip-title span { background: #00f0ff; color: #000; padding: 2px 6px; border-radius: 4px; font-size: 10px;}
  .status-badge { color: #22c55e; font-size: 12px; border: 1px solid #22c55e; padding: 4px 10px; border-radius: 20px; background: rgba(34, 197, 94, 0.1);}
  
  .input-group { margin-bottom: 15px; }
  .input-group label { display: block; color: #cbd5e1; font-size: 13px; margin-bottom: 8px;}
  .input-group input { width: 100%; background: #0f172a; border: 1px solid #334155; padding: 12px 15px; border-radius: 8px; color: #fff; outline: none; font-size: 14px;}
  .input-group input:focus { border-color: #38bdf8; }
  .input-with-btn { display: flex; gap: 10px; }
  .btn-paste { background: #00f0ff; color: #000; border: none; padding: 0 20px; border-radius: 8px; font-weight: bold; cursor: pointer;}
  
  .btn-udid { width: 100%; background: linear-gradient(90deg, #b45309, #f59e0b); color: #fff; border: none; padding: 15px; border-radius: 8px; font-weight: bold; font-size: 16px; cursor: pointer; display: flex; justify-content: center; align-items: center; gap: 10px; box-shadow: 0 5px 15px rgba(245, 158, 11, 0.3);}
  
  /* CHỌN GÓI */
  .package-list { display: flex; flex-direction: column; gap: 10px; margin-top: 20px;}
  .package-item { display: flex; justify-content: space-between; align-items: center; background: #0f172a; border: 1px solid #1f2230; padding: 15px 20px; border-radius: 10px; cursor: pointer; transition: 0.2s;}
  .package-item:hover { border-color: #38bdf8; }
  .package-item.active { border-color: #00f0ff; background: rgba(0, 240, 255, 0.05); box-shadow: 0 0 10px rgba(0, 240, 255, 0.1);}
  .pkg-left h4 { color: #fff; font-size: 15px; margin-bottom: 5px;}
  .pkg-left span { color: #64748b; font-size: 12px; display: flex; align-items: center; gap: 5px;}
  .pkg-price { background: #1e293b; padding: 8px 15px; border-radius: 20px; font-weight: bold; color: #00f0ff; border: 1px solid #334155;}
  
  /* SỐ LƯỢNG & MUA */
  .checkout-bar { display: flex; justify-content: space-between; align-items: center; margin-top: 20px; }
  .qty-control { display: flex; align-items: center; background: #0f172a; border: 1px solid #334155; border-radius: 8px; overflow: hidden;}
  .qty-control button { background: transparent; border: none; color: #fff; width: 40px; height: 40px; font-size: 18px; cursor: pointer;}
  .qty-control input { width: 40px; background: transparent; border: none; color: #fff; text-align: center; font-size: 16px; font-weight: bold; outline: none;}
  
  .btn-buy-now { background: #38bdf8; color: #000; border: none; padding: 12px 30px; border-radius: 8px; font-size: 16px; font-weight: bold; cursor: pointer; flex: 1; margin-left: 15px;}

  /* VIEW PROFILE (MỚI) */
  #view-profile { display: none; }
  .profile-auth-box { background: #0d0f17; border: 1px solid #1f2230; border-radius: 12px; padding: 20px; margin-bottom: 20px;}
  .auth-tabs { display: flex; background: #07080d; border-radius: 8px; overflow: hidden; margin-bottom: 20px; border: 1px solid #1f2230;}
  .auth-tab { flex: 1; text-align: center; padding: 12px; font-size: 14px; font-weight: bold; cursor: pointer; color: #94a3b8; transition: 0.3s;}
  .auth-tab.active { background: #00b4d8; color: #fff; }
  .auth-form { display: none; }
  .auth-form.active { display: block; }
  .auth-input { width: 100%; background: #0f172a; border: 1px solid #334155; padding: 12px 15px; border-radius: 8px; color: #fff; outline: none; font-size: 14px; margin-bottom: 15px;}
  .auth-input:focus { border-color: #00f0ff; }
  .btn-auth { width: 100%; background: #00b4d8; color: #fff; border: none; padding: 14px; border-radius: 8px; font-weight: bold; font-size: 15px; cursor: pointer; display: flex; justify-content: center; align-items: center; gap: 8px;}
  .btn-auth:hover { background: #0096c7; }
  
  .form-row { display: flex; gap: 10px; margin-bottom: 15px;}
  .form-row .auth-input { margin-bottom: 0; }
  
  /* DASHBOARD PROFILE */
  #profile-dashboard { display: none; }
  .dash-card { background: #0d0f17; border: 1px solid #1f2230; border-radius: 12px; padding: 20px; margin-bottom: 20px; }
  .dash-title { font-size: 14px; color: #00f0ff; margin-bottom: 15px; display: flex; align-items: center; gap: 8px;}
  .gift-input-group { display: flex; gap: 10px; }
  .gift-input-group input { flex: 1; margin-bottom: 0; background: #07080d;}
  .btn-gift { background: #9333ea; color: #fff; border: none; padding: 0 20px; border-radius: 8px; font-weight: bold; cursor: pointer;}
  
  .stats-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
  .stat-item { background: #07080d; border: 1px solid #1f2230; border-radius: 8px; padding: 15px 10px; text-align: center; }
  .stat-icon { font-size: 18px; margin-bottom: 8px; }
  .stat-val { font-size: 16px; font-weight: bold; color: #fff; margin-bottom: 4px;}
  .stat-label { font-size: 10px; color: #64748b; text-transform: uppercase; }
  
  .ref-box { background: #07080d; border: 1px solid #1f2230; border-radius: 8px; padding: 12px 15px; font-size: 13px; color: #cbd5e1; margin-bottom: 15px; word-break: break-all;}
  .btn-copy-ref { width: 100%; background: #00b4d8; color: #fff; border: none; padding: 14px; border-radius: 8px; font-weight: bold; cursor: pointer;}
  .btn-logout { width: 100%; background: transparent; color: #ef4444; border: 1px solid #ef4444; padding: 14px; border-radius: 8px; font-weight: bold; cursor: pointer; margin-top: 10px;}

  /* BOTTOM NAV */
  .bottom-nav { position: fixed; bottom: 0; left: 0; right: 0; background: rgba(7, 8, 13, 0.95); backdrop-filter: blur(10px); display: flex; justify-content: space-around; padding: 10px 5px; border-top: 1px solid #1f2230; z-index: 100; }
  .nav-item { display: flex; flex-direction: column; align-items: center; gap: 5px; font-size: 10px; color: #94a3b8; cursor: pointer; }
  .nav-item.active { color: #00f0ff; }
  .nav-icon { font-size: 20px; }

  /* MODAL */
  .modal { display: none; position: fixed; inset: 0; background: rgba(0,0,0,0.8); z-index: 1000; justify-content: center; align-items: center;}
  .modal-content { background: #111827; padding: 30px; border-radius: 15px; border: 1px solid #38bdf8; text-align: center; width: 90%; max-width: 350px;}
</style>
</head>
<body>

  <div class="top-header">
    <div class="user-left">
      <div class="avatar-circle" id="user-avatar">V</div>
      <div class="user-info-top">
        <div class="user-name-top" id="user-name">VANCHO STORE <span>✔</span></div>
        <div class="user-id-top" id="user-id">ID: vanchostore</div>
      </div>
      <div class="action-toggles">
        <div class="toggle-btn">🇻🇳 VI</div>
        <div class="toggle-btn">🌙</div>
      </div>
    </div>
    <div class="user-right">
      <div class="balance-text">0đ</div>
      <div class="role-badge" id="user-role">CUSTOMER</div>
    </div>
  </div>

  <!-- VIEW 1: TRANG CHỦ -->
  <div id="view-home">
    <div class="hero">
      <div class="hero-title"><span style="color:#00f0ff; font-size:20px;">🔑</span> Mua Key Game</div>
      <div class="hero-sub">Hệ thống tự động cấp Key</div>
    </div>

    <div class="main-container">
      <div class="section-box">
        <div class="section-title">
          <span class="title-pill">AUTO</span> CHỌN ỨNG DỤNG
        </div>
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

  <!-- VIEW 2: CHI TIẾT ESIGN -->
  <div id="view-esign">
    <div class="main-container" style="padding-top: 20px;">
      
      <div class="esign-header">
        <div class="back-btn" onclick="goHome()">←</div>
        <div class="icon">E-Sign</div>
      </div>

      <div class="section-box" style="padding:15px;">
        <div class="desc-box">
          <h4>ℹ️ MÔ TẢ SẢN PHẨM</h4>
          • Hỗ Trợ Mọi Phiên Bản iOS ( 100K - 150K )<br>
          • Chứng Chỉ Có Thời Hạn Sử Dụng 12 Tháng<br>
          • Chứng Chỉ Sử Dụng Cho 01 Thiết Bị Duy Nhất<br>
          • Gói Này Bao Gồm File Chứng Chỉ Bả Link Cài App<br>
          • Hỗ Trợ Thiết Bị Ẩn Icloud và Bypass<br>
          • Hỗ Trợ Unban Xóa Bỏ Blacklist<br>
          • Hỗ Trợ JIT ( Yêu Cầu PC / Mac )<br>
          • Chứng Chỉ Dành Cho Tất Cả iPhone, iPad, iPod, AppleTV<br>
          • Miễn Phí Hỗ Trợ<br>
          • Nhận Bản Ứng Dụng Không Giới Hạn
        </div>

        <div class="vip-box">
          <div class="vip-header">
            <div class="vip-title">⚙️ CHỨNG CHỈ ESIGN VIP PRO <span>PRO</span></div>
            <div class="status-badge">Hoạt Động 100%</div>
          </div>
          <div style="font-size:12px; color:#94a3b8; margin-bottom:20px;">Ký IPA không giới hạn • Kháng thu hồi tối đa</div>
          
          <div class="input-group">
            <label>1️⃣ Đặt Tên Thiết Bị:</label>
            <input type="text" id="device-name" placeholder="Quang Huy" value="VANCHO STORE">
          </div>
          
          <div class="input-group">
            <label>2️⃣ Nhập UDID Thiết Bị:</label>
            <div class="input-with-btn">
              <input type="text" id="device-udid" placeholder="Nhập mã UDID">
              <button class="btn-paste" onclick="alert('Chức năng dán mã UDID đang phát triển!')">Dán</button>
            </div>
          </div>

          <button class="btn-udid" onclick="alert('Chức năng tự động lấy UDID đang phát triển!')">⚡ LẤY UDID</button>
        </div>
      </div>

      <div class="section-box" style="padding:15px;">
        <div class="section-title" style="font-size:14px; color:#cbd5e1; margin-bottom:15px;">🛒 CHỌN GÓI CHỨNG CHỈ</div>
        
        <div class="package-list">
          <div class="package-item active" onclick="selectPkg(this, 50000)">
            <div class="pkg-left">
              <h4>Không Bảo Hành</h4>
              <span>🔑 Kho: 6</span>
            </div>
            <div class="pkg-price">50.000đ</div>
          </div>
          <div class="package-item" onclick="selectPkg(this, 100000)">
            <div class="pkg-left">
              <h4>Bảo Hành 40 Ngày</h4>
              <span>🔑 Kho: 5</span>
            </div>
            <div class="pkg-price">100.000đ</div>
          </div>
          <div class="package-item" onclick="selectPkg(this, 150000)">
            <div class="pkg-left">
              <h4>Bảo Hành 300 Ngày</h4>
              <span>🔑 Kho: 3</span>
            </div>
            <div class="pkg-price">150.000đ</div>
          </div>
        </div>

        <div class="checkout-bar">
          <div class="qty-control">
            <button onclick="changeQty(-1)">-</button>
            <input type="text" id="qty" value="1" readonly>
            <button onclick="changeQty(1)">+</button>
          </div>
          <button class="btn-buy-now" onclick="buyNow()">Mua ngay</button>
        </div>
      </div>

    </div>
  </div>

  <!-- VIEW 3: TRANG CÁ NHÂN (MỚI) -->
  <div id="view-profile">
    <div class="main-container" style="padding-top: 20px;">
      
      <!-- KHU VỰC ĐĂNG NHẬP / ĐĂNG KÝ -->
      <div id="auth-section">
        <div class="profile-auth-box">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:20px;">
             <h3 style="font-size:16px; color:#fff;">Hệ Thống Tài Khoản Giao Diện Web</h3>
             <span style="font-size:10px; color:#00f0ff; border:1px solid #00f0ff; padding:2px 6px; border-radius:4px;">Web Member</span>
          </div>
          
          <div class="auth-tabs">
            <div class="auth-tab active" onclick="switchAuthTab('login')">Đăng Nhập</div>
            <div class="auth-tab" onclick="switchAuthTab('register')">Đăng Ký</div>
          </div>

          <!-- FORM ĐĂNG NHẬP -->
          <div id="form-login" class="auth-form active">
            <p style="font-size:12px; color:#94a3b8; margin-bottom:15px;">Nhập Số điện thoại/ID và mật khẩu của bạn để tiếp tục sử dụng dịch vụ.</p>
            <label style="font-size:11px; color:#cbd5e1; margin-bottom:5px; display:block;">SỐ ĐIỆN THOẠI HOẶC ID TÀI KHOẢN</label>
            <input type="text" id="login-id" class="auth-input" placeholder="Nhập SĐT hoặc ID tài khoản ...">
            
            <label style="font-size:11px; color:#cbd5e1; margin-bottom:5px; display:block;">MẬT KHẨU</label>
            <input type="password" id="login-pass" class="auth-input" placeholder="Nhập mật khẩu (từ 4 ký tự)...">
            
            <button class="btn-auth" onclick="handleLogin()">Đăng Nhập Tài Khoản</button>
          </div>

          <!-- FORM ĐĂNG KÝ -->
          <div id="form-register" class="auth-form">
            <p style="font-size:12px; color:#94a3b8; margin-bottom:15px;">Đăng ký tài khoản mới bằng Số điện thoại và mật khẩu để sử dụng dịch vụ trên trình duyệt ngoài Telegram.</p>
            
            <label style="font-size:11px; color:#cbd5e1; margin-bottom:5px; display:block;">SỐ ĐIỆN THOẠI HOẶC ID TÀI KHOẢN</label>
            <input type="text" id="reg-id" class="auth-input" placeholder="Nhập SĐT hoặc ID tài khoản ...">
            
            <div class="form-row">
              <div style="flex:1;">
                <label style="font-size:11px; color:#cbd5e1; margin-bottom:5px; display:block;">HỌ VÀ TÊN</label>
                <input type="text" id="reg-name" class="auth-input" placeholder="Họ và tên">
              </div>
              <div style="flex:1;">
                <label style="font-size:11px; color:#cbd5e1; margin-bottom:5px; display:block;">TÊN TÀI KHOẢN (USERNAME)</label>
                <input type="text" id="reg-username" class="auth-input" placeholder="Tên tài khoản">
              </div>
            </div>

            <label style="font-size:11px; color:#cbd5e1; margin-bottom:5px; display:block;">MẬT KHẨU</label>
            <input type="password" id="reg-pass" class="auth-input" placeholder="Nhập mật khẩu (từ 4 ký tự)...">
            
            <button class="btn-auth" onclick="handleRegister()">Đăng Ký Tài Khoản Mới</button>
          </div>
        </div>
      </div>

      <!-- KHU VỰC DASHBOARD KHI ĐÃ ĐĂNG NHẬP -->
      <div id="profile-dashboard">
        <!-- Mã Giftcode -->
        <div class="dash-card">
          <div class="dash-title">🎁 Mã Giftcode</div>
          <div class="gift-input-group">
            <input type="text" class="auth-input" placeholder="NHẬP MÃ GIFTCODE...">
            <button class="btn-gift" onclick="alert('Tính năng đang phát triển!')">Kích hoạt</button>
          </div>
        </div>

        <!-- Tổng quan tài khoản -->
        <div class="dash-card">
          <div class="dash-title">📊 Tổng Quan Tài Khoản</div>
          <div class="stats-grid">
            <div class="stat-item">
              <div class="stat-icon">🔑</div>
              <div class="stat-val">0</div>
              <div class="stat-label">SP đã mua</div>
            </div>
            <div class="stat-item">
              <div class="stat-icon">🛒</div>
              <div class="stat-val">0đ</div>
              <div class="stat-label">Tổng chi</div>
            </div>
            <div class="stat-item">
              <div class="stat-icon">💳</div>
              <div class="stat-val">0đ</div>
              <div class="stat-label">Tổng nạp</div>
            </div>
          </div>
        </div>

        <!-- Hệ thống giới thiệu -->
        <div class="dash-card">
          <div class="dash-title">🔗 Hệ Thống Giới Thiệu</div>
          <p style="font-size:12px; color:#cbd5e1; margin-bottom:15px;">Nhận ngay <span style="color:#00f0ff;">10%</span> hoa hồng khi người được bạn mời nạp tiền thành công.</p>
          <div class="ref-box" id="ref-link">https://t.me/nghixujn_bot?start=ref_981931307</div>
          <button class="btn-copy-ref" onclick="copyRef()">Copy Link Giới Thiệu</button>
          
          <button class="btn-logout" onclick="handleLogout()">Đăng Xuất</button>
        </div>
      </div>

    </div>
  </div>

  <!-- BOTTOM NAVIGATION -->
  <div class="bottom-nav">
    <div class="nav-item active" id="nav-home" onclick="switchTab('home')">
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
    <div class="nav-item" id="nav-profile" onclick="switchTab('profile')">
      <div class="nav-icon">👤</div>
      <div>CÁ NHÂN</div>
    </div>
  </div>

<script>
  let currentUser = JSON.parse(localStorage.getItem('vancho_user')) || null;
  let currentPrice = 50000;
  let currentQty = 1;

  // Kiểm tra trạng thái đăng nhập khi load trang
  function checkLogin() {
    if(currentUser) {
      // Cập nhật Header
      document.getElementById('user-name').innerHTML = currentUser.name + ' <span>✔</span>';
      document.getElementById('user-id').innerText = 'ID: ' + currentUser.id;
      document.getElementById('user-role').innerText = 'MEMBER';
      document.getElementById('user-role').style.color = '#22c55e';
      document.getElementById('user-role').style.borderColor = '#22c55e';
      document.getElementById('user-avatar').innerText = currentUser.name.charAt(0).toUpperCase();

      // Cập nhật UI Profile
      document.getElementById('auth-section').style.display = 'none';
      document.getElementById('profile-dashboard').style.display = 'block';
      document.getElementById('ref-link').innerText = 'https://t.me/nghixujn_bot?start=ref_' + currentUser.username;
    } else {
      // Chưa đăng nhập
      document.getElementById('auth-section').style.display = 'block';
      document.getElementById('profile-dashboard').style.display = 'none';
    }
  }

  // Chuyển đổi Tab (Mua Key / Cá nhân)
  function switchTab(tab) {
    document.getElementById('view-home').style.display = 'none';
    document.getElementById('view-esign').style.display = 'none';
    document.getElementById('view-profile').style.display = 'none';
    
    document.getElementById('nav-home').classList.remove('active');
    document.getElementById('nav-profile').classList.remove('active');

    if(tab === 'home') {
      document.getElementById('view-home').style.display = 'block';
      document.getElementById('nav-home').classList.add('active');
    } else if(tab === 'profile') {
      document.getElementById('view-profile').style.display = 'block';
      document.getElementById('nav-profile').classList.add('active');
      checkLogin(); // Refresh trạng thái
    }
    window.scrollTo(0, 0);
  }

  // Chuyển trang Esign
  function goToEsign() {
    document.getElementById('view-home').style.display = 'none';
    document.getElementById('view-esign').style.display = 'block';
    window.scrollTo(0, 0);
  }

  function goHome() {
    document.getElementById('view-esign').style.display = 'none';
    switchTab('home');
  }

  // Xử lý Đăng nhập / Đăng ký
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

  function handleLogin() {
    let id = document.getElementById('login-id').value.trim();
    let pass = document.getElementById('login-pass').value.trim();

    if(!id || pass.length < 4) {
      alert('Vui lòng nhập ID và mật khẩu (tối thiểu 4 ký tự)!');
      return;
    }

    // Giả lập đăng nhập thành công
    currentUser = {
      id: id,
      name: id, // Lấy ID làm tên hiển thị
      username: id,
    };
    localStorage.setItem('vancho_user', JSON.stringify(currentUser));
    alert('Đăng nhập thành công!');
    checkLogin();
  }

  function handleRegister() {
    let id = document.getElementById('reg-id').value.trim();
    let name = document.getElementById('reg-name').value.trim();
    let username = document.getElementById('reg-username').value.trim();
    let pass = document.getElementById('reg-pass').value.trim();

    if(!id || !name || !username || pass.length < 4) {
      alert('Vui lòng điền đầy đủ thông tin và mật khẩu từ 4 ký tự!');
      return;
    }

    // Giả lập đăng ký thành công
    currentUser = {
      id: id,
      name: name,
      username: username
    };
    localStorage.setItem('vancho_user', JSON.stringify(currentUser));
    alert('Đăng ký tài khoản thành công!');
    checkLogin();
  }

  function handleLogout() {
    if(confirm('Bạn có chắc chắn muốn đăng xuất?')) {
      localStorage.removeItem('vancho_user');
      currentUser = null;
      checkLogin();
    }
  }

  function copyRef() {
    let refLink = document.getElementById('ref-link').innerText;
    navigator.clipboard.writeText(refLink).then(() => {
      alert('Đã copy link giới thiệu!');
    });
  }

  // Xử lý mua hàng (Esign)
  function selectPkg(element, price) {
    document.querySelectorAll('.package-item').forEach(el => el.classList.remove('active'));
    element.classList.add('active');
    currentPrice = price;
  }

  function changeQty(val) {
    if (currentQty + val < 1) return;
    currentQty += val;
    document.getElementById('qty').value = currentQty;
  }

  function buyNow() {
    if(!currentUser) {
      alert('Vui lòng đăng nhập trước khi thanh toán!');
      switchTab('profile');
      return;
    }
    let total = currentPrice * currentQty;
    alert('Đã tạo đơn hàng thành công!\\nTổng tiền: ' + total.toLocaleString('vi-VN') + ' đ\\n\\n(Chức năng thanh toán tự động đang phát triển)');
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
