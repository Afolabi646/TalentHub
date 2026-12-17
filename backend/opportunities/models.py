from django.conf import settings
from django.db import models
from django.utils import timezone


class Opportunity(models.Model):
    employer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="posted_opportunities",
    )

    class Category(models.TextChoices):
        JOB = "JOB", "Job"
        INTERNSHIP = "INTERNSHIP", "Internship"

    title = models.CharField(max_length=200)
    organization = models.CharField(max_length=200)
    category = models.CharField(
        max_length=20,
        choices=Category.choices,
        default=Category.JOB,
    )
    location = models.CharField(max_length=200, blank=True)
    deadline = models.DateField(null=True, blank=True)
    application_link = models.URLField(blank=True)
    description = models.TextField()
    eligibility = models.TextField(blank=True)

    required_skills = models.TextField(
        blank=True,
        help_text="Enter required skills separated by commas."
    )

    how_to_apply = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)

    was_active_before_posting_disabled = models.BooleanField(
        default=False
    )

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.title

    @property
    def is_expired(self):
        return (
            self.deadline is not None
            and self.deadline < timezone.localdate()
        )

    def save(self, *args, **kwargs):
        if self.is_expired:
            self.is_active = False

        super().save(*args, **kwargs)


class SavedOpportunity(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="saved_opportunities",
    )

    opportunity = models.ForeignKey(
        Opportunity,
        on_delete=models.CASCADE,
        related_name="saved_by_users",
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["user", "opportunity"],
                name="unique_saved_opportunity_per_user",
            )
        ]

    def __str__(self):
        return f"{self.user} saved {self.opportunity.title}"


class OpportunityView(models.Model):
    opportunity = models.ForeignKey(
        Opportunity,
        on_delete=models.CASCADE,
        related_name="views",
    )

    viewer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="opportunity_views",
    )

    viewed_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"View of {self.opportunity.title}"