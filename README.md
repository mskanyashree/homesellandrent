# E-Housing

A responsive real-estate marketplace demonstration built with Flask, HTML, CSS, vanilla JavaScript and SQLite. House listings are sample data in the browser; booking requests use SQLite.

Double-click start.bat to run the site. Press Ctrl+Shift+R to hard refresh after changes.

## Run in VS Code

1. Open this `housing` folder in Visual Studio Code.
2. Run `python app.py` from this folder and open `http://127.0.0.1:5500`. Do not use Live Server or `python -m http.server` for bookings; those do not run the booking API.
3. If Python is installed, you can run the app from this folder:

   ```powershell
   python -m pip install -r requirements.txt
   python app.py
   ```

   Then visit `http://127.0.0.1:5500`.

## Pages

- `index.html` — search, featured and latest homes, locations, and project overview.
- `buy.html` / `rent.html` — 60 sample properties with location, type, budget, bedroom and furnishing filters.
- `/house/<property-id>` — one property per page with its photo gallery, facts, amenities, owner contact and Google Maps directions.
- `property-details.html#property-id` — legacy links redirect to the matching `/house/<property-id>` page.
- `loan.html` — indicative bank partner comparisons, EMI calculator, eligibility estimate and local demo application form.
- `favorites.html` — locally saved wishlist.
- `booking.html?property=property-id` / `booking-confirmation.html` — visit request saved to SQLite and confirmation.
- `register.html` / `login.html` / `dashboard.html` — demonstration profile, saved homes and visit requests.
- `owner-dashboard.html` — add, update and remove locally stored listings.
- `admin.html` — read-only demonstration catalogue, account and booking overview.
- `about.html` / `contact.html` — project information, FAQs and local demo contact form.

## Demonstration data and privacy

The sample property catalogue includes homes and plots in Bengaluru, Mysuru, Mandya, Mangaluru, Hassan, Hubballi, Davanagere, Tumakuru, Chennai, Hyderabad, Pune, Kochi, Coimbatore and Jaipur. Property photos are sourced from Unsplash; property tours are animated slideshows made from those photos, not recorded video. Browsing filters, favorites, demo profiles, contact messages, owner listings, reviews and loan requests use this browser's local storage. Visit requests are stored in the local SQLite database. When configured, a Gmail SMTP notification is sent to the platform admin. Bank terms and rates are indicative demonstration data. Sample property details and contact information are illustrative, bookings do not reserve a real home, and the admin overview is not authenticated. Do not enter real passwords or sensitive personal information.

This project does not provide production accounts, verified listings or secure administration. A production deployment needs authentication, authorization, privacy controls, server-validated listings and a durable email queue.

## Booking email setup

1. Copy `.env.example` to `.env`.
2. Set `GMAIL_ADDRESS` to the Gmail account used to send mail and `GMAIL_APP_PASSWORD` to its Google App Password. Never put this password in JavaScript or commit `.env`.
3. Keep `ADMIN_EMAIL` as `karthikpuni10@gmail.com` or change it in `.env`.
4. Run `python app.py`. A booking is committed to `instance/bookings.sqlite3` before a short-timeout background email attempt. Email errors are logged and do not undo the booking.

## Google Maps setup

1. In Google Cloud Console, enable Maps JavaScript API and Directions API, attach a billing account, and create an API key restricted to your local site origin (for example `http://127.0.0.1:5500/*`).
2. Add `GOOGLE_MAPS_API_KEY=your-key` to the `.env` file beside `app.py`. The key is read by Flask and passed to the browser only to load Google Maps; it is not committed to source control. Keep the key restricted by website referrer and API.
3. Run `python app.py` and open a listing with its View Details link. Without a key, the page still shows an embedded map and offers Google Maps directions, but on-page route estimates require the API key.
