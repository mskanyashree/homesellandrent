(function () {
  "use strict";

  const MODES = {
    driving: "DRIVING",
    walking: "WALKING",
    transit: "TRANSIT"
  };

  let map;
  let directionsService;
  let directionsRenderer;
  let destinationMarker;
  let currentPosition;
  let destination;
  let destinationQuery;
  let apiLoadPromise;

  const AVERAGE_SPEED_KMH = {
    driving: 30,
    walking: 5,
    transit: 24
  };

  function status(message, isError) {
    const element = document.getElementById("directions-status");
    if (!element) return;
    element.textContent = message;
    element.classList.toggle("is-error", Boolean(isError));
    element.classList.toggle("is-info", !isError);
    element.hidden = !message;
  }

  function getGoogleDirectionsUrl(position, mode) {
    const destinationValue = destination
      ? `${destination.lat},${destination.lng}`
      : destinationQuery;
    const params = new URLSearchParams({
      api: "1",
      destination: destinationValue,
      travelmode: mode
    });
    if (position) {
      params.set("origin", `${position.coords.latitude},${position.coords.longitude}`);
    }
    return `https://www.google.com/maps/dir/?${params}`;
  }

  function setEstimate(distance, duration, note) {
    document.getElementById("route-distance").textContent = distance;
    document.getElementById("route-duration").textContent = duration;
    document.getElementById("route-estimate-note").textContent = note;
  }

  function clearEstimate(note) {
    setEstimate("—", "—", note);
  }

  function formatDuration(minutes) {
    const rounded = Math.max(1, Math.round(minutes));
    const hours = Math.floor(rounded / 60);
    const remainingMinutes = rounded % 60;
    if (!hours) return `${remainingMinutes} min`;
    return remainingMinutes ? `${hours} hr ${remainingMinutes} min` : `${hours} hr`;
  }

  function calculateApproximateEstimate(position, mode) {
    if (!destination) {
      clearEstimate("Add the property's coordinates or configure Google Maps to estimate travel time.");
      return false;
    }

    const radians = (degrees) => degrees * Math.PI / 180;
    const latitudeDelta = radians(destination.lat - position.lat);
    const longitudeDelta = radians(destination.lng - position.lng);
    const originLatitude = radians(position.lat);
    const destinationLatitude = radians(destination.lat);
    const haversine = Math.sin(latitudeDelta / 2) ** 2
      + Math.cos(originLatitude) * Math.cos(destinationLatitude) * Math.sin(longitudeDelta / 2) ** 2;
    const distanceKm = 6371 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
    const duration = distanceKm / AVERAGE_SPEED_KMH[mode] * 60;
    setEstimate(
      `${distanceKm.toFixed(1)} km (straight-line)`,
      formatDuration(duration),
      `Approximate ${mode} estimate using straight-line distance and typical speed; actual route and travel time may differ.`
    );
    return true;
  }

  function loadGoogleMapsApi(apiKey) {
    if (window.google && window.google.maps) return Promise.resolve();
    if (apiLoadPromise) return apiLoadPromise;

    apiLoadPromise = new Promise((resolve, reject) => {
      const callbackName = "ehousingGoogleMapsReady";
      const script = document.createElement("script");
      const params = new URLSearchParams({
        key: apiKey,
        callback: callbackName,
        loading: "async"
      });

      window[callbackName] = () => {
        delete window[callbackName];
        resolve();
      };
      window.gm_authFailure = () => reject(new Error("Google Maps could not authenticate this API key."));
      script.async = true;
      script.src = `https://maps.googleapis.com/maps/api/js?${params}`;
      script.onerror = () => reject(new Error("Google Maps failed to load."));
      document.head.append(script);
    });

    return apiLoadPromise;
  }

  function drawRoute(mode) {
    if (!currentPosition || !directionsService || !directionsRenderer) return;
    status("Finding a route…", false);
    directionsService.route({
      origin: currentPosition,
      destination,
      travelMode: MODES[mode]
    }).then((result) => {
      directionsRenderer.setDirections(result);
      const route = result.routes[0];
      const leg = route && route.legs && route.legs[0];
      if (!leg) {
        clearEstimate("No route estimate is available for this travel mode.");
        status("No route was found for this travel mode.", true);
        return;
      }
      setEstimate(leg.distance.text, leg.duration.text, `Google Maps ${mode.toLowerCase()} route estimate.`);
      status("Route found.", false);
    }).catch((error) => {
      console.error("Could not calculate a Google Maps route.", error);
      clearEstimate("Google Maps could not calculate an estimate for this travel mode.");
      status("No route was found. Try another travel mode or open directions in Google Maps.", true);
    });
  }

  function requestCurrentLocation() {
    if (!navigator.geolocation) {
      status("This browser does not support location access. Open Google Maps for directions instead.", true);
      return;
    }

    status("Finding your current location…", false);
    navigator.geolocation.getCurrentPosition((position) => {
      currentPosition = {
        lat: position.coords.latitude,
        lng: position.coords.longitude
      };
      const mode = document.getElementById("travel-mode").value;
      if (directionsService && directionsRenderer) {
        drawRoute(mode);
      } else {
        calculateApproximateEstimate(currentPosition, mode);
      }
    }, (error) => {
      const messages = {
        1: "Location permission was denied. Allow location access in your browser and try again.",
        2: "Your location is unavailable right now. Please try again.",
        3: "Getting your location timed out. Please try again."
      };
      status(messages[error.code] || "Could not get your location.", true);
    }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
  }

  async function initialize(home) {
    const mapElement = document.getElementById("house-map");
    const fallback = document.getElementById("house-map-embed");
    const hasCoordinates = Number.isFinite(Number(home.latitude)) && Number.isFinite(Number(home.longitude));
    const address = home.address || `${home.location}, ${home.city}`;
    destination = hasCoordinates
      ? { lat: Number(home.latitude), lng: Number(home.longitude) }
      : null;
    const embed = fallback;
    destinationQuery = destination ? `${destination.lat},${destination.lng}` : address;
    const query = destinationQuery;
    embed.src = `https://www.google.com/maps?q=${encodeURIComponent(query)}&z=15&output=embed`;
    const directionsLink = document.getElementById("open-google-maps");
    directionsLink.href = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(query)}`;

    const apiKey = document.querySelector('meta[name="google-maps-api-key"]').content.trim();
    if (!apiKey) {
      fallback.hidden = false;
      mapElement.hidden = true;
      status(hasCoordinates
        ? "Map preview is available. Add GOOGLE_MAPS_API_KEY to enable on-page routes and travel estimates."
        : "Showing the area map. Add GOOGLE_MAPS_API_KEY to locate the address and calculate routes.", true);
      bindControls(false);
      return;
    }

    try {
      await loadGoogleMapsApi(apiKey);
      if (!destination) {
        const geocoder = new google.maps.Geocoder();
        const result = await geocoder.geocode({ address, componentRestrictions: { country: "IN" } });
        if (!result.results || !result.results[0]) {
          throw new Error("Google Maps could not find this property's address.");
        }
        destination = result.results[0].geometry.location.toJSON();
        destinationQuery = `${destination.lat},${destination.lng}`;
        directionsLink.href = `https://www.google.com/maps/dir/?api=1&destination=${destination.lat},${destination.lng}`;
      }
      fallback.hidden = true;
      mapElement.hidden = false;
      map = new google.maps.Map(mapElement, {
        center: destination,
        zoom: 15,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: true
      });
      destinationMarker = new google.maps.Marker({ map, position: destination, title: home.title });
      directionsService = new google.maps.DirectionsService();
      directionsRenderer = new google.maps.DirectionsRenderer({ map, suppressMarkers: true });
      bindControls(true);
    } catch (error) {
      console.error("Could not initialize Google Maps.", error);
      fallback.hidden = false;
      mapElement.hidden = true;
      status("Google Maps could not load. Check the API key and enabled APIs; the map preview is still available.", true);
      bindControls(false);
    }
  }

  function bindControls(apiReady) {
    document.getElementById("get-directions").addEventListener("click", () => {
      if (!apiReady) {
        requestCurrentLocationForExternalMap();
        return;
      }
      requestCurrentLocation();
    });
    document.getElementById("travel-mode").addEventListener("change", (event) => {
      if (!currentPosition) return;
      if (apiReady) {
        drawRoute(event.target.value);
      } else {
        calculateApproximateEstimate(currentPosition, event.target.value);
      }
    });
  }

  function requestCurrentLocationForExternalMap() {
    if (!navigator.geolocation) {
      status("This browser does not support location access. Open Google Maps to choose your starting point.", true);
      return;
    }
    const directionsWindow = window.open("about:blank", "_blank");
    if (!directionsWindow) {
      status("Your browser blocked the new tab. Use Open Google Maps to continue.", true);
      return;
    }
    directionsWindow.opener = null;
    status("Finding your current location…", false);
    navigator.geolocation.getCurrentPosition((position) => {
      currentPosition = { lat: position.coords.latitude, lng: position.coords.longitude };
      const mode = document.getElementById("travel-mode").value;
      const hasEstimate = calculateApproximateEstimate(currentPosition, mode);
      directionsWindow.location.href = getGoogleDirectionsUrl(position, mode);
      status(hasEstimate
        ? "Approximate estimate calculated; Google Maps directions opened in a new tab."
        : "Google Maps directions opened in a new tab.", false);
    }, (error) => {
      directionsWindow.close();
      const message = error.code === 1
        ? "Location permission was denied. Allow location access or open Google Maps to choose a starting point."
        : "Could not get your location. Open Google Maps to choose a starting point.";
      status(message, true);
    }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
  }

  window.EHousing = window.EHousing || {};
  window.EHousing.MapWithDirections = { initialize };
})();
