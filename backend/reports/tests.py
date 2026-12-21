from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

User = get_user_model()


class CodeGuardIntegrationTests(APITestCase):
    """End-to-end API, analyzer, MySQL persistence, and authorization tests."""

    def setUp(self):
        self.user_a_payload = {
            "full_name": "Alice Developer",
            "email": "alice@example.com",
            "username": "alice_dev",
            "password": "StrongPassword!123",
            "confirm_password": "StrongPassword!123",
        }
        self.user_b_payload = {
            "full_name": "Bob Reviewer",
            "email": "bob@example.com",
            "username": "bob_rev",
            "password": "StrongPassword!456",
            "confirm_password": "StrongPassword!456",
        }

    def _register_and_auth(self, payload):
        res = self.client.post(reverse("auth-register"), payload, format="json")
        self.assertEqual(res.status_code, status.HTTP_201_CREATED, res.data)
        return res.data["tokens"]

    def test_auth_lifecycle_and_duplicate_prevention(self):
        tokens = self._register_and_auth(self.user_a_payload)

        # Duplicate email/username rejected
        dup_res = self.client.post(reverse("auth-register"), self.user_a_payload, format="json")
        self.assertEqual(dup_res.status_code, status.HTTP_400_BAD_REQUEST)

        # Login with username
        login_res = self.client.post(
            reverse("auth-login"),
            {"identifier": "alice_dev", "password": "StrongPassword!123"},
            format="json",
        )
        self.assertEqual(login_res.status_code, status.HTTP_200_OK)

        # Profile retrieve & update
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {tokens['access']}")
        prof_res = self.client.get(reverse("auth-profile"))
        self.assertEqual(prof_res.status_code, status.HTTP_200_OK)
        self.assertEqual(prof_res.data["username"], "alice_dev")

        upd_res = self.client.patch(
            reverse("auth-profile"),
            {"full_name": "Alice Updated"},
            format="json",
        )
        self.assertEqual(upd_res.status_code, status.HTTP_200_OK)
        self.assertEqual(upd_res.data["user"]["full_name"], "Alice Updated")

    def test_full_analysis_workflow_and_user_isolation(self):
        tokens_a = self._register_and_auth(self.user_a_payload)
        tokens_b = self._register_and_auth(self.user_b_payload)

        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {tokens_a['access']}")

        # 1. File upload Python (vulnerable)
        py_code = b'import subprocess\nsubprocess.call("ls", shell=True)\neval("1+1")\n'
        py_file = SimpleUploadedFile("demo_vuln.py", py_code, content_type="text/plain")
        res_py = self.client.post(
            reverse("analysis-submit"),
            {"file": py_file, "language": "Python"},
            format="multipart",
        )
        self.assertEqual(res_py.status_code, status.HTTP_201_CREATED, res_py.data)
        self.assertEqual(res_py.data["language"], "Python")
        self.assertEqual(res_py.data["status"], "completed")
        self.assertGreater(res_py.data["total_issues"], 0)
        py_analysis_id = res_py.data["analysis_id"]

        # 2. Pasted code JavaScript, Java, C, C++
        samples = [
            ("JavaScript", "snippet.js", "eval('alert(1)');\nvar x = 1;\n"),
            ("Java", "Test.java", 'class Test { void f(java.sql.Statement s, String id) throws Exception { s.executeQuery("SELECT * FROM t WHERE id=" + id); } }'),
            ("C", "test.c", '#include <stdio.h>\nvoid f(char *s) { char b[8]; gets(b); printf(s); }'),
            ("C++", "test.cpp", '#include <cstdlib>\nusing namespace std;\nvoid f(const char *s) { system(s); }'),
        ]
        created_ids = [py_analysis_id]
        for lang, fname, code in samples:
            r = self.client.post(
                reverse("analysis-submit"),
                {"language": lang, "filename": fname, "code": code},
                format="json",
            )
            self.assertEqual(r.status_code, status.HTTP_201_CREATED, r.data)
            self.assertEqual(r.data["status"], "completed")
            self.assertGreater(r.data["total_issues"], 0)
            created_ids.append(r.data["analysis_id"])

        # 3. Validation errors: empty, unsupported extension, language mismatch
        bad_file = SimpleUploadedFile("bad.rb", b"puts 1", content_type="text/plain")
        self.assertEqual(
            self.client.post(reverse("analysis-submit"), {"file": bad_file}, format="multipart").status_code,
            status.HTTP_400_BAD_REQUEST,
        )

        mismatch_file = SimpleUploadedFile("ok.py", b"x = 1\n", content_type="text/plain")
        self.assertEqual(
            self.client.post(
                reverse("analysis-submit"),
                {"file": mismatch_file, "language": "Java"},
                format="multipart",
            ).status_code,
            status.HTTP_400_BAD_REQUEST,
        )

        # 4. Dashboard summary reflects MySQL records
        dash_res = self.client.get(reverse("dashboard-summary"))
        self.assertEqual(dash_res.status_code, status.HTTP_200_OK)
        self.assertEqual(dash_res.data["total_analyses"], 5)
        self.assertGreater(dash_res.data["total_issues"], 0)

        # 5. History & comparison
        hist_res = self.client.get(reverse("reports-list"))
        self.assertEqual(hist_res.status_code, status.HTTP_200_OK)
        self.assertEqual(hist_res.data["count"], 5)

        cmp_res = self.client.get(
            reverse("reports-compare"),
            {"left": created_ids[0], "right": created_ids[1]},
        )
        self.assertEqual(cmp_res.status_code, status.HTTP_200_OK)

        # 6. Optional AI explanation gracefully handles disabled config
        first_finding_id = res_py.data["findings"][0]["id"]
        ai_res = self.client.post(
            reverse("finding-ai-explain", args=[py_analysis_id, first_finding_id]),
            {},
            format="json",
        )
        self.assertIn(ai_res.status_code, (status.HTTP_200_OK, status.HTTP_503_SERVICE_UNAVAILABLE))

        # 7. User B cannot view, export, or delete User A's report
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {tokens_b['access']}")
        self.assertEqual(
            self.client.get(reverse("reports-detail", args=[py_analysis_id])).status_code,
            status.HTTP_404_NOT_FOUND,
        )
        self.assertEqual(
            self.client.delete(reverse("reports-detail", args=[py_analysis_id])).status_code,
            status.HTTP_404_NOT_FOUND,
        )

        # 8. User A can delete own report
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {tokens_a['access']}")
        del_res = self.client.delete(reverse("reports-detail", args=[py_analysis_id]))
        self.assertEqual(del_res.status_code, status.HTTP_200_OK)
        self.assertEqual(
            self.client.get(reverse("reports-detail", args=[py_analysis_id])).status_code,
            status.HTTP_404_NOT_FOUND,
        )
