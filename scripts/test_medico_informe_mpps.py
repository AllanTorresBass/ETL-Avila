"""Stamp ownership for a blank MPPS. Fixtures are not real doctors."""

from __future__ import annotations

import unittest

from medico_informe_mpps import classify, stamp_numbers

STAMP = """DRA. MARIA LOPEZ RIVAS
MEDICO INTERNISTA
CMT: 1.234 MPPS: 123456
"""

OTHER = """DRA ANA TORRES
MEDICO
DR PEDRO RUIZ
MPPS: 222222
"""


class StampNumbers(unittest.TestCase):
    def test_one_stamp_number(self):
        found = stamp_numbers("MARIA LOPEZ RIVAS", [STAMP])
        self.assertEqual(found, {"123456"})
        self.assertEqual(classify(found, set()), ("fill", "123456"))

    def test_two_numbers_conflict(self):
        other = STAMP.replace("123456", "654321")
        found = stamp_numbers("MARIA LOPEZ RIVAS", [STAMP, other])
        self.assertEqual(classify(found, set()), ("conflict", None))

    def test_taken_number_is_not_a_fill(self):
        found = stamp_numbers("MARIA LOPEZ RIVAS", [STAMP])
        self.assertEqual(classify(found, {"123456"}), ("taken", None))

    def test_number_next_to_the_other_name_is_ignored(self):
        self.assertEqual(stamp_numbers("ANA TORRES", [OTHER]), set())
        self.assertEqual(stamp_numbers("PEDRO RUIZ", [OTHER]), {"222222"})
        self.assertEqual(classify(set(), set()), ("none", None))
