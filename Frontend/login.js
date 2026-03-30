const loginForm = document.getElementById("loginForm");
const message = document.getElementById("message");

const API_BASE = "http://localhost:5000";

loginForm.addEventListener("submit", async function (e) {
  e.preventDefault();

  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  try {
    const response = await fetch(`${API_BASE}/api/users/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ email, password })
    });

    const data = await response.json();
    console.log(data);
    if (response.ok) {
      message.textContent = "Login successful";

      // Save token if backend sends token
      localStorage.setItem("token", data.token);

      // Redirect to home page
      window.location.href = "home.html";
    } else {
      message.textContent = data.message || "Login failed";
    }
  } catch (error) {
    console.error("Error:", error);
    message.textContent = "Something went wrong";
  }
});