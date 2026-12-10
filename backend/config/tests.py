import os
from unittest.mock import patch

from django.core.exceptions import ImproperlyConfigured
from django.test import SimpleTestCase

from config.settings import _env_bool, _postgres_database_from_url


class PostgresDatabaseUrlTests(SimpleTestCase):
    def test_parses_supabase_connection_url(self):
        database = _postgres_database_from_url(
            "postgresql://postgres.project:pass%40word"
            "@db.example.com:6543/postgres?sslmode=verify-full"
        )

        self.assertEqual(database["ENGINE"], "django.db.backends.postgresql")
        self.assertEqual(database["NAME"], "postgres")
        self.assertEqual(database["USER"], "postgres.project")
        self.assertEqual(database["PASSWORD"], "pass@word")
        self.assertEqual(database["HOST"], "db.example.com")
        self.assertEqual(database["PORT"], 6543)
        self.assertEqual(database["OPTIONS"], {"sslmode": "verify-full"})
        self.assertEqual(database["CONN_MAX_AGE"], 0)

    def test_rejects_non_postgres_connection_urls(self):
        with self.assertRaises(ImproperlyConfigured):
            _postgres_database_from_url("https://db.example.com/postgres")

    def test_rejects_urls_without_a_database_name(self):
        with self.assertRaises(ImproperlyConfigured):
            _postgres_database_from_url("postgresql://user:pass@db.example.com")

    def test_environment_boolean_rejects_invalid_values(self):
        with patch.dict(os.environ, {"DJANGO_DEBUG": "sometimes"}):
            with self.assertRaises(ImproperlyConfigured):
                _env_bool("DJANGO_DEBUG", default=True)
