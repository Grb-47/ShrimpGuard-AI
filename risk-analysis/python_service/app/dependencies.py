"""Internal service-to-service authentication."""

from fastapi import Header, HTTPException, status

from app.config import settings


async def verify_internal_key(
    x_internal_api_key: str | None = Header(default=None),
) -> None:
    """Reject requests without the configured internal key.

    When INTERNAL_API_KEY is empty the check is disabled for local development.
    """
    if not settings.internal_api_key:
        return
    if x_internal_api_key != settings.internal_api_key:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or missing internal API key",
        )
