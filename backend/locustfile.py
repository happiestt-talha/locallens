from locust import HttpUser, task, between

class LocalLensUser(HttpUser):
    wait_time = between(1, 3)

    @task(3)
    def get_feed(self):
        """Fetch the main feed (3x more frequent)"""
        self.client.get("/api/v1/feed?page=1&limit=20")

    @task(1)
    def get_trending(self):
        """Fetch trending articles"""
        self.client.get("/api/v1/trending")

    @task(1)
    def search(self):
        """Search for articles"""
        self.client.get("/api/v1/search?q=karachi")
