(function () {
  "use strict";
  const searchForm = document.querySelector("[data-property-search]");
  const listingForm = document.getElementById("listing-filter");
  const params = new URLSearchParams(location.search);
  const queryKeys = ["location", "type", "min", "max", "bedrooms", "furnishing"];

  function applyParams(form) {
    if (!form) return;
    queryKeys.forEach((key) => {
      const field = form.elements.namedItem(key);
      if (field && params.has(key)) field.value = params.get(key);
    });
  }

  if (searchForm) {
    searchForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const values = new FormData(searchForm);
      const target = values.get("listing") === "rent" ? "rent.html" : "buy.html";
      const query = new URLSearchParams();
      queryKeys.forEach((key) => {
        const value = String(values.get(key) || "").trim();
        if (value) query.set(key, value);
      });
      location.href = `${target}${query.size ? `?${query}` : ""}`;
    });
  }

  if (listingForm) {
    applyParams(listingForm);
    listingForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const values = new FormData(listingForm);
      const query = new URLSearchParams();
      queryKeys.forEach((key) => {
        const value = String(values.get(key) || "").trim();
        if (value) query.set(key, value);
      });
      history.replaceState(null, "", `${location.pathname}${query.size ? `?${query}` : ""}`);
      window.applyHousingSearch();
    });
  }

  window.applyHousingSearch = () => {
    const grid = document.querySelector("[data-listing-grid]");
    if (!grid || !window.HousingData) return;
    const listings = new Map(window.HousingData.homes.concat(window.HousingData.storage.read("eh-listings", [])).map((home) => [home.id, home]));
    const filters = Object.fromEntries(queryKeys.map((key) => [key, String((listingForm && listingForm.elements.namedItem(key).value) || params.get(key) || "").trim().toLowerCase()]));
    let visible = 0;
    grid.querySelectorAll(".property-card").forEach((card) => {
      const home = listings.get(card.dataset.propertyId);
      if (!home) {
        card.hidden = true;
        return;
      }
      const propertyType = String(home.type || "").toLowerCase();
      const typeMatches = !filters.type || (filters.type === "house"
        ? propertyType.includes("house") || propertyType === "duplex"
        : propertyType === filters.type);
      const matches = (!filters.location || `${home.city} ${home.location}`.toLowerCase().includes(filters.location))
        && typeMatches
        && (!filters.min || Number(home.price) >= Number(filters.min))
        && (!filters.max || Number(home.price) <= Number(filters.max))
        && (!filters.bedrooms || (filters.bedrooms === "4" ? home.bedrooms >= 4 : Number(home.bedrooms) === Number(filters.bedrooms)))
        && (!filters.furnishing || String(home.furnishing || "").toLowerCase() === filters.furnishing);
      card.hidden = !matches;
      if (matches) visible += 1;
    });
    const results = document.querySelector("[data-search-results]");
    if (results) {
      results.hidden = false;
      results.textContent = `${visible} ${visible === 1 ? "property matches" : "properties match"} your filters.`;
    }
    const empty = document.querySelector("[data-search-empty]");
    if (empty) empty.hidden = visible > 0;
  };
})();
