(function () {
  "use strict";
  const data = window.HousingData;
  const container = document.getElementById("confirmation-details");
  if (!data || !container) return;
  const reference = new URLSearchParams(location.search).get("ref");
  const card = document.getElementById("confirmation-card");
  fetch(`/api/bookings/${encodeURIComponent(reference)}`)
    .then((response) => {
      if (!response.ok) throw new Error("No saved visit request found.");
      return response.json();
    })
    .then(({ booking }) => render(booking))
    .catch((error) => {
      card.replaceChildren();
      const heading = document.createElement("h2");
      heading.textContent = error.message;
      const message = document.createElement("p");
      message.textContent = "Try returning to the booking page and submitting again.";
      const browse = document.createElement("a");
      browse.className = "btn";
      browse.href = "buy.html";
      browse.textContent = "Browse homes";
      card.append(heading, message, browse);
    });

  function render(booking) {
    const home = data.homes.concat(data.storage.read("eh-listings", [])).find((item) => item.id === booking.propertyId);
    document.getElementById("confirmation-reference").textContent = `Reference ${booking.reference}`;
    const details = [
      ["Property", home ? home.title : booking.houseName || booking.propertyId],
      ["Property ID", booking.propertyCode],
      ["Customer", booking.name],
      ["Email", booking.email],
      ["Mobile", booking.phone],
      ["Requested date", booking.visitDate],
      ["Requested time", booking.visitTime],
      ["Request status", booking.status],
      ["Submitted", new Date(booking.createdAt).toLocaleString("en-IN")]
    ];
    details.forEach(([label, value]) => {
      const item = document.createElement("div");
      item.className = "detail-fact";
      const name = document.createElement("span");
      name.textContent = label;
      const content = document.createElement("strong");
      content.textContent = value || "Not provided";
      item.append(name, content);
      container.append(item);
    });
    if (booking.message) {
      const note = document.createElement("div");
      note.className = "confirmation-message";
      note.textContent = `Your message: ${booking.message}`;
      container.append(note);
    }
    const ownerEmail = home && typeof home.sellerEmail === "string" ? home.sellerEmail.trim() : "";
    if (ownerEmail) {
      const subject = `Booking enquiry for ${home.title}`;
      const body = [
        `Property: ${home.title}`,
        `Buyer name: ${booking.name}`,
        `Buyer phone: ${booking.phone}`,
        `Buyer email: ${booking.email}`
      ].join("\n");
      const emailLink = document.createElement("a");
      emailLink.className = "btn";
      emailLink.href = `mailto:${encodeURIComponent(ownerEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      emailLink.textContent = "Email request to owner";
      document.querySelector(".confirmation-actions").prepend(emailLink);
      window.setTimeout(() => { window.location.href = emailLink.href; }, 0);
    }
  }
})();
