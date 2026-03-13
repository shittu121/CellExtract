"""
test.py – Integration tests for the Smart Excel Processing System.

Tests run against a live Flask server on localhost:5000.
Start the API first with:  python api.py

Usage
─────
  python test.py              # all tests
  python test.py --unit       # unit tests only (no server needed)
"""
from __future__ import annotations

import io
import sys
import time
import unittest

import openpyxl
import requests

BASE = "http://localhost:5000/api"

# ── helpers ────────────────────────────────────────────────────────────────────

def _make_excel(rows: list[list]) -> bytes:
    """Create a minimal .xlsx file in memory."""
    wb = openpyxl.Workbook()
    ws = wb.active
    for row in rows:
        ws.append(row)
    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()


def _make_excel_with_title(rows: list[list]) -> bytes:
    """Excel with 2 blank rows before the header (tests header detection)."""
    return _make_excel([[""], [""]] + rows)


# ── unit tests (no server) ─────────────────────────────────────────────────────

class TestSmartExtractor(unittest.TestCase):

    def test_simple_header_detection(self):
        from smart_extractor import parse_excel
        data = _make_excel([
            ["Name", "Age", "Email", "Department"],
            ["Alice", 30, "alice@example.com", "Engineering"],
            ["Bob",   25, "bob@example.com",   "Marketing"],
        ])
        result = parse_excel(data)
        self.assertEqual(result["header_row"], 0)
        self.assertIn("Name", result["headers"])
        self.assertEqual(result["row_count"], 2)

    def test_header_detection_with_title_rows(self):
        from smart_extractor import parse_excel
        data = _make_excel_with_title([
            ["Product", "Price", "Quantity", "Category"],
            ["Widget A", 9.99,  100, "Electronics"],
            ["Widget B", 19.99, 50,  "Electronics"],
        ])
        result = parse_excel(data)
        self.assertEqual(result["header_row"], 2)
        self.assertIn("Product", result["headers"])

    def test_csv_parsing(self):
        from smart_extractor import parse_csv
        csv_text = "Name,Date,Amount\nAlice,2024-01-01,100\nBob,2024-01-02,200\n"
        result = parse_csv(csv_text.encode())
        self.assertEqual(result["header_row"], 0)
        self.assertEqual(result["headers"], ["Name", "Date", "Amount"])
        self.assertEqual(result["row_count"], 2)

    def test_duplicate_column_deduplication(self):
        from smart_extractor import parse_excel
        data = _make_excel([
            ["Name", "Name", "Value"],
            ["A", "B", 1],
        ])
        result = parse_excel(data)
        self.assertEqual(len(result["headers"]), 3)
        # Second "Name" should be renamed
        self.assertNotEqual(result["headers"][0], result["headers"][1])

    def test_empty_file(self):
        from smart_extractor import parse_excel
        data = _make_excel([])
        result = parse_excel(data)
        self.assertEqual(result["row_count"], 0)
        self.assertEqual(result["headers"], [])


# ── integration tests (requires running server) ────────────────────────────────

