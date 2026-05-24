#!/bin/bash
celery -A app.workers.celery_app beat --loglevel=info