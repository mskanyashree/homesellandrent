(function () {
  "use strict";

  const facilityIcons = {
    parking: "🅿️",
    gym: "🏋️",
    pool: "🏊",
    security: "🛡️",
    lift: "🛗",
    backup: "🔌",
    water: "💧",
    play: "🛝",
    garden: "🌳",
    hall: "🏛️"
  };

  function getFacilities(home) {
    const amenityNames = new Set((home.amenities || []).map((name) => name.toLowerCase()));
    return [
      { key: "parking", label: "Parking", available: Boolean(home.parking) },
      { key: "gym", label: "Gym", available: Boolean(home.gym) },
      { key: "pool", label: "Swimming pool", available: Boolean(home.pool) },
      { key: "security", label: "Security", available: Boolean(home.security) },
      { key: "lift", label: "Lift", available: amenityNames.has("lift") },
      { key: "backup", label: "Power backup", available: amenityNames.has("power backup") },
      { key: "water", label: "Water supply", available: Boolean(home.waterSupply) },
      { key: "play", label: "Children's play area", available: amenityNames.has("children's play area") },
      { key: "garden", label: "Landscaped gardens", available: amenityNames.has("landscaped gardens") },
      { key: "hall", label: "Community hall", available: amenityNames.has("community hall") }
    ].filter((facility) => facility.available);
  }

  function render(home) {
    const list = document.createElement("ul");
    list.className = "house-facilities";
    list.setAttribute("aria-label", "Facilities and amenities");
    getFacilities(home).forEach((facility) => {
      const item = document.createElement("li");
      item.innerHTML = `<span aria-hidden="true">${facilityIcons[facility.key]}</span><span>${facility.label}</span>`;
      list.append(item);
    });
    if (!list.childElementCount) {
      const empty = document.createElement("p");
      empty.className = "house-no-facilities";
      empty.textContent = "No facilities have been listed for this property.";
      return empty;
    }
    return list;
  }

  window.EHousing = window.EHousing || {};
  window.EHousing.FacilitiesList = { getFacilities, render };
})();