class TestAPI(unittest.TestCase):
    token: str = ""
    upload_id: int = 0

    @classmethod
    def setUpClass(cls):
        # Check server is up
        try:
            requests.get(BASE + "/auth/me", timeout=3)
        except requests.ConnectionError:
            raise unittest.SkipTest(
                "API server not reachable at localhost:5000. "
                "Start it with: python api.py"
            )

        ts = int(time.time())
        email = f"test_{ts}@example.com"
        r = requests.post(f"{BASE}/auth/register", json={"email": email, "password": "secret123"})
        assert r.status_code == 201, f"Register failed: {r.text}"
        cls.token = r.json()["data"]["access_token"]

    def _headers(self):
        return {"Authorization": f"Bearer {self.token}"}

    # -- auth --

    def test_01_me(self):
        r = requests.get(f"{BASE}/auth/me", headers=self._headers())
        self.assertEqual(r.status_code, 200)
        self.assertIn("email", r.json()["data"])

    def test_02_me_unauthenticated(self):
        r = requests.get(f"{BASE}/auth/me")
        self.assertEqual(r.status_code, 401)

    def test_03_duplicate_register(self):
        ts = int(time.time())
        email = f"dup_{ts}@example.com"
        requests.post(f"{BASE}/auth/register", json={"email": email, "password": "secret123"})
        r = requests.post(f"{BASE}/auth/register", json={"email": email, "password": "secret123"})
        self.assertEqual(r.status_code, 409)

    # -- uploads --

    def test_10_upload_excel(self):
        data = _make_excel([
            ["Employee", "Salary", "Department", "Hire Date"],
            ["Alice",      90000, "Engineering",  "2022-01-15"],
            ["Bob",        75000, "Marketing",    "2021-06-01"],
            ["Carol",      85000, "Engineering",  "2023-03-10"],
        ])
        files = {"file": ("employees.xlsx", data, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")}
        r = requests.post(f"{BASE}/uploads", headers=self._headers(), files=files)
        self.assertEqual(r.status_code, 201)
        body = r.json()["data"]
        self.assertIn("id", body)
        TestAPI.upload_id = body["id"]
        self.assertIn("Employee", body["headers"])
        self.assertEqual(body["row_count"], 3)

    def test_11_list_uploads(self):
        r = requests.get(f"{BASE}/uploads", headers=self._headers())
        self.assertEqual(r.status_code, 200)
        body = r.json()["data"]
        self.assertIn("items", body)
        self.assertGreaterEqual(body["total"], 1)

    def test_12_get_upload(self):
        uid = TestAPI.upload_id
        r = requests.get(f"{BASE}/uploads/{uid}", headers=self._headers())
        self.assertEqual(r.status_code, 200)

    def test_13_get_rows(self):
        uid = TestAPI.upload_id
        r = requests.get(f"{BASE}/uploads/{uid}/rows", headers=self._headers())
        self.assertEqual(r.status_code, 200)
        body = r.json()["data"]
        self.assertEqual(body["total"], 3)

    def test_14_get_rows_with_filter(self):
        uid = TestAPI.upload_id
        r = requests.get(
            f"{BASE}/uploads/{uid}/rows",
            headers=self._headers(),
            params={"Department": "Engineering"},
        )
        self.assertEqual(r.status_code, 200)
        body = r.json()["data"]
        self.assertEqual(body["total"], 2)

    def test_15_search(self):
        r = requests.get(
            f"{BASE}/uploads/search",
            headers=self._headers(),
            params={"q": "employees"},
        )
        self.assertEqual(r.status_code, 200)
        body = r.json()["data"]
        self.assertGreaterEqual(body["total"], 1)

    def test_16_upload_csv(self):
        csv_bytes = b"Name,Score,Grade\nAlice,95,A\nBob,82,B\nCarol,78,C\n"
        files = {"file": ("grades.csv", csv_bytes, "text/csv")}
        r = requests.post(f"{BASE}/uploads", headers=self._headers(), files=files)
        self.assertEqual(r.status_code, 201)
        body = r.json()["data"]
        self.assertEqual(body["row_count"], 3)

    def test_17_list_sheets(self):
        data = _make_excel([["Col1"], ["val1"]])
        files = {"file": ("test.xlsx", data, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")}
        r = requests.post(f"{BASE}/uploads/sheets", headers=self._headers(), files=files)
        self.assertEqual(r.status_code, 200)
        body = r.json()["data"]
        self.assertIn("sheets", body)

    def test_18_upload_invalid_type(self):
        files = {"file": ("data.txt", b"hello", "text/plain")}
        r = requests.post(f"{BASE}/uploads", headers=self._headers(), files=files)
        self.assertEqual(r.status_code, 400)

    def test_20_delete_upload(self):
        uid = TestAPI.upload_id
        r = requests.delete(f"{BASE}/uploads/{uid}", headers=self._headers())
        self.assertEqual(r.status_code, 200)

    def test_21_get_deleted_upload(self):
        uid = TestAPI.upload_id
        r = requests.get(f"{BASE}/uploads/{uid}", headers=self._headers())
        self.assertEqual(r.status_code, 404)


# ── entry point ────────────────────────────────────────────────────────────────

if __name__ == "__main__":
    if "--unit" in sys.argv:
        suite = unittest.TestLoader().loadTestsFromTestCase(TestSmartExtractor)
    else:
        suite = unittest.TestLoader().loadTestsFromModule(sys.modules[__name__])

    runner = unittest.TextTestRunner(verbosity=2)
    result = runner.run(suite)
    sys.exit(0 if result.wasSuccessful() else 1)
