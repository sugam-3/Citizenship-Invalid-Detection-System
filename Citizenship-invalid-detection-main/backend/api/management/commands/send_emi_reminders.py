from django.core.management.base import BaseCommand
from django.utils import timezone
from datetime import timedelta
from api.models import EMISchedule
from api.notifications import notify_user

class Command(BaseCommand):
    help = 'Send EMI due date reminders to customers via email'

    def handle(self, *args, **options):
        # We'll notify users whose EMI is due in exactly 1 day and 3 days.
        reminder_days = [1, 3]
        
        for days in reminder_days:
            target_date = timezone.now().date() + timedelta(days=days)
            upcoming_emis = EMISchedule.objects.filter(
                due_date=target_date,
                status='pending'
            )
            
            for emi in upcoming_emis:
                user = emi.application.customer
                title = "EMI Due Date Reminder"
                message = (
                    f"Hello {user.first_name},\n\n"
                    f"This is a reminder that your EMI #{emi.emi_number} for application "
                    f"{emi.application.application_number} is due on {emi.due_date}.\n\n"
                    f"EMI Amount: NPR {emi.emi_amount}\n\n"
                    f"Please log in to the portal to make your payment on time.\n\n"
                    "Thank you,\n"
                    "Digital Finance System Team"
                )
                
                self.stdout.write(f"Sending reminder to {user.email} (EMI #{emi.emi_number} due in {days} days)...")
                
                notify_user(
                    user=user,
                    title=title,
                    message=message,
                    email=True,
                    sms=False # Assuming email is the priority as per request
                )
        
        self.stdout.write(self.style.SUCCESS("EMI reminders processing completed!"))
