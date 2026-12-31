from typing import Optional
from backend.app.utils.logging_config import logger

def process_email_retry_task(notification_id: str):
    logger.info(f"Background task: Retrying notification {notification_id}")
