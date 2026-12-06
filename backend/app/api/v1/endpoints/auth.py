from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import datetime, timezone, timedelta
import uuid
import secrets

from backend.app.core.database import get_db
from backend.app.core.security import hash_password, verify_password, create_access_token
from backend.app.models.user import User
from backend.app.schemas.user import (
    UserRegister,
    UserLogin,
    GuestAccessRequest,
    ForgotPasswordRequest,
    ResetPasswordRequest,
    TokenResponse,
    UserOut,
    MessageResponse
)
from backend.app.api.deps import get_current_user

router = APIRouter()

@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(user_in: UserRegister, db: Session = Depends(get_db)):
    """
    Registers a new standard user with email, hashed password, and full name.
    Rejects duplicate email registrations.
    """
    email_clean = user_in.email.lower().strip()
    existing_user = db.query(User).filter(User.email == email_clean).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this email address already exists. Please sign in instead."
        )

    hashed_pw = hash_password(user_in.password)
    new_user = User(
        email=email_clean,
        hashed_password=hashed_pw,
        full_name=user_in.full_name.strip(),
        role="user",
        is_active=True,
        created_at=datetime.now(timezone.utc),
        last_login=datetime.now(timezone.utc)
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    token = create_access_token({"sub": str(new_user.id), "role": new_user.role, "email": new_user.email})
    return TokenResponse(
        access_token=token,
        token_type="bearer",
        user=UserOut.model_validate(new_user)
    )

@router.post("/login", response_model=TokenResponse)
def login(login_in: UserLogin, db: Session = Depends(get_db)):
    """
    Authenticates a user by email and password, returning a signed JWT access token.
    """
    email_clean = login_in.email.lower().strip()
    user = db.query(User).filter(User.email == email_clean).first()
    if not user or not verify_password(login_in.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password. Please verify your credentials."
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is deactivated. Please contact support."
        )

    user.last_login = datetime.now(timezone.utc)
    db.commit()
    db.refresh(user)

    token = create_access_token({"sub": str(user.id), "role": user.role, "email": user.email})
    return TokenResponse(
        access_token=token,
        token_type="bearer",
        user=UserOut.model_validate(user)
    )

@router.post("/guest", response_model=TokenResponse)
def create_guest_access(guest_in: GuestAccessRequest = None, db: Session = Depends(get_db)):
    """
    Creates an instant Guest session allowing visually impaired shoppers to use
    the camera and voice features immediately without prior registration.
    """
    guest_uuid = uuid.uuid4().hex[:10]
    guest_email = f"guest_{guest_uuid}@visionretail.local"
    dummy_pw = hash_password(secrets.token_urlsafe(32))

    guest_user = User(
        email=guest_email,
        hashed_password=dummy_pw,
        full_name=f"Guest Shopper ({guest_uuid[:4].upper()})",
        role="guest",
        is_active=True,
        created_at=datetime.now(timezone.utc),
        last_login=datetime.now(timezone.utc)
    )
    db.add(guest_user)
    db.commit()
    db.refresh(guest_user)

    # Guest token valid for 7 days
    token = create_access_token(
        {"sub": str(guest_user.id), "role": "guest", "email": guest_user.email},
        expires_delta_seconds=7 * 24 * 3600
    )

    return TokenResponse(
        access_token=token,
        token_type="bearer",
        user=UserOut.model_validate(guest_user)
    )

@router.post("/forgot-password", response_model=MessageResponse)
def forgot_password(req: ForgotPasswordRequest, db: Session = Depends(get_db)):
    """
    Initiates password recovery by generating a secure time-limited reset token.
    """
    email_clean = req.email.lower().strip()
    user = db.query(User).filter(User.email == email_clean).first()
    if not user:
        # Don't leak user existence for security, return generic message
        return MessageResponse(
            message="If an account matches this email, instructions have been generated.",
            detail="Check your email or provided reset token."
        )

    reset_token = secrets.token_urlsafe(24)
    user.reset_token = reset_token
    user.reset_token_expires_at = datetime.now(timezone.utc) + timedelta(hours=1)
    db.commit()

    return MessageResponse(
        message="Password reset token generated successfully.",
        detail="Use this token on the reset password screen within 1 hour.",
        reset_token=reset_token
    )

@router.post("/reset-password", response_model=MessageResponse)
def reset_password(req: ResetPasswordRequest, db: Session = Depends(get_db)):
    """
    Resets the password using a valid, non-expired reset token.
    """
    user = db.query(User).filter(User.reset_token == req.token).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or unrecognized password reset token."
        )

    now = datetime.now(timezone.utc)
    # Check expiry (make naive datetime timezone-aware if sqlite returned naive)
    expires = user.reset_token_expires_at
    if expires:
        if expires.tzinfo is None:
            expires = expires.replace(tzinfo=timezone.utc)
        if expires < now:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Password reset token has expired. Please request a new one."
            )

    user.hashed_password = hash_password(req.new_password)
    user.reset_token = None
    user.reset_token_expires_at = None
    db.commit()

    return MessageResponse(
        message="Password has been reset successfully. You may now log in with your new credentials."
    )

@router.get("/me", response_model=UserOut)
def get_current_user_profile(current_user: User = Depends(get_current_user)):
    """
    Protected route returning the currently authenticated user's profile and role.
    """
    return UserOut.model_validate(current_user)

@router.post("/logout", response_model=MessageResponse)
def logout(current_user: User = Depends(get_current_user)):
    """
    Logs out the current authenticated user and confirms session termination.
    """
    return MessageResponse(
        message="Successfully logged out of VisionRetail."
    )
