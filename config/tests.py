from django.contrib.auth import get_user_model
from django.test import Client, SimpleTestCase, TestCase, override_settings

from .hosts import trusted_origins_from_hosts

SITE = "fe-senegal.uidt.sn"


class TrustedOriginsTests(SimpleTestCase):
    def test_derived_from_hosts(self):
        self.assertEqual(
            trusted_origins_from_hosts(["localhost", "127.0.0.1", "testserver", SITE, " www.x.sn ", ".uidt.sn", "10.0.0.5", "*", ""]),
            [
                f"https://{SITE}",
                f"https://www.{SITE}",
                "https://www.x.sn",
                "https://x.sn",
                "https://*.uidt.sn",
            ],
        )

    def test_no_duplicates(self):
        self.assertEqual(
            trusted_origins_from_hosts([SITE, SITE]),
            [f"https://{SITE}", f"https://www.{SITE}"],
        )

    def test_apex_and_www_origins(self):
        self.assertIn("https://fe-senegal.uidt.sn", trusted_origins_from_hosts(["fe-senegal.uidt.sn"]))
        self.assertIn("https://www.fe-senegal.uidt.sn", trusted_origins_from_hosts(["fe-senegal.uidt.sn"]))


@override_settings(ALLOWED_HOSTS=[SITE])
class AdminLoginCsrfTests(TestCase):
    """Reproduit l'erreur « Origin checking failed » vue sur le site en ligne."""

    def setUp(self):
        get_user_model().objects.create_superuser("chef", "chef@example.org", "mot-de-passe-test-123")

    def _login(self, origin):
        c = Client(enforce_csrf_checks=True, HTTP_HOST=SITE)
        c.get("/admin/login/")  # pose le cookie CSRF
        token = c.cookies["csrftoken"].value
        # connexion vue comme "http" par Django (proxy qui ne transmet pas le https), Origin en https
        return c.post(
            "/admin/login/",
            {"username": "chef", "password": "mot-de-passe-test-123", "csrfmiddlewaretoken": token, "next": "/admin/"},
            HTTP_ORIGIN=origin,
        )

    def test_login_refused_without_trusted_origin(self):
        with override_settings(CSRF_TRUSTED_ORIGINS=[]):
            self.assertEqual(self._login(f"https://{SITE}").status_code, 403)

    def test_login_works_with_derived_origin(self):
        with override_settings(CSRF_TRUSTED_ORIGINS=trusted_origins_from_hosts([SITE])):
            self.assertEqual(self._login(f"https://{SITE}").status_code, 302)

    def test_foreign_origin_still_refused(self):
        with override_settings(CSRF_TRUSTED_ORIGINS=trusted_origins_from_hosts([SITE])):
            self.assertEqual(self._login("https://site-malveillant.example").status_code, 403)


class SecurityHeaderTests(TestCase):
    def test_security_headers_are_present(self):
        response = self.client.get("/admin/login/")
        self.assertEqual(response["Referrer-Policy"], "same-origin")
        self.assertEqual(response["X-Content-Type-Options"], "nosniff")
        self.assertEqual(response["Permissions-Policy"], "camera=(), microphone=(), geolocation=()")
        self.assertEqual(response["Cross-Origin-Opener-Policy"], "same-origin")


class EnvFileTests(SimpleTestCase):
    def test_load_env_file(self):
        import os
        import tempfile
        from pathlib import Path

        from .env import load_env_file

        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / ".env"
            path.write_text(
                "# commentaire\nFE_TEST_A=valeur=avec=egal\nexport FE_TEST_B='cite'\nFE_TEST_C=nouveau\n\n",
                encoding="utf-8",
            )
            os.environ["FE_TEST_C"] = "deja-defini"
            try:
                load_env_file(path)
                self.assertEqual(os.environ["FE_TEST_A"], "valeur=avec=egal")
                self.assertEqual(os.environ["FE_TEST_B"], "cite")
                self.assertEqual(os.environ["FE_TEST_C"], "deja-defini")
            finally:
                for key in ("FE_TEST_A", "FE_TEST_B", "FE_TEST_C"):
                    os.environ.pop(key, None)

    def test_missing_file_is_ignored(self):
        from .env import load_env_file

        load_env_file("/chemin/inexistant/.env")
