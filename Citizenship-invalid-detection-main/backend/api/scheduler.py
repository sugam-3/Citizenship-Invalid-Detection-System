from django.utils import timezone
from datetime import timedelta
from api.models import EMISchedule
from api.notifications import notify_user
import threading
import time

def send_emi_reminders_task():
    """Logic to find and send EMI reminders"""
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
            # Clear subject with amount as requested
            title = f"EMI Due Reminder: NPR {emi.emi_amount} - Due on {emi.due_date}"
            
            message = (
                f"Hello {user.first_name},\n\n"
                f"This is an automated reminder that your EMI is due soon.\n\n"
                f"PAYMENT DETAILS:\n"
                f"------------------------\n"
                f"EMI AMOUNT TO PAY: NPR {emi.emi_amount}\n"
                f"DUE DATE: {emi.due_date}\n"
                f"EMI NUMBER: #{emi.emi_number}\n"
                f"APPLICATION NO: {emi.application.application_number}\n"
                f"------------------------\n\n"
                f"Please log in to your account and complete the payment using eSewa or Bank Transfer to avoid any penalties.\n\n"
                "Thank you,\n"
                "Digital Finance System Team"
            )
            
            # Send Notification
            notify_user(
                user=user,
                title=title,
                message=message,
                email=True,
                sms=False
            )

def run_background_scheduler():
    """A simple thread-based scheduler that runs the task every 24 hours"""
    while True:
        try:
            send_emi_reminders_task()
        except Exception as e:
            print(f"Background Reminder Task Failed: {str(e)}")
        
        # Day wait (86400 seconds)
        time.sleep(86400)

def start_reminder_scheduler():
    """Called from apps.py to start the scheduler in a single thread"""
    thread = threading.Thread(target=run_background_scheduler, daemon=True)
    thread.start()
