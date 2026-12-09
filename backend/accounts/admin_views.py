from django.shortcuts import get_object_or_404

from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.views import APIView
from rest_framework.response import Response

from .models import User
from .permissions import IsPlatformAdmin
from .admin_serializers import AdminUserSerializer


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