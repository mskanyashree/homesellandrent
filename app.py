import logging
import re
import sqlite3
import threading
import uuid
from datetime import datetime, timezone
from pathlib import Path

from flask import Flask, jsonify, render_template, request, send_from_directory

import config
from booking_email import send_booking_email

BASE_DIR = Path(__file__).resolve().parent
DATABASE = (BASE_DIR / config.DATABASE_PATH).resolve()
DATABASE.parent.mkdir(parents=True, exist_ok=True)

app = Flask(__name__)
logging.basicConfig(level=logging.INFO)


def get_db():
    connection = sqlite3.connect(DATABASE)
    connection.row_factory = sqlite3.Row
    return connection


def initialize_db():
    with get_db() as connection:
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS bookings (
                reference TEXT PRIMARY KEY,
                house_id TEXT NOT NULL,
                property_code TEXT NOT NULL,
                house_name TEXT NOT NULL,
                house_address TEXT NOT NULL,
                user_name TEXT NOT NULL,
                user_email TEXT NOT NULL,
                user_phone TEXT NOT NULL,
                visit_date TEXT NOT NULL,
                visit_time TEXT NOT NULL,
                message TEXT NOT NULL,
                payment_method TEXT NOT NULL,
                status TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
            """
        )


def booking_json(row):
    return {
        "reference": row["reference"],
        "propertyId": row["house_id"],
        "propertyCode": row["property_code"],
        "houseName": row["house_name"],
        "address": row["house_address"],
        "name": row["user_name"],
        "email": row["user_email"],
        "phone": row["user_phone"],
        "visitDate": row["visit_date"],
        "visitTime": row["visit_time"],
        "message": row["message"],
        "paymentMethod": row["payment_method"],
        "status": row["status"],
        "createdAt": row["created_at"],
    }


@app.post("/api/bookings")
def create_booking():
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return jsonify(error="Expected a JSON booking request."), 400

    house = payload.get("house")
    user = payload.get("user")
    if not isinstance(house, dict) or not isinstance(user, dict):
        return jsonify(error="House and user details are required."), 400

    fields = {
        "house_id": house.get("id"),
        "property_code": house.get("propertyCode", house.get("id")),
        "house_name": house.get("name"),
        "house_address": house.get("address"),
        "user_name": user.get("name"),
        "user_email": user.get("email"),
        "user_phone": user.get("phone"),
        "visit_date": payload.get("visitDate"),
        "visit_time": payload.get("visitTime"),
        "message": payload.get("message", ""),
        "payment_method": payload.get("paymentMethod", ""),
    }
    if any(not isinstance(value, str) for value in fields.values()):
        return jsonify(error="Booking details must be text."), 400
    fields = {key: value.strip() for key, value in fields.items()}
    if any(not fields[key] for key in ("house_id", "property_code", "house_name", "house_address", "user_name", "user_email", "visit_date", "visit_time")):
        return jsonify(error="Please provide the house, contact, and visit details."), 400
    if len(fields["house_id"]) > 80 or len(fields["property_code"]) > 80 or len(fields["house_name"]) > 200 or len(fields["house_address"]) > 500:
        return jsonify(error="House details are too long."), 400
    if len(fields["user_name"]) > 120 or len(fields["user_email"]) > 254 or len(fields["user_phone"]) > 30:
        return jsonify(error="Contact details are too long."), 400
    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", fields["user_email"]):
        return jsonify(error="Please provide a valid email address."), 400
    if len(fields["message"]) > 600 or len(fields["payment_method"]) > 80:
        return jsonify(error="Message or payment preference is too long."), 400

    reference = f"EH-{uuid.uuid4().hex[:12].upper()}"
    created_at = datetime.now(timezone.utc).isoformat()
    status = "Pending confirmation"
    with get_db() as connection:
        connection.execute(
            """
            INSERT INTO bookings (
                reference, house_id, property_code, house_name, house_address, user_name, user_email,
                user_phone, visit_date, visit_time, message, payment_method, status, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                reference, fields["house_id"], fields["property_code"], fields["house_name"], fields["house_address"],
                fields["user_name"], fields["user_email"], fields["user_phone"],
                fields["visit_date"], fields["visit_time"], fields["message"],
                fields["payment_method"], status, created_at,
            ),
        )

    house_email = {
        "id": fields["house_id"],
        "propertyCode": fields["property_code"],
        "name": fields["house_name"],
        "address": fields["house_address"],
    }
    user_email = {
        "name": fields["user_name"],
        "email": fields["user_email"],
        "visitDate": fields["visit_date"],
        "visitTime": fields["visit_time"],
        "createdAt": created_at,
    }
    try:
        threading.Thread(target=send_booking_email, args=(house_email, user_email), daemon=True).start()
    except RuntimeError:
        app.logger.exception("Could not start booking notification email task.")

    with get_db() as connection:
        booking = connection.execute("SELECT * FROM bookings WHERE reference = ?", (reference,)).fetchone()
    return jsonify(booking=booking_json(booking)), 201


@app.get("/api/bookings/<reference>")
def get_booking(reference):
    with get_db() as connection:
        booking = connection.execute("SELECT * FROM bookings WHERE reference = ?", (reference,)).fetchone()
    if booking is None:
        return jsonify(error="Booking not found."), 404
    return jsonify(booking=booking_json(booking))


@app.get("/")
def home():
    return send_from_directory(BASE_DIR, "index.html")


@app.get("/house/<house_id>")
def house_details(house_id):
    return render_template(
        "house-details.html",
        google_maps_api_key=config.GOOGLE_MAPS_API_KEY,
    )


@app.get("/<path:filename>")
def static_files(filename):
    path = (BASE_DIR / filename).resolve()
    allowed = (
        path.parent == BASE_DIR and path.suffix == ".html"
    ) or (
        path.is_relative_to(BASE_DIR)
        and path.parts[len(BASE_DIR.parts)] in {"css", "js", "images"}
        and path.suffix.lower() in {".css", ".js", ".png", ".jpg", ".jpeg", ".webp", ".svg", ".ico"}
    )
    if not allowed or not path.is_file():
        return jsonify(error="Not found."), 404
    return send_from_directory(BASE_DIR, path.relative_to(BASE_DIR).as_posix())


initialize_db()

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5500, threaded=True)
