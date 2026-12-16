from django.shortcuts import get_object_or_404

from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.views import APIView
from rest_framework.response import Response

from .models import User, PlatformSettings
from .permissions import IsPlatformAdmin
from .admin_serializers import (
    AdminUserSerializer,
    PlatformSettingsSerializer,
)

from opportunities.models import Opportunity


class AdminUserListView(generics.ListAPIView):
    queryset = User.objects.all().order_by("-date_joined")
    serializer_class = AdminUserSerializer
    permission_classes = [IsAuthenticated, IsPlatformAdmin]


class EmployerApprovalView(APIView):
    permission_classes = [IsAuthenticated, IsPlatformAdmin]

    def patch(self, request, pk):
        employer = get_object_or_404(
            User,
            pk=pk,
            role=User.Role.EMPLOYER,
        )

        approval_status = request.data.get("status")

        allowed_statuses = [
            User.EmployerApprovalStatus.APPROVED,
            User.EmployerApprovalStatus.REJECTED,
            User.EmployerApprovalStatus.PENDING,
        ]

        if approval_status not in allowed_statuses:
            return Response(
                {"detail": "Invalid employer approval status."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        employer.employer_approval_status = approval_status

        employer.is_employer_approved = (
            approval_status == User.EmployerApprovalStatus.APPROVED
        )

        employer.save(
            update_fields=[
                "employer_approval_status",
                "is_employer_approved",
            ]
        )

        return Response(
            {
                "message": "Employer approval status updated successfully.",
                "employer": AdminUserSerializer(employer).data,
            },
            status=status.HTTP_200_OK,
        )


class UserAccountStatusView(APIView):
    permission_classes = [IsAuthenticated, IsPlatformAdmin]

    def patch(self, request, pk):
        user = get_object_or_404(User, pk=pk)

        if user.is_superuser:
            return Response(
                {"detail": "Administrator accounts cannot be suspended here."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        is_active = request.data.get("is_active")

        if not isinstance(is_active, bool):
            return Response(
                {"detail": "is_active must be true or false."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user.is_active = is_active
        user.save(update_fields=["is_active"])

        return Response(
            {
                "message": "User account status updated successfully.",
                "user": AdminUserSerializer(user).data,
            },
            status=status.HTTP_200_OK,
        )


class UserDeleteView(APIView):
    permission_classes = [IsAuthenticated, IsPlatformAdmin]

    def delete(self, request, pk):
        user = get_object_or_404(User, pk=pk)

        if user.pk == request.user.pk or user.is_superuser:
            return Response(
                {"detail": "You cannot delete this administrator account."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user.delete()

        return Response(
            {"message": "User account deleted successfully."},
            status=status.HTTP_200_OK,
        )


class AdminPlatformSettingsView(APIView):
    permission_classes = [IsAuthenticated, IsPlatformAdmin]

    def get(self, request):
        settings = PlatformSettings.load()
        serializer = PlatformSettingsSerializer(settings)

        return Response(serializer.data)

    def patch(self, request):
        settings = PlatformSettings.load()

        previous_posting_status = settings.allow_employer_posting

        serializer = PlatformSettingsSerializer(
            settings,
            data=request.data,
            partial=True,
        )

        serializer.is_valid(raise_exception=True)
        serializer.save()

        # Disable posting and remember previously active opportunities.
        if (
            previous_posting_status
            and not settings.allow_employer_posting
        ):
            deactivated_count = Opportunity.objects.filter(
                is_active=True
            ).update(
                is_active=False,
                was_active_before_posting_disabled=True,
            )

            return Response(
                {
                    **serializer.data,
                    "message": (
                        "Employer posting disabled. "
                        "Previously active opportunities have been deactivated."
                    ),
                    "deactivated_opportunities": deactivated_count,
                },
                status=status.HTTP_200_OK,
            )

        # Re-enable posting and restore previously active opportunities.
        if (
            not previous_posting_status
            and settings.allow_employer_posting
        ):
            reactivated_count = Opportunity.objects.filter(
                was_active_before_posting_disabled=True
            ).update(
                is_active=True,
                was_active_before_posting_disabled=False,
            )

            return Response(
                {
                    **serializer.data,
                    "message": (
                        "Employer posting enabled. "
                        "Previously active opportunities have been restored."
                    ),
                    "reactivated_opportunities": reactivated_count,
                },
                status=status.HTTP_200_OK,
            )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK,
        )