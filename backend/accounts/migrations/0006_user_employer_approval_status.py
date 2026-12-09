from django.db import migrations, models


def preserve_approved_employers(apps, schema_editor):
    User = apps.get_model("accounts", "User")

    User.objects.filter(
        role="EMPLOYER",
        is_employer_approved=True,
    ).update(
        employer_approval_status="APPROVED"
    )


class Migration(migrations.Migration):

    dependencies = [
        ("accounts", "0005_user_profile_picture"),
    ]

    operations = [
        migrations.AddField(
            model_name="user",
            name="employer_approval_status",
            field=models.CharField(
                choices=[
                    ("PENDING", "Pending"),
                    ("APPROVED", "Approved"),
                    ("REJECTED", "Rejected"),
                ],
                default="PENDING",
                max_length=20,
            ),
        ),

        migrations.RunPython(
            preserve_approved_employers,
            migrations.RunPython.noop,
        ),
    ]