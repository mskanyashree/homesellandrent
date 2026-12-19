import logging
import smtplib
import ssl
from email.message import EmailMessage

import config

logger = logging.getLogger(__name__)


def send_booking_email(house, user):
    """Send an admin notification without allowing mail errors to affect a booking."""
    try:
        if not config.GMAIL_ADDRESS or not config.GMAIL_APP_PASSWORD:
            raise RuntimeError("GMAIL_ADDRESS and GMAIL_APP_PASSWORD are not configured.")

        message = EmailMessage()
        message["Subject"] = "New House Booked"
        message["From"] = config.GMAIL_ADDRESS
        message["To"] = config.ADMIN_EMAIL
        message.set_content(
            f"House: {house['name']} (ID: {house['id']}, code: {house['propertyCode']})\n"
            f"Address: {house['address']}\n"
            f"Booked by: {user['name']} ({user['email']})\n"
            f"Booking date: {user['visitDate']}\n"
            f"Booking time: {user['visitTime']}\n"
            f"Submitted at: {user['createdAt']}\n"
        )

        with smtplib.SMTP(config.SMTP_HOST, config.SMTP_PORT, timeout=config.SMTP_TIMEOUT_SECONDS) as smtp:
            smtp.starttls(context=ssl.create_default_context())
            smtp.login(config.GMAIL_ADDRESS, config.GMAIL_APP_PASSWORD)
            smtp.send_message(message)
    except Exception:
        logger.exception("Could not send booking notification email.")
