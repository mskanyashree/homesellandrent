(function () {
  "use strict";

  function getCurrentProperty() {
    const homeId = decodeURIComponent(location.hash.slice(1));
    const homes = window.HousingData ? window.HousingData.homes : [];
    return homes.find((home) => home.id === homeId) || null;
  }

  function createMapSection(property) {
    const grid = document.getElementById("property-details-grid");
    if (!grid) return null;

    let section = document.querySelector(".location-section");
    if (!section) {
      section = document.createElement("section");
      section.className = "location-section";
      section.setAttribute("aria-labelledby", "property-location-title");
      section.innerHTML = `
        <h2 id="property-location-title">Property location</h2>
        <div class="property-map" id="property-map"></div>
      `;
      grid.insertAdjacentElement("afterend", section);
    }

    const oldControls = section.querySelector(".map-directions-toolbar");
    if (oldControls) oldControls.remove();

    const oldStatus = section.querySelector(".map-status");
    if (oldStatus) oldStatus.remove();

    const destination = `${property.latitude},${property.longitude}`;
    const addressQuery = encodeURIComponent(property.address || `${property.location}, ${property.city}`);
    const mapContainer = section.querySelector("#property-map");
    mapContainer.innerHTML = `
      <iframe
        title="Google Map showing ${property.title}"
        width="100%"
        height="400"
        style="border:0"
        loading="lazy"
        allowfullscreen
        referrerpolicy="no-referrer-when-downgrade"
        src="https://www.google.com/maps?q=${addressQuery}&z=14&output=embed">
      </iframe>
    `;

    const controls = document.createElement("div");
    controls.className = "map-directions-toolbar";
    controls.innerHTML = `
      <a class="btn btn-small map-directions-btn" href="https://www.google.com/maps/dir/?api=1&destination=${destination}" target="_blank" rel="noopener noreferrer">Open in Google Maps</a>
      <button class="btn btn-small btn-secondary map-route-btn" type="button">Get Directions</button>
    `;
    section.appendChild(controls);

    controls.querySelector(".map-route-btn").addEventListener("click", () => startRouting(property));
  }

  function showStatus(message, isError) {
    const section = document.querySelector(".location-section");
    if (!section) return;
    const existing = section.querySelector(".map-status");
    if (existing) existing.remove();
    const status = document.createElement("div");
    status.className = `map-status ${isError ? "is-error" : "is-info"}`;
    status.textContent = message;
    section.appendChild(status);
  }

  function startRouting(property) {
    if (!navigator.geolocation) {
      showStatus("Geolocation is not supported in this browser. Please allow GPS access or open Google Maps.", true);
      return;
    }

    showStatus("Finding your location…", false);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const origin = `${position.coords.latitude},${position.coords.longitude}`;
        const destination = `${property.latitude},${property.longitude}`;
        const url = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(destination)}&travelmode=driving`;
        window.open(url, "_blank", "noopener,noreferrer");
      },
      (error) => {
        const messages = {
          1: "Location access was denied. Allow location access or open Google Maps directly.",
          2: "Your location is unavailable. Please try again.",
          3: "Location request timed out. Please try again."
        };
        showStatus(messages[error.code] || "Unable to get your location right now.", true);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 }
    );
  }

  function initializePropertyMap() {
    const property = getCurrentProperty();
    if (!property) return;
    if (!property.latitude || !property.longitude) return;
    createMapSection(property);
  }

  document.addEventListener("DOMContentLoaded", initializePropertyMap);
  window.addEventListener("hashchange", initializePropertyMap);

  window.EHousingMap = {
    initializePropertyMap,
    startRouting,
    getCurrentProperty
  };
})();
