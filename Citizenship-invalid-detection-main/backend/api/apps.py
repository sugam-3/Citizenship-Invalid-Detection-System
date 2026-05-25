from django.apps import AppConfig


class ApiConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'api'

    def ready(self):
        # We start the scheduler here. It runs in a background thread.
        # Ensure it only runs once and not in the main reloader.
        import os
        if os.environ.get('RUN_MAIN') == 'true':
            from .scheduler import start_reminder_scheduler
            start_reminder_scheduler()

