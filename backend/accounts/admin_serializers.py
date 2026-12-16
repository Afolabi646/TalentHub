from rest_framework import serializers
from .models import User, PlatformSettings, ApplicantProfile


class ApplicantProfileAdminSerializer(serializers.ModelSerializer):
    class Meta:
        model = ApplicantProfile
        fields = [
            "bio",
            "skills",
            "experience",
            "portfolio_url",
        ]


class AdminUserSerializer(serializers.ModelSerializer):
    applicant_profile = ApplicantProfileAdminSerializer(read_only=True)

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
            "applicant_profile",
        ]

        read_only_fields = fields


class PlatformSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = PlatformSettings
        fields = [
            "website_name",
            "support_email",
            "require_manual_employer_approval",
            "allow_employer_posting",
            "allow_registrations",
        ]