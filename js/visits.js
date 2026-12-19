(function () {
  "use strict";

  const REQUIRE_CONFIRMATION = true;
  const VISITS_KEY = "eh-property-visits";
  const LAST_BOOKING_KEY = "eh-last-visit-contact";
  const NOTIFICATION_PROMPTED_KEY = "eh-visit-notification-prompted";
  const SLOTS = [
    { value: "10:00", label: "10:00 AM" },
    { value: "11:00", label: "11:00 AM" },
    { value: "12:00", label: "12:00 PM" },
    { value: "14:00", label: "2:00 PM" },
    { value: "16:00", label: "4:00 PM" },
    { value: "18:00", label: "6:00 PM" }
  ];
  let activeProperty = null;
  let selectedDate = "";
  let selectedTime = "";
  let lastFocusedElement = null;
  let notificationPromptRequested = false;
  let reminderTimer = null;
  let toastTimer = null;

  function readVisits() {
    try {
      const saved = window.localStorage.getItem(VISITS_KEY);
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) throw new TypeError("Saved visits are not a list.");
      return parsed;
    } catch (error) {
      console.error("Could not read visit bookings from local storage.", error);
      return [];
    }
  }

  function saveVisits(visits) {
    try {
      window.localStorage.setItem(VISITS_KEY, JSON.stringify(visits));
      return true;
    } catch (error) {
      console.error("Could not save visit booking to local storage.", error);
      showToast("Your visit could not be saved in this browser. Check storage and try again.", "error");
      return false;
    }
  }

  function localDateString(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function formatDate(dateString) {
    const date = new Date(`${dateString}T12:00:00`);
    return Number.isNaN(date.getTime())
      ? "Invalid date"
      : date.toLocaleDateString(undefined, { weekday: "long", year: "numeric", month: "long", day: "numeric" });
  }

  function formatTime(timeString) {
    const slot = SLOTS.find((item) => item.value === timeString);
    return slot ? slot.label : timeString;
  }

  function getProperties() {
    const data = window.HousingData;
    return data ? data.homes.concat(data.storage.read("eh-listings", [])) : [];
  }

  function getProperty(propertyId) {
    return getProperties().find((item) => item.id === propertyId) || null;
  }

  function getBookedVisits() {
    return readVisits().filter((visit) => visit.status !== "cancelled");
  }

  function isSlotPast(dateString, timeString) {
    if (dateString !== localDateString(new Date())) return false;
    const [hour, minute] = timeString.split(":").map(Number);
    const slotDate = new Date();
    slotDate.setHours(hour, minute, 0, 0);
    return slotDate <= new Date();
  }

  function isSlotBooked(propertyId, dateString, timeString) {
    const sameAppVisit = getBookedVisits().some((visit) =>
      visit.propertyId === propertyId && visit.date === dateString && visit.time === timeString
    );
    const data = window.HousingData;
    const previousBooking = data && data.storage.read("eh-booking-requests", []).some((visit) =>
      visit.propertyId === propertyId &&
      visit.visitDate === dateString &&
      visit.visitTime === timeString &&
      visit.status !== "Cancelled"
    );
    return sameAppVisit || previousBooking;
  }

  function makeElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
  }

  function buildDialog() {
    if (document.getElementById("visit-dialog")) return;
    const dialog = document.createElement("dialog");
    dialog.id = "visit-dialog";
    dialog.className = "visit-dialog";
    dialog.setAttribute("aria-labelledby", "visit-dialog-title");
    dialog.innerHTML = `
      <div class="visit-dialog-shell">
        <div class="visit-dialog-header">
          <div>
            <p class="eyebrow eyebrow-dark">FAST VISIT BOOKING</p>
            <h2 id="visit-dialog-title">Book a Visit</h2>
          </div>
          <button class="visit-close" type="button" aria-label="Close visit booking">&times;</button>
        </div>
        <div class="visit-dialog-body" id="visit-dialog-body"></div>
        <div class="visit-toast" id="visit-toast" role="status" aria-live="polite" hidden></div>
      </div>`;
    document.body.append(dialog);
    const globalToast = makeElement("div", "visit-toast visit-global-toast");
    globalToast.id = "visit-global-toast";
    globalToast.setAttribute("role", "status");
    globalToast.setAttribute("aria-live", "polite");
    globalToast.hidden = true;
    document.body.append(globalToast);
    dialog.querySelector(".visit-close").addEventListener("click", closeDialog);
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) closeDialog();
    });
    dialog.addEventListener("cancel", () => {
      dialog.close();
      restoreFocus();
    });
  }

  function showToast(message, type) {
    const dialog = document.getElementById("visit-dialog");
    const toast = dialog && dialog.open
      ? document.getElementById("visit-toast")
      : document.getElementById("visit-global-toast");
    if (!toast) return;
    toast.textContent = message;
    toast.className = `visit-toast${type ? ` is-${type}` : ""}`;
    toast.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => { toast.hidden = true; }, 7000);
  }

  function closeDialog() {
    const dialog = document.getElementById("visit-dialog");
    if (!dialog || !dialog.open) return;
    dialog.close();
    restoreFocus();
  }

  function restoreFocus() {
    if (lastFocusedElement && typeof lastFocusedElement.focus === "function") lastFocusedElement.focus();
    lastFocusedElement = null;
  }

  function showDialog() {
    const dialog = document.getElementById("visit-dialog");
    if (!dialog.open) dialog.showModal();
  }

  function appendSummaryRow(parent, label, value) {
    const row = makeElement("div", "visit-summary-row");
    row.append(makeElement("span", "", label), makeElement("strong", "", value));
    parent.append(row);
  }

  function renderSelectionStep(draft) {
    const body = document.getElementById("visit-dialog-body");
    const today = new Date();
    const todayString = localDateString(today);
    const lastDate = new Date(today);
    lastDate.setDate(lastDate.getDate() + 14);
    const maxDate = localDateString(lastDate);
    const contact = readLastContact();
    body.replaceChildren();

    const form = makeElement("form", "visit-form");
    form.noValidate = true;
    form.append(makeElement("p", "visit-property-name", activeProperty.title));

    const propertyAddress = makeElement("p", "visit-property-address", activeProperty.address || `${activeProperty.location}, ${activeProperty.city}`);
    form.append(propertyAddress);

    const dateLabel = makeElement("label", "visit-field");
    dateLabel.htmlFor = "visit-date";
    dateLabel.append(makeElement("span", "", "Choose a date"));
    const dateInput = makeElement("input");
    dateInput.id = "visit-date";
    dateInput.name = "date";
    dateInput.type = "date";
    dateInput.min = todayString;
    dateInput.max = maxDate;
    dateInput.value = draft && draft.date && draft.date >= todayString && draft.date <= maxDate ? draft.date : todayString;
    dateInput.required = true;
    dateLabel.append(dateInput);
    form.append(dateLabel);

    const fieldset = makeElement("fieldset", "visit-slots-fieldset");
    const legend = makeElement("legend", "", "Choose one time slot");
    fieldset.append(legend);
    const slots = makeElement("div", "visit-time-slots");
    slots.setAttribute("role", "radiogroup");
    slots.setAttribute("aria-label", "Available visit times");
    SLOTS.forEach((slot) => {
      const label = makeElement("label", "visit-time-chip");
      const input = makeElement("input");
      input.type = "radio";
      input.name = "time";
      input.value = slot.value;
      input.required = true;
      const text = makeElement("span", "", slot.label);
      label.append(input, text);
      slots.append(label);
    });
    fieldset.append(slots);
    const slotHint = makeElement("p", "visit-slot-hint", "");
    slotHint.id = "visit-slot-hint";
    fieldset.append(slotHint);
    form.append(fieldset);

    const contactGrid = makeElement("div", "visit-contact-grid");
    [
      { id: "visit-name", name: "name", label: "Name", type: "text", autocomplete: "name", value: contact.name, maxLength: 80 },
      { id: "visit-phone", name: "phone", label: "Phone", type: "tel", autocomplete: "tel", value: contact.phone, maxLength: 24 }
    ].forEach((field) => {
      const label = makeElement("label", "visit-field");
      label.htmlFor = field.id;
      label.append(makeElement("span", "", field.label));
      const input = makeElement("input");
      input.id = field.id;
      input.name = field.name;
      input.type = field.type;
      input.autocomplete = field.autocomplete;
      input.maxLength = field.maxLength;
      input.value = draft && draft[field.name] !== undefined ? draft[field.name] : field.value || "";
      input.required = true;
      if (field.type === "tel") {
        input.inputMode = "tel";
        input.title = "Enter a phone number with 8 to 15 digits.";
      }
      label.append(input);
      contactGrid.append(label);
    });
    form.append(contactGrid);

    const error = makeElement("p", "visit-form-error");
    error.id = "visit-form-error";
    error.setAttribute("role", "alert");
    form.append(error);

    const actions = makeElement("div", "visit-actions");
    const submit = makeElement("button", "btn", "Book Visit");
    submit.type = "submit";
    actions.append(submit);
    const cancel = makeElement("button", "btn btn-secondary", "Close");
    cancel.type = "button";
    cancel.addEventListener("click", closeDialog);
    actions.append(cancel);
    form.append(actions);
    body.append(form);

    selectedDate = dateInput.value;
    selectedTime = "";
    updateSlotAvailability(slots, slotHint, selectedDate);
    if (draft && draft.time) {
      const savedSlot = slots.querySelector(`input[value="${draft.time}"]`);
      if (savedSlot && !savedSlot.disabled) {
        savedSlot.checked = true;
        selectedTime = draft.time;
      }
    }
    dateInput.addEventListener("change", () => {
      selectedDate = dateInput.value;
      selectedTime = "";
      updateSlotAvailability(slots, slotHint, selectedDate);
    });
    slots.addEventListener("change", (event) => {
      if (event.target.matches('input[type="radio"]')) selectedTime = event.target.value;
    });
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      error.textContent = "";
      if (!form.reportValidity()) return;
      if (!dateInput.value || dateInput.value < todayString || dateInput.value > maxDate) {
        error.textContent = "Choose a date from today through the next 14 days.";
        return;
      }
      const time = String(new FormData(form).get("time") || "");
      if (!time || isSlotPast(dateInput.value, time) || isSlotBooked(activeProperty.id, dateInput.value, time)) {
        error.textContent = "That time is no longer available. Choose another open slot.";
        updateSlotAvailability(slots, slotHint, dateInput.value);
        return;
      }
      selectedDate = dateInput.value;
      selectedTime = time;
      const values = {
        name: String(new FormData(form).get("name")).trim(),
        phone: String(new FormData(form).get("phone")).trim()
      };
      const phoneDigits = values.phone.replace(/\D/g, "");
      if (!values.name || !/^\+?[\d ()-]{8,24}$/.test(values.phone) || phoneDigits.length < 8 || phoneDigits.length > 15) {
        error.textContent = "Enter your name and a valid phone number to continue.";
        return;
      }
      if (REQUIRE_CONFIRMATION) {
        renderConfirmationStep(values);
      } else {
        completeBooking(values);
      }
    });
    dateInput.focus();
  }

  function updateSlotAvailability(container, hint, dateString, preserveSelection) {
    let availableCount = 0;
    container.querySelectorAll('input[type="radio"]').forEach((input) => {
      const wasSelected = input.checked;
      const unavailable = isSlotPast(dateString, input.value) || isSlotBooked(activeProperty.id, dateString, input.value);
      input.disabled = unavailable;
      input.checked = Boolean(preserveSelection && wasSelected && !unavailable);
      if (wasSelected && unavailable) selectedTime = "";
      input.closest(".visit-time-chip").classList.toggle("is-disabled", unavailable);
      if (!unavailable) availableCount += 1;
    });
    hint.textContent = availableCount
      ? "Slots shown as unavailable are already past or booked."
      : "No available slots for this date. Please choose another date.";
  }

  function renderConfirmationStep(values) {
    const body = document.getElementById("visit-dialog-body");
    body.replaceChildren();
    body.append(makeElement("p", "visit-step-intro", "Check your details before confirming your visit."));
    const summary = makeElement("div", "visit-summary-card");
    appendSummaryRow(summary, "Property", activeProperty.title);
    appendSummaryRow(summary, "Address", activeProperty.address || `${activeProperty.location}, ${activeProperty.city}`);
    appendSummaryRow(summary, "Date", formatDate(selectedDate));
    appendSummaryRow(summary, "Time", formatTime(selectedTime));
    body.append(summary);
    const actions = makeElement("div", "visit-actions");
    const confirm = makeElement("button", "btn", "Confirm Visit");
    confirm.type = "button";
    confirm.addEventListener("click", () => completeBooking(values));
    const edit = makeElement("button", "btn btn-secondary", "Edit");
    edit.type = "button";
    edit.addEventListener("click", () => renderSelectionStep({ ...values, date: selectedDate, time: selectedTime }));
    actions.append(confirm, edit);
    body.append(actions);
    confirm.focus();
  }

  function requestNotificationPermissionOnce() {
    if (!("Notification" in window) || Notification.permission !== "default" || notificationPromptRequested) return;
    let alreadyPrompted = false;
    try {
      alreadyPrompted = window.localStorage.getItem(NOTIFICATION_PROMPTED_KEY) === "true";
    } catch (error) {
      console.error("Could not check notification prompt preference.", error);
    }
    if (alreadyPrompted) return;
    notificationPromptRequested = true;
    try {
      window.localStorage.setItem(NOTIFICATION_PROMPTED_KEY, "true");
    } catch (error) {
      console.error("Could not save notification prompt preference.", error);
    }
    Notification.requestPermission().catch((error) => {
      console.error("Could not request notification permission.", error);
    });
  }

  function completeBooking(contact) {
    const visits = readVisits();
    const isBooked = isSlotBooked(activeProperty.id, selectedDate, selectedTime);
    if (isBooked || isSlotPast(selectedDate, selectedTime)) {
      renderSelectionStep({ ...contact, date: selectedDate, time: "" });
      showToast("That time was just booked or has passed. Please choose another slot.", "error");
      return;
    }

    const visit = {
      id: `visit-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      propertyId: activeProperty.id,
      title: activeProperty.title,
      address: activeProperty.address || `${activeProperty.location}, ${activeProperty.city}`,
      latitude: Number(activeProperty.latitude) || null,
      longitude: Number(activeProperty.longitude) || null,
      date: selectedDate,
      time: selectedTime,
      name: contact.name,
      phone: contact.phone,
      status: "booked",
      reminderSent: false,
      createdAt: new Date().toISOString()
    };
    if (!saveVisits(visits.concat(visit))) return;
    saveLastContact(contact);
    requestNotificationPermissionOnce();
    renderSuccessStep(visit, "Your visit is booked.");
    scheduleReminders();
  }

  function renderSuccessStep(visit, message) {
    const body = document.getElementById("visit-dialog-body");
    body.replaceChildren();
    body.append(makeElement("p", "visit-success-heading", message));
    const summary = makeElement("div", "visit-summary-card visit-success-summary");
    appendSummaryRow(summary, "Property", visit.title);
    appendSummaryRow(summary, "Address", visit.address);
    appendSummaryRow(summary, "Date", formatDate(visit.date));
    appendSummaryRow(summary, "Time", formatTime(visit.time));
    body.append(summary);

    const actions = makeElement("div", "visit-actions visit-success-actions");
    if (visit.status !== "cancelled") {
      const calendar = makeElement("button", "btn", "Add to Calendar");
      calendar.type = "button";
      calendar.addEventListener("click", () => downloadCalendarEvent(visit));
      const map = makeElement("a", "btn btn-secondary", "View on Map");
      map.href = getMapUrl(visit);
      map.target = "_blank";
      map.rel = "noopener noreferrer";
      actions.append(calendar, map);
      const cancel = makeElement("button", "btn btn-secondary visit-cancel-button", "Cancel Visit");
      cancel.type = "button";
      cancel.addEventListener("click", () => cancelVisit(visit.id));
      actions.append(cancel);
    }
    const done = makeElement("button", "btn btn-secondary", "Close");
    done.type = "button";
    done.addEventListener("click", closeDialog);
    actions.append(done);
    body.append(actions);
    if (visit.status === "cancelled") showToast("This visit has been cancelled. Its time slot is available again.", "success");
    else showToast(message, "success");
    body.querySelector(".visit-actions button, .visit-actions a")?.focus();
  }

  function getMapUrl(visit) {
    const destination = Number.isFinite(visit.latitude) && Number.isFinite(visit.longitude)
      ? `${visit.latitude},${visit.longitude}`
      : visit.address;
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(destination)}`;
  }

  function cancelVisit(visitId) {
    const visits = readVisits();
    const index = visits.findIndex((visit) => visit.id === visitId && visit.status !== "cancelled");
    if (index < 0) {
      showToast("This visit is no longer active.", "error");
      return;
    }
    visits[index] = { ...visits[index], status: "cancelled", cancelledAt: new Date().toISOString() };
    if (!saveVisits(visits)) return;
    renderSuccessStep(visits[index], "Your visit has been cancelled.");
    scheduleReminders();
  }

  function saveLastContact(contact) {
    try {
      window.localStorage.setItem(LAST_BOOKING_KEY, JSON.stringify(contact));
    } catch (error) {
      console.error("Could not save the last visit contact details.", error);
    }
  }

  function readLastContact() {
    try {
      const saved = window.localStorage.getItem(LAST_BOOKING_KEY);
      const contact = saved ? JSON.parse(saved) : {};
      return contact && typeof contact === "object" ? contact : {};
    } catch (error) {
      console.error("Could not read the last visit contact details.", error);
      return {};
    }
  }

  function calendarEscape(value) {
    return String(value || "").replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
  }

  function toUtcCalendarDate(dateString, timeString) {
    const [year, month, day] = dateString.split("-").map(Number);
    const [hour, minute] = timeString.split(":").map(Number);
    return new Date(year, month - 1, day, hour, minute).toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}Z$/, "Z");
  }

  function downloadCalendarEvent(visit) {
    const start = toUtcCalendarDate(visit.date, visit.time);
    const [hour, minute] = visit.time.split(":").map(Number);
    const endDate = new Date(`${visit.date}T00:00:00`);
    endDate.setHours(hour + 1, minute, 0, 0);
    const end = endDate.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
    const content = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//E-Housing//Visit Booking//EN",
      "BEGIN:VEVENT",
      `UID:${calendarEscape(visit.id)}@ehousing.local`,
      `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z")}`,
      `DTSTART:${start}`,
      `DTEND:${end}`,
      `SUMMARY:${calendarEscape(`Property visit: ${visit.title}`)}`,
      `DESCRIPTION:${calendarEscape(`Visit scheduled with ${visit.name}`)}`,
      `LOCATION:${calendarEscape(visit.address)}`,
      "END:VEVENT",
      "END:VCALENDAR"
    ].join("\r\n");
    const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `e-housing-visit-${visit.date}.ics`;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function visitStartDate(visit) {
    const [hour, minute] = visit.time.split(":").map(Number);
    const [year, month, day] = visit.date.split("-").map(Number);
    return new Date(year, month - 1, day, hour, minute, 0, 0);
  }

  function sendVisitReminder(visit) {
    const visits = readVisits();
    const index = visits.findIndex((item) => item.id === visit.id && item.status !== "cancelled");
    if (index < 0 || visits[index].reminderSent) return;
    visits[index] = { ...visits[index], reminderSent: true };
    if (!saveVisits(visits)) return;

    const message = `Reminder: your visit to ${visit.title} is at ${formatTime(visit.time)}.`;
    if ("Notification" in window && Notification.permission === "granted") {
      try {
        new Notification("E-Housing visit reminder", { body: message });
      } catch (error) {
        console.error("Could not display the visit notification.", error);
        showToast(message, "reminder");
      }
    } else {
      showToast(message, "reminder");
    }
  }

  function scheduleReminders() {
    window.clearTimeout(reminderTimer);
    const now = Date.now();
    const pending = getBookedVisits().filter((visit) => !visit.reminderSent);
    pending.forEach((visit) => {
      const start = visitStartDate(visit).getTime();
      const notifyAt = start - 60 * 60 * 1000;
      if (notifyAt <= now && now <= start) sendVisitReminder(visit);
    });
    const due = getBookedVisits().filter((visit) => !visit.reminderSent).map((visit) => ({
      visit,
      notifyAt: visitStartDate(visit).getTime() - 60 * 60 * 1000
    })).filter((item) => item.notifyAt > now && item.notifyAt - now < 2147483647);

    if (due.length) {
      const next = due.sort((first, second) => first.notifyAt - second.notifyAt)[0];
      reminderTimer = window.setTimeout(() => {
        sendVisitReminder(next.visit);
        scheduleReminders();
      }, Math.max(1000, next.notifyAt - now));
    }
  }

  function openForProperty(propertyId, trigger) {
    const property = getProperty(propertyId);
    if (!property) {
      showToast("This property could not be found. Refresh the listing and try again.", "error");
      return;
    }
    activeProperty = property;
    lastFocusedElement = trigger;
    selectedDate = "";
    selectedTime = "";
    buildDialog();
    document.querySelectorAll("#visit-toast, #visit-global-toast").forEach((toast) => {
      toast.hidden = true;
      toast.textContent = "";
    });
    renderSelectionStep();
    showDialog();
    document.getElementById("visit-date")?.focus();
    requestNotificationPermissionOnce();
  }

  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-book-visit]");
    if (!button) return;
    event.preventDefault();
    openForProperty(button.dataset.bookVisit, button);
  });

  document.addEventListener("visibilitychange", scheduleReminders);
  window.addEventListener("storage", (event) => {
    if (event.key === VISITS_KEY && document.getElementById("visit-dialog")?.open) {
      const radios = document.querySelectorAll(".visit-time-slots input[type=radio]");
      if (radios.length) {
        const container = document.querySelector(".visit-time-slots");
        const hint = document.getElementById("visit-slot-hint");
        updateSlotAvailability(container, hint, document.getElementById("visit-date").value, true);
      }
    }
    if (event.key === VISITS_KEY) scheduleReminders();
  });

  function initialize() {
    buildDialog();
    scheduleReminders();
    window.setInterval(() => {
      const dialog = document.getElementById("visit-dialog");
      const dateInput = document.getElementById("visit-date");
      const slots = document.querySelector(".visit-time-slots");
      const hint = document.getElementById("visit-slot-hint");
      if (dialog && dialog.open && dateInput && slots && hint && activeProperty) {
        updateSlotAvailability(slots, hint, dateInput.value, true);
      }
      scheduleReminders();
    }, 60 * 1000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize, { once: true });
  } else {
    initialize();
  }

  window.EHousingVisits = { openForProperty, readVisits, scheduleReminders };
})();
