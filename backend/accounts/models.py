from django.db import models
from django.contrib.auth.models import AbstractUser


class User(AbstractUser):
    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = []

    email = models.EmailField(unique=True)

    class Role(models.TextChoices):
        APPLICANT = "APPLICANT", "Applicant"
        EMPLOYER = "EMPLOYER", "Employer"

    role = models.CharField(
        max_length=20,
        choices=Role.choices,
        default=Role.APPLICANT,
    )

    is_employer_approved = models.BooleanField(default=False)

    class EmployerApprovalStatus(models.TextChoices):
        PENDING = "PENDING", "Pending"
        APPROVED = "APPROVED", "Approved"
        REJECTED = "REJECTED", "Rejected"

    employer_approval_status = models.CharField(
        max_length=20,
        choices=EmployerApprovalStatus.choices,
        default=EmployerApprovalStatus.PENDING,
    )

    profile_picture = models.ImageField(
        upload_to="profile_pictures/",
        blank=True,
        null=True,
    )


class ApplicantProfile(models.Model):
    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name="applicant_profile",
    )

    bio = models.TextField(blank=True)
    skills = models.TextField(blank=True)
    experience = models.TextField(blank=True)
    portfolio_url = models.URLField(blank=True)

    def __str__(self):
        return f"{self.user.email}'s Profile"


class PlatformSettings(models.Model):
    website_name = models.CharField(
        max_length=100,
        default="TalentHub",
    )

    support_email = models.EmailField(
        blank=True,
        default="",
    )

    require_manual_employer_approval = models.BooleanField(
        default=True,
    )

    allow_employer_posting = models.BooleanField(
        default=True,
    )

    allow_registrations = models.BooleanField(
        default=True,
    )

    def __str__(self):
        return "TalentHub Platform Settings"

    @classmethod
    def load(cls):
        settings, created = cls.objects.get_or_create(pk=1)
        return settings