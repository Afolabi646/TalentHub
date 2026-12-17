from rest_framework import generics, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.exceptions import PermissionDenied, ValidationError

from django.db.models import Q
from django.core.exceptions import ObjectDoesNotExist
from django.utils import timezone

from .models import Opportunity, SavedOpportunity, OpportunityView
from .serializers import (
    OpportunitySerializer,
    SavedOpportunitySerializer,
    JobMatchSerializer,
)
from .matching import calculate_skill_match
from accounts.models import PlatformSettings


def active_opportunities():
    today = timezone.localdate()

    return Opportunity.objects.filter(
        is_active=True
    ).filter(
        Q(deadline__isnull=True) | Q(deadline__gte=today)
    )


class OpportunityListView(generics.ListAPIView):
    serializer_class = OpportunitySerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        queryset = active_opportunities()

        search = self.request.query_params.get("search", "").strip()
        location = self.request.query_params.get("location", "").strip()

        if search:
            queryset = queryset.filter(
                Q(title__icontains=search)
                | Q(organization__icontains=search)
                | Q(category__icontains=search)
            )

        if location:
            queryset = queryset.filter(location__icontains=location)

        return queryset.order_by("-created_at")


class MyOpportunitiesView(generics.ListAPIView):
    serializer_class = OpportunitySerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        if self.request.user.role != "EMPLOYER":
            raise PermissionDenied(
                "Only employers can view their own opportunities."
            )

        return Opportunity.objects.filter(
            employer=self.request.user
        ).order_by("-created_at")


class CreateOpportunityView(generics.CreateAPIView):
    serializer_class = OpportunitySerializer
    permission_classes = [IsAuthenticated]

    def perform_create(self, serializer):
        if self.request.user.role != "EMPLOYER":
            raise PermissionDenied(
                "Only employers can create opportunities."
            )

        settings = PlatformSettings.load()

        if not settings.allow_employer_posting:
            raise PermissionDenied(
                "Employer opportunity posting is currently disabled."
            )

        if not self.request.user.is_employer_approved:
            raise PermissionDenied(
                "Your employer account is awaiting approval."
            )

        serializer.save(employer=self.request.user)


class SavedOpportunityListView(generics.ListAPIView):
    serializer_class = SavedOpportunitySerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return SavedOpportunity.objects.filter(
            user=self.request.user
        ).select_related("opportunity").order_by("-created_at")


class SaveOpportunityView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, opportunity_id):
        try:
            opportunity = active_opportunities().get(
                id=opportunity_id
            )
        except Opportunity.DoesNotExist:
            return Response(
                {"error": "Opportunity not found or expired."},
                status=status.HTTP_404_NOT_FOUND
            )

        saved_opportunity, created = SavedOpportunity.objects.get_or_create(
            user=request.user,
            opportunity=opportunity
        )

        return Response(
            {
                "message": (
                    "Opportunity saved successfully."
                    if created else "Opportunity already saved."
                ),
                "saved": True,
                "id": saved_opportunity.id,
            },
            status=(
                status.HTTP_201_CREATED
                if created else status.HTTP_200_OK
            )
        )


