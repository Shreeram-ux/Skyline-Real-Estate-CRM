document.getElementById('loginForm').addEventListener('submit', async function(event) {
  event.preventDefault();
  const message = document.getElementById('loginMessage');
  message.textContent = 'Checking login...';
  message.className = 'message';
  try {
    const result = await apiRequest('/auth/login', {
      method: 'POST',
      body: { email: document.getElementById('email').value, password: document.getElementById('password').value }
    });
    localStorage.setItem('skylineToken', result.token);
    localStorage.setItem('skylineUser', JSON.stringify(result.user));
    window.location.href = '/index.html#dashboard';
  } catch (error) {
    message.textContent = error.message;
    message.className = 'message error';
  }
});
