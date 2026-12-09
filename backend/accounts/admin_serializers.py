from rest_framework import serializers
from .models import User


class AdminUserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = [
            "id",
            "email",
            "first_name",
            "last_name",
            "role",
            "is_employer_approved",
            "employer_approval_status",
            "is_active",
            "is_staff",
            "date_joined",
            "profile_picture",
        ]

        read_only_fields = fields