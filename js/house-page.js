(function () {
  "use strict";

  const loading = document.getElementById("house-loading");
  const notFound = document.getElementById("house-not-found");
  const houseId = decodeURIComponent(window.location.pathname.split("/").filter(Boolean).pop() || "");

  function showNotFound() {
    loading.hidden = true;
    notFound.hidden = false;
  }

  async function loadHouse() {
    try {
      if (!window.HousingData || !window.HousingData.storage) {
        throw new Error("The property catalogue could not be loaded.");
      }
      const customHomes = window.HousingData.storage.read("eh-listings", []);
      const home = window.HousingData.homes.concat(customHomes).find((item) => item.id === houseId);
      if (!home) {
        showNotFound();
        return;
      }
      window.EHousing.HouseDetails.render(home);
      loading.hidden = true;
    } catch (error) {
      console.error("Could not load this property.", error);
      showNotFound();
    }
  }

  loadHouse();
})();
