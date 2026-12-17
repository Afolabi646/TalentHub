from django.core.management.base import BaseCommand
from django.utils import timezone

from opportunities.models import Opportunity


class Command(BaseCommand):
    help = "Deactivate opportunities whose deadlines have passed."

    def handle(self, *args, **options):
        today = timezone.localdate()

        expired_opportunities = Opportunity.objects.filter(
            is_active=True,
            deadline__lt=today,
        )

        count = expired_opportunities.update(is_active=False)

        self.stdout.write(
            self.style.SUCCESS(
                f"Successfully deactivated {count} expired opportunities."
            )
        )