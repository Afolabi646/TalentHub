from django.urls import path

from .admin_views import (
    AdminUserListView,
    EmployerApprovalView,
    UserAccountStatusView,
    UserDeleteView,
    AdminPlatformSettingsView,
)


urlpatterns = [
    path(
        "users/",
        AdminUserListView.as_view(),
        name="admin-users",
    ),

    path(
        "employers/<int:pk>/approval/",
        EmployerApprovalView.as_view(),
        name="employer-approval",
    ),

    path(
        "users/<int:pk>/status/",
        UserAccountStatusView.as_view(),
        name="admin-user-status",
    ),

    path(
        "users/<int:pk>/delete/",
        UserDeleteView.as_view(),
        name="admin-user-delete",
    ),

    path(
        "settings/",
        AdminPlatformSettingsView.as_view(),
        name="admin-platform-settings",
    ),
]