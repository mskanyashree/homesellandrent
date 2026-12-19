(function () {
  "use strict";
  const data = window.HousingData;
  const form = document.getElementById("property-listing-form");
  if (!data || !form) return;
  const photoInput = document.getElementById("property-photo");
  const preview = document.getElementById("photo-preview");
  const error = document.getElementById("listing-form-error");
  const roomDefinitions = [
    ["living-room", "Living Room"],
    ["bedroom", "Bedroom"],
    ["kitchen", "Kitchen"],
    ["bathroom", "Bathroom"],
    ["balcony", "Balcony"]
  ];
  let compressedImage = "";

  function resizePhoto(file, maxDimension = 1200, quality = .82, requirePanorama = false) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("The selected photo could not be read."));
      reader.onload = () => {
        const image = new Image();
        image.onerror = () => reject(new Error("The selected photo is not a valid image."));
        image.onload = () => {
          const ratio = image.naturalWidth / image.naturalHeight;
          if (requirePanorama && (ratio < 1.9 || ratio > 2.1)) {
            reject(new Error("A 360° panorama must be an equirectangular image with an approximately 2:1 width-to-height ratio."));
            return;
          }
          const scale = Math.min(1, maxDimension / Math.max(image.naturalWidth, image.naturalHeight));
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
          canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
          canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/jpeg", quality));
        };
        image.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  photoInput.addEventListener("change", async () => {
    error.hidden = true;
    compressedImage = "";
    const file = photoInput.files[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 8 * 1024 * 1024) {
      error.textContent = "Choose a JPG, PNG or WebP image smaller than 8 MB.";
      error.hidden = false;
      photoInput.value = "";
      return;
    }
    try {
      compressedImage = await resizePhoto(file);
      preview.src = compressedImage;
      preview.hidden = false;
    } catch (reason) {
      error.textContent = reason.message;
      error.hidden = false;
    }
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    error.hidden = true;
    if (!form.reportValidity()) return;
    if (!compressedImage) {
      error.textContent = "Choose a valid property photo before publishing.";
      error.hidden = false;
      return;
    }
    const values = new FormData(form);
    const roomPhotos = [];
    for (const [roomId, name] of roomDefinitions) {
      const input = document.getElementById(`room-photo-${roomId}`);
      const panorama = document.getElementById(`room-360-${roomId}`).checked;
      const file = input && input.files[0];
      if (panorama && !file) {
        error.textContent = `Choose a photo for ${name} or clear its 360° panorama checkbox.`;
        error.hidden = false;
        return;
      }
      if (!file) continue;
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 8 * 1024 * 1024) {
        error.textContent = `${name} photo must be a JPG, PNG or WebP image smaller than 8 MB.`;
        error.hidden = false;
        return;
      }
      try {
        roomPhotos.push({
          id: roomId,
          name,
          image: await resizePhoto(file, 1000, .72, panorama),
          isPanorama: panorama
        });
      } catch (reason) {
        error.textContent = reason.message;
        error.hidden = false;
        return;
      }
    }
    const title = String(values.get("title")).trim();
    const listing = String(values.get("listing"));
    const city = String(values.get("city")).trim();
    const record = {
      id: `owner-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      title,
      type: String(values.get("type")),
      listing,
      price: Number(values.get("price")),
      city,
      location: String(values.get("location")).trim(),
      bedrooms: Number(values.get("bedrooms")),
      bathrooms: Number(values.get("bathrooms")),
      area: Number(values.get("area")),
      description: String(values.get("description")).trim(),
      image: compressedImage,
      virtualTourRooms: roomPhotos,
      sellerName: String(values.get("sellerName")).trim(),
      sellerPhone: String(values.get("sellerPhone")).trim(),
      sellerEmail: String(values.get("sellerEmail")).trim(),
      status: "Pending review"
    };
    const listings = data.storage.read("eh-listings", []);
    if (!data.storage.write("eh-listings", listings.concat(record))) {
      error.textContent = "Your browser could not save this listing. The property or room photos may exceed available local storage; try smaller images.";
      error.hidden = false;
      return;
    }
    const message = document.getElementById("listing-published-message");
    if (message) {
      message.textContent = "Your property has been published in this browser and will appear on the matching Buy or Rent page.";
      message.hidden = false;
    }
    const grid = document.getElementById("seller-listings-grid");
    if (grid) {
      grid.replaceChildren();
      const empty = document.getElementById("seller-listings-empty");
      if (empty) empty.hidden = true;
      const card = document.createElement("article");
      card.className = "property-card";
      const link = document.createElement("a");
      link.className = "property-image";
      link.href = `/house/${encodeURIComponent(record.id)}`;
      const image = document.createElement("img");
      image.src = record.image;
      image.alt = record.title;
      link.append(image);
      if (roomPhotos.some((room) => room.isPanorama)) {
        const tourBadge = document.createElement("span");
        tourBadge.className = "badge tour-badge";
        tourBadge.textContent = "360° Tour";
        link.append(tourBadge);
      }
      const info = document.createElement("div");
      info.className = "property-info";
      const heading = document.createElement("h3");
      heading.textContent = record.title;
      const location = document.createElement("p");
      location.className = "property-location";
      location.textContent = `${record.location}, ${record.city}`;
      const price = document.createElement("p");
      price.className = "price";
      price.textContent = `₹${new Intl.NumberFormat("en-IN").format(record.price)}`;
      info.append(heading, location, price);
      card.append(link, info);
      grid.append(card);
    }
    form.reset();
    compressedImage = "";
    preview.hidden = true;
    if (form.dataset.returnPage) window.scrollTo({ top: 0, behavior: "smooth" });
  });
})();
