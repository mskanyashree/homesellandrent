(function () {
  "use strict";

  const currency = new Intl.NumberFormat("en-IN");

  function createElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  function renderGallery(home) {
    const images = Array.isArray(home.images) && home.images.length
      ? home.images
      : [home.image].concat((home.virtualTourRooms || []).map((room) => room.image)).filter(Boolean);
    const gallery = createElement("section", "house-gallery");
    gallery.setAttribute("aria-label", "Property photos");
    const mainImage = document.createElement("img");
    mainImage.className = "house-gallery-main";
    mainImage.src = images[0];
    mainImage.alt = `${home.title} property photo`;
    gallery.append(mainImage);

    if (images.length > 1) {
      const thumbnails = createElement("div", "house-gallery-thumbnails");
      images.forEach((source, index) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "house-gallery-thumbnail";
        button.setAttribute("aria-label", `Show property photo ${index + 1}`);
        button.setAttribute("aria-pressed", String(index === 0));
        const image = document.createElement("img");
        image.src = source;
        image.alt = `${home.title}, photo ${index + 1}`;
        button.append(image);
        button.addEventListener("click", () => {
          mainImage.src = source;
          mainImage.alt = image.alt;
          thumbnails.querySelectorAll("button").forEach((item) => item.setAttribute("aria-pressed", "false"));
          button.setAttribute("aria-pressed", "true");
        });
        thumbnails.append(button);
      });
      gallery.append(thumbnails);
    }
    return gallery;
  }

  function renderContact(home) {
    const section = createElement("section", "house-content-section");
    section.append(createElement("h2", "", "Owner / agent contact"));
    section.append(createElement("p", "", home.ownerName || home.sellerName || "Contact details unavailable"));
    const phoneNumber = home.ownerPhone || home.sellerPhone;
    const emailAddress = home.ownerEmail || home.sellerEmail;
    if (phoneNumber) {
      const phone = createElement("a", "house-contact-link", phoneNumber);
      phone.href = `tel:${phoneNumber.replace(/[^\d+]/g, "")}`;
      section.append(phone);
    }
    if (emailAddress) {
      const email = createElement("a", "house-contact-link", emailAddress);
      email.href = `mailto:${emailAddress}`;
      section.append(email);
    }
    return section;
  }

  function render(home) {
    const article = document.getElementById("house-details");
    const displayPrice = `₹${currency.format(Number(home.price))}${home.listing === "For Rent" ? " / month" : ""}`;
    article.replaceChildren();

    const heading = createElement("header", "house-detail-heading");
    heading.append(
      createElement("p", "eyebrow eyebrow-dark", `${home.type} · ${home.listing}`),
      createElement("h1", "", home.title),
      createElement("p", "house-address", home.address || `${home.location}, ${home.city}`),
      createElement("p", "house-detail-price", displayPrice)
    );

    const content = createElement("div", "house-detail-layout");
    const main = createElement("div", "house-detail-main");
    main.append(renderGallery(home));

    const facts = createElement("ul", "house-facts");
    [
      ["🛏️", home.bedrooms ? `${home.bedrooms} bedrooms` : "Bedrooms not listed"],
      ["🚿", home.bathrooms ? `${home.bathrooms} bathrooms` : "Bathrooms not listed"],
      ["📐", home.area ? `${Number(home.area).toLocaleString("en-IN")} sq ft` : "Area not listed"],
      ["🏠", home.type || "Property type not listed"]
    ].forEach(([icon, text]) => {
      const item = createElement("li");
      item.append(createElement("span", "", icon), createElement("span", "", text));
      item.firstElementChild.setAttribute("aria-hidden", "true");
      facts.append(item);
    });
    main.append(facts);

    const facilities = createElement("section", "house-content-section");
    facilities.append(createElement("h2", "", "Facilities & amenities"));
    facilities.append(window.EHousing.FacilitiesList.render(home));
    main.append(facilities);

    const description = createElement("section", "house-content-section");
    description.append(createElement("h2", "", "About this property"));
    description.append(createElement("p", "", home.description || "No description is available for this property."));
    main.append(description);

    const sidebar = createElement("aside", "house-detail-sidebar");
    sidebar.append(renderContact(home));
    const location = createElement("section", "house-content-section");
    location.append(createElement("h2", "", "Location & directions"));
    location.innerHTML += `
      <div class="house-map-wrap">
        <div class="house-google-map" id="house-map" role="region" aria-label="Google Map showing property location"></div>
        <iframe class="house-map-fallback" id="house-map-embed" title="Google Map showing property location" referrerpolicy="no-referrer-when-downgrade" hidden></iframe>
      </div>
      <div class="map-directions-toolbar house-map-controls">
        <label for="travel-mode">Travel mode</label>
        <select id="travel-mode" aria-label="Travel mode">
          <option value="driving">Driving</option>
          <option value="walking">Walking</option>
          <option value="transit">Transit</option>
        </select>
        <button class="btn btn-small" id="get-directions" type="button">Get Directions</button>
        <a class="btn btn-small btn-secondary" id="open-google-maps" target="_blank" rel="noopener noreferrer">Open Google Maps</a>
      </div>
      <p class="house-route-summary" aria-live="polite">
        <span>Distance: <strong id="route-distance">—</strong></span>
        <span>Estimated travel time: <strong id="route-duration">—</strong></span>
      </p>
      <p class="house-route-note" id="route-estimate-note">Choose Get Directions to calculate an estimate from your current location.</p>
      <p class="map-status" id="directions-status" role="status" hidden></p>
    `;
    sidebar.append(location);

    content.append(main, sidebar);
    article.append(heading, content);
    article.hidden = false;
    window.EHousing.MapWithDirections.initialize(home);
  }

  window.EHousing = window.EHousing || {};
  window.EHousing.HouseDetails = { render };
})();
