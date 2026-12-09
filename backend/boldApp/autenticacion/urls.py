from django.urls import path
from .private_notes import PrivateNoteView
from .views import MFADevicesView
from .profile import ProfileView
from .notification_settings import NotificationSettingsView
from .presence import PresenceSettingsView, PresenceDirectoryView
from .shortcut_settings import ShortcutSettingsView
from .interface_settings import InterfaceSettingsView

from .views import InvitationConfirmView, LoginView, LogoutView, MFADisableView, MFALoginVerifyView, MFAStepUpView, PasswordChangeView, RecoveryConfirmView, RecoveryRequestView, SessionListView, SessionView, TOTPConfirmView, TOTPSetupView, WebSocketTicketView

urlpatterns = [
    path("interface-settings/", InterfaceSettingsView.as_view(), name="interface-settings"),
    path("presence/", PresenceSettingsView.as_view(), name="presence-settings"),
    path("presence/directory/", PresenceDirectoryView.as_view(), name="presence-directory"),
    path("shortcut-settings/", ShortcutSettingsView.as_view(), name="shortcut-settings"),
    path("notification-settings/", NotificationSettingsView.as_view(), name="notification-settings"),
    path("profile/", ProfileView.as_view(), name="auth-profile"),
    path("private-note/", PrivateNoteView.as_view(), name="private-note"),
    path("session/", SessionView.as_view(), name="auth-session"),
    path("mfa/devices/", MFADevicesView.as_view()),
    path("login/", LoginView.as_view(), name="auth-login"),
    path("mfa/verify/", MFALoginVerifyView.as_view(), name="auth-mfa-verify"),
    path("mfa/step-up/", MFAStepUpView.as_view(), name="auth-mfa-step-up"),
    path("logout/", LogoutView.as_view(), name="auth-logout"),
    path("sessions/", SessionListView.as_view(), name="auth-sessions"),
    path("password/change/", PasswordChangeView.as_view(), name="auth-password-change"),
    path("password/reset/request/", RecoveryRequestView.as_view(), name="auth-password-reset-request"),
    path("password/reset/confirm/", RecoveryConfirmView.as_view(), name="auth-password-reset-confirm"),
    path("invitation/confirm/", InvitationConfirmView.as_view(), name="auth-invitation-confirm"),
    path("mfa/totp/setup/", TOTPSetupView.as_view(), name="auth-totp-setup"),
    path("mfa/totp/confirm/", TOTPConfirmView.as_view(), name="auth-totp-confirm"),
    path("mfa/disable/", MFADisableView.as_view(), name="auth-mfa-disable"),
    path("websocket-ticket/", WebSocketTicketView.as_view(), name="auth-websocket-ticket"),
]
