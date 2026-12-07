const loginForm = document.querySelector("#login-form");
const registerForm = document.querySelector("#register-form");
const message = document.querySelector("#auth-message");

async function submitJson(url, body) {
  const response = await fetch(url, {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error || "The request could not be completed.");
  }
  return result;
}

function showMessage(text) {
  message.textContent = text;
}

if (loginForm) {
  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const formData = new FormData(loginForm);
    const button = loginForm.querySelector('button[type="submit"]');
    button.disabled = true;
    showMessage("");

    try {
      await submitJson("/api/auth/login", {
        email: formData.get("email"),
        password: formData.get("password"),
      });
      window.location.assign("/dashboard.html");
    } catch (error) {
      showMessage(error.message);
    } finally {
      button.disabled = false;
    }
  });
}

if (registerForm) {
  registerForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const formData = new FormData(registerForm);
    const password = formData.get("password");
    const confirmPassword = formData.get("confirmPassword");

    if (password !== confirmPassword) {
      showMessage("Passwords do not match.");
      return;
    }

    const button = registerForm.querySelector('button[type="submit"]');
    button.disabled = true;
    showMessage("");

    try {
      await submitJson("/api/auth/register", {
        name: formData.get("name"),
        email: formData.get("email"),
        password,
      });
      window.location.assign("/dashboard.html");
    } catch (error) {
      showMessage(error.message);
    } finally {
      button.disabled = false;
    }
  });
}
