(function () {
  "use strict";
  const data = window.HousingData;
  if (!data) return;

  document.querySelectorAll("[data-toggle-password]").forEach((button) => {
    button.addEventListener("click", () => {
      const input = document.getElementById(button.dataset.togglePassword);
      if (!input) return;
      const visible = input.type === "password";
      input.type = visible ? "text" : "password";
      button.textContent = visible ? "Hide" : "Show";
      button.setAttribute("aria-label", `${visible ? "Hide" : "Show"} password`);
      button.setAttribute("aria-pressed", String(visible));
    });
  });

  const registration = document.getElementById("register-form");
  if (registration) {
    registration.addEventListener("submit", (event) => {
      event.preventDefault();
      const error = document.getElementById("register-error");
      error.hidden = true;
      if (!registration.reportValidity()) return;
      const values = new FormData(registration);
      if (values.get("password") !== values.get("confirmPassword")) {
        error.textContent = "Your passwords do not match. Please check both password fields.";
        error.hidden = false;
        return;
      }
      const account = {
        name: String(values.get("name")).trim(),
        email: String(values.get("email")).trim().toLowerCase(),
        phone: String(values.get("phone")).trim(),
        role: String(values.get("role"))
      };
      const accounts = data.storage.read("eh-users", []);
      if (accounts.some((existing) => existing.email === account.email)) {
        error.textContent = "A demo account with this email already exists. Please sign in instead.";
        error.hidden = false;
        return;
      }
      if (!data.storage.write("eh-users", accounts.concat(account)) || !data.storage.write("eh-profile", account)) {
        error.textContent = "Your demo profile could not be saved. Check available browser storage and try again.";
        error.hidden = false;
        return;
      }
      location.href = `login.html?registered=${encodeURIComponent(account.email)}`;
    });
  }

  const profileForm = document.getElementById("profile-form");
  if (profileForm) {
    const profile = data.storage.read("eh-profile", data.storage.read("eh-session", null));
    if (profile) {
      ["name", "email", "phone", "role"].forEach((key) => {
        if (profileForm.elements.namedItem(key) && profile[key]) profileForm.elements.namedItem(key).value = profile[key];
      });
    }
    profileForm.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!profileForm.reportValidity()) return;
      const values = new FormData(profileForm);
      const updated = {
        name: String(values.get("name")).trim(),
        email: String(values.get("email")).trim().toLowerCase(),
        phone: String(values.get("phone")).trim(),
        role: String(values.get("role"))
      };
      const existing = data.storage.read("eh-users", []);
      const updatedUsers = existing.map((user) => user.email === (profile && profile.email) ? updated : user);
      if (!data.storage.write("eh-profile", updated) || !data.storage.write("eh-session", updated) || !data.storage.write("eh-users", updatedUsers)) {
        window.alert("Your profile could not be saved. Check browser storage and try again.");
        return;
      }
      const message = document.getElementById("profile-message");
      message.textContent = "Your demo profile has been updated on this device.";
      message.hidden = false;
    });
  }

  const logout = document.getElementById("logout-button");
  if (logout) logout.addEventListener("click", () => {
    data.storage.write("eh-session", null);
    location.href = "index.html";
  });

  const contactForm = document.getElementById("contact-form");
  if (contactForm) contactForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!contactForm.reportValidity()) return;
    const values = new FormData(contactForm);
    const message = Object.fromEntries(["name", "email", "phone", "subject", "message"].map((key) => [key, String(values.get(key)).trim()]));
    const inbox = data.storage.read("eh-contact-messages", []);
    if (!data.storage.write("eh-contact-messages", inbox.concat({ ...message, createdAt: new Date().toISOString() }))) {
      window.alert("Your message could not be saved. Check available browser storage and try again.");
      return;
    }
    const status = document.getElementById("contact-message");
    status.textContent = "Your message has been saved on this device for the website demonstration. It has not been sent.";
    status.hidden = false;
    contactForm.reset();
  });

  const session = data.storage.read("eh-session", null);
  if (session) {
    document.querySelectorAll(".nav-buttons").forEach((nav) => {
      const login = nav.querySelector('a[href="login.html"]');
      if (login) {
        login.href = "dashboard.html";
        login.textContent = "My account";
      }
    });
  }
})();
