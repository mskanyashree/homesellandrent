(function () {
  "use strict";
  const data = window.HousingData;
  const params = new URLSearchParams(window.location.search);
  const properties = data ? data.homes.concat(data.storage.read("eh-listings", [])) : [];
  const home = properties.find((item) => item.id === params.get("property"));
  const error = document.getElementById("booking-error");
  const form = document.getElementById("hold-form");
  if (!home) {
    document.getElementById("booking-property-title").textContent = "Property not found";
    error.textContent = "We couldn't find this property. Return to the listings and choose a home to continue.";
    error.hidden = false;
    if (form) form.querySelector("button[type=submit]").disabled = true;
    return;
  }
  const currency = new Intl.NumberFormat("en-IN");
  const profile = data.storage.read("eh-profile", data.storage.read("eh-session", null));
  if (profile) {
    document.getElementById("buyer-name").value = profile.name || "";
    document.getElementById("buyer-email").value = profile.email || "";
    document.getElementById("buyer-phone").value = profile.phone || "";
  }
  document.getElementById("booking-property-title").textContent = home.title;
  document.getElementById("booking-property-location").textContent = `${home.location}, ${home.city}`;
  document.getElementById("booking-property-listing").textContent = home.listing;
  document.getElementById("booking-property-price").textContent = `₹${currency.format(Number(home.price))}${home.listing === "For Rent" ? " / month" : ""}`;
  document.getElementById("booking-property-link").href = `/house/${encodeURIComponent(home.id)}`;
  if (home.listing === "For Sale" && params.get("intent") === "buy") {
    document.getElementById("booking-page-title").textContent = "Start Your Purchase";
    document.getElementById("booking-intro").textContent = "Share your interest with the seller to begin a conversation.";
    document.getElementById("booking-form-title").textContent = "Your purchase enquiry";
    document.getElementById("booking-submit").innerHTML = 'Send Purchase Enquiry <span aria-hidden="true">→</span>';
    const preference = document.getElementById("payment-preference-field");
    preference.hidden = false;
    preference.querySelector("select").disabled = false;
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    error.hidden = true;
    if (!form.reportValidity()) return;
    const values = new FormData(form);
    const request = {
      propertyId: home.id,
      propertyCode: home.propertyId || home.id,
      name: String(values.get("name")).trim(),
      phone: String(values.get("phone")).trim(),
      email: String(values.get("email")).trim(),
      visitDate: String(values.get("visitDate")),
      visitTime: String(values.get("visitTime")),
      message: String(values.get("message") || "").trim(),
      paymentMethod: String(values.get("paymentMethod") || ""),
      reference: `EH-${Date.now().toString(36).toUpperCase()}`,
      status: "Pending confirmation",
      createdAt: new Date().toISOString()
    };
    const submit = document.getElementById("booking-submit");
    submit.disabled = true;
    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          house: {
            id: home.id,
            propertyCode: home.propertyId || home.id,
            name: home.title,
            address: home.address || `${home.location}, ${home.city}`
          },
          user: { name: request.name, email: request.email, phone: request.phone },
          visitDate: request.visitDate,
          visitTime: request.visitTime,
          message: request.message,
          paymentMethod: request.paymentMethod
        })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "The booking could not be saved.");
      Object.assign(request, result.booking);
      if (data) {
        const requests = data.storage.read("eh-booking-requests", []);
        data.storage.write("eh-booking-requests", requests.concat(request));
      }
      location.href = `booking-confirmation.html?ref=${encodeURIComponent(request.reference)}`;
    } catch (submitError) {
      error.textContent = submitError.message || "Could not reach the booking server. Please try again.";
      error.hidden = false;
    } finally {
      submit.disabled = false;
    }
  });
})();
