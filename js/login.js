(function () {
  "use strict";
  const form = document.getElementById("login-form");
  if (!form) return;
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const values = new FormData(form);
    const email = String(values.get("email")).trim().toLowerCase();
    const accounts = window.HousingData.storage.read("eh-users", []);
    const profile = accounts.find((account) => account.email.toLowerCase() === email)
      || { name: email.split("@")[0], email, phone: "", role: "Buyer" };
    try {
      if (!window.HousingData.storage.write("eh-session", profile)) {
        document.getElementById("login-error").textContent = "Could not save your demo sign-in. Please check available browser storage.";
        document.getElementById("login-error").hidden = false;
        return;
      }
      window.location.href = "dashboard.html";
    } catch (error) {
      console.error("Could not start the demo session.", error);
      document.getElementById("login-error").textContent = "Could not start your demo session. Please try again.";
      document.getElementById("login-error").hidden = false;
    }
  });
})();