class RemoveSavedOpportunityView(APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request, opportunity_id):
        deleted_count, _ = SavedOpportunity.objects.filter(
            user=request.user,
            opportunity_id=opportunity_id
        ).delete()

        if deleted_count == 0:
            return Response(
                {"error": "Saved opportunity not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        return Response(
            {"message": "Opportunity removed from saved opportunities."},
            status=status.HTTP_200_OK
        )


class UpdateOpportunityView(generics.UpdateAPIView):
    serializer_class = OpportunitySerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        if self.request.user.role != "EMPLOYER":
            raise PermissionDenied(
                "Only employers can edit opportunities."
            )

        settings = PlatformSettings.load()

        if not settings.allow_employer_posting:
            raise PermissionDenied(
                "Employer opportunity posting is currently disabled."
            )

        if not self.request.user.is_employer_approved:
            raise PermissionDenied(
                "Your employer account is awaiting approval."
            )

        return Opportunity.objects.filter(
            employer=self.request.user
        )


class DeactivateOpportunityView(generics.UpdateAPIView):
    serializer_class = OpportunitySerializer
    permission_classes = [IsAuthenticated]
    http_method_names = ["patch", "options", "head"]

    def get_queryset(self):
        if self.request.user.role != "EMPLOYER":
            raise PermissionDenied(
                "Only employers can deactivate opportunities."
            )

        if not self.request.user.is_employer_approved:
            raise PermissionDenied(
                "Your employer account is awaiting approval."
            )

        return Opportunity.objects.filter(
            employer=self.request.user
        )

    def perform_update(self, serializer):
        serializer.save(is_active=False)


class ReactivateOpportunityView(generics.UpdateAPIView):
    serializer_class = OpportunitySerializer
    permission_classes = [IsAuthenticated]
    http_method_names = ["patch", "options", "head"]

    def get_queryset(self):
        if self.request.user.role != "EMPLOYER":
            raise PermissionDenied(
                "Only employers can reactivate opportunities."
            )

        settings = PlatformSettings.load()

        if not settings.allow_employer_posting:
            raise PermissionDenied(
                "Employer opportunity posting is currently disabled."
            )

        if not self.request.user.is_employer_approved:
            raise PermissionDenied(
                "Your employer account is awaiting approval."
            )

        return Opportunity.objects.filter(
            employer=self.request.user
        )

    def perform_update(self, serializer):
        opportunity = serializer.instance

        if opportunity.is_expired:
            raise ValidationError(
                {"error": "Expired opportunities cannot be reactivated."}
            )

        serializer.save(is_active=True)


class DeleteOpportunityView(generics.DestroyAPIView):
    serializer_class = OpportunitySerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        if self.request.user.role != "EMPLOYER":
            raise PermissionDenied(
                "Only employers can delete opportunities."
            )

        if not self.request.user.is_employer_approved:
            raise PermissionDenied(
                "Your employer account is awaiting approval."
            )

        return Opportunity.objects.filter(
            employer=self.request.user,
            is_active=False,
        )


class JobMatchesView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if request.user.role != "APPLICANT":
            raise PermissionDenied(
                "Only applicants can view job matches."
            )

        try:
            profile = request.user.applicant_profile
        except ObjectDoesNotExist:
            return Response(
                {"error": "Please complete your applicant profile first."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        opportunities = active_opportunities().order_by("-created_at")

        matches = []

        for opportunity in opportunities:
            skill_result = calculate_skill_match(profile, opportunity)

            matches.append({
                "id": opportunity.id,
                "title": opportunity.title,
                "organization": opportunity.organization,
                "category": opportunity.category,
                "location": opportunity.location,
                "deadline": opportunity.deadline,
                "application_link": opportunity.application_link,
                "description": opportunity.description,
                "eligibility": opportunity.eligibility,
                "required_skills": opportunity.required_skills,
                "match_score": skill_result["match_score"],
                "matched_skills": skill_result["matched_skills"],
                "missing_skills": skill_result["missing_skills"],
            })

        matches.sort(
            key=lambda item: item["match_score"],
            reverse=True,
        )

        serializer = JobMatchSerializer(matches, many=True)

        return Response(serializer.data)


class RecordOpportunityView(APIView):
    permission_classes = [AllowAny]

    def post(self, request, opportunity_id):
        try:
            opportunity = active_opportunities().get(
                id=opportunity_id
            )
        except Opportunity.DoesNotExist:
            return Response(
                {"error": "Opportunity not found or expired."},
                status=status.HTTP_404_NOT_FOUND
            )

        if (
            request.user.is_authenticated
            and request.user == opportunity.employer
        ):
            return Response(
                {"message": "Employer self-view not recorded."},
                status=status.HTTP_200_OK
            )

        viewer = request.user if request.user.is_authenticated else None

        OpportunityView.objects.create(
            opportunity=opportunity,
            viewer=viewer
        )

        return Response(
            {"message": "Opportunity view recorded successfully."},
            status=status.HTTP_201_CREATED
        )