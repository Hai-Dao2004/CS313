document.getElementById('login-form').addEventListener('submit', function (e) {
    e.preventDefault();
  
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
  
    if (username === 'admin' && password === '1234') {
      window.location.href = 'dashboard.html';
    } else {
      alert('Sai tài khoản hoặc mật khẩu!');
    }
  });
  
  // Xử lý khi bấm nút Register
  document.getElementById('register-btn').addEventListener('click', function () {
    // Điều hướng tới trang đăng ký (ví dụ: register.html)
    alert('Tính năng đang được xây dựng :>');
  });
  