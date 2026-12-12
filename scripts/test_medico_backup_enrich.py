"""Roster parsing and name matching. Fixtures are not real doctors."""

from __future__ import annotations

import unittest

from medico_backup_enrich import (
    RosterRow,
    match_name,
    merged_fields,
    parse_directory_rows,
    parse_letterhead,
    parse_receipt_rows,
    parse_staff_paragraphs,
    stamp_candidates,
)

DIRECTORY = [
    ["CONTACTO DE SEGUROS ALIADOS"],
    ["SEGURO", "CONTACTO", "E-MAIL"],
]

DOCTORS = [
    ["ESPCIALIDAD", "DOCTOR (A)", "TELEFONO", "SECRETARIA", "TELEFONO", "DIRECCION CONSULTORIO", "OBSERVACION"],
    ["TRAUMATOLOGIA", "Juan Perez", "0412-0000000", "Ana", "0414-1111111", "Centro Uno", "Lunes a viernes"],
    ["", "", "", "", "", "Piso 2", "Horario: 8:00 AM"],
    ["PEDIATRIA", "Maria Lopez", "N/A", "N/A", "N/A", "Centro Dos", "Directora"],
]


class ParseRoster(unittest.TestCase):
    def test_insurer_sheet_is_not_a_roster(self):
        self.assertEqual(parse_directory_rows(DIRECTORY, "aliados.xlsx"), [])

    def test_directory_keeps_the_doctor_phone_and_a_wrapped_address(self):
        rows = parse_directory_rows(DOCTORS, "directorio.xlsx")
        self.assertEqual(len(rows), 2)
        self.assertEqual(rows[0].phone, "0412-0000000")
        self.assertEqual(rows[0].consultorio_address, "Centro Uno Piso 2")
        self.assertIn("8:00", rows[0].schedule_text or "")
        self.assertIsNone(rows[1].phone)
        self.assertIsNone(rows[1].schedule_text)

    def test_staff_list_reads_name_place_and_hours(self):
        rows = parse_staff_paragraphs(
            [
                "MEDICO",
                "DR. JUAN PEREZ",
                "MEDICINA GENERAL",
                "Consultorio Centro Uno",
                "LUNES A VIERNES HORARIO: 2:00 PM",
            ],
            "staff.docx",
        )
        self.assertEqual(rows[0].name, "JUAN PEREZ")
        self.assertEqual(rows[0].consultorio_address, "Consultorio Centro Uno")
        self.assertIn("HORARIO", rows[0].schedule_text or "")

    def test_receipt_keeps_the_cedula_and_not_the_amount(self):
        rows = parse_receipt_rows(
            [
                ["MEDICO ASOCIADO: Juan Perez", "V-12.345.678", "MONTO USD", "40"],
                ["ESPECIALIDAD: PEDIATRIA"],
            ],
            "recibos.xlsx",
        )
        self.assertEqual(rows[0].cedula, "v12345678")
        self.assertTrue(rows[0].gps_staff)

    def test_letterhead_reads_colegio_and_personal_rif(self):
        row = parse_letterhead(
            [
                "G.P.S. RIF J-41029281-4",
                "Dra. Ana Torres",
                "CMT: 1234 MPPS: 98765",
                "RIF-V123456789 TELF: 0412-0000000",
            ],
            "constancia.docx",
        )
        self.assertIsNotNone(row)
        assert row is not None
        self.assertEqual(row.colegio_number, "1234")
        self.assertEqual(row.mpps, "98765")
        self.assertEqual(row.rif, "V-123456789")
        self.assertEqual(row.phone, "0412-0000000")


class Match(unittest.TestCase):
    def test_one_doctor_matches_and_two_do_not(self):
        doctors = [
            {"id": "a", "name_folded": "JUAN PEREZ"},
            {"id": "b", "name_folded": "JUAN PEREZ"},
            {"id": "c", "name_folded": "MARIA LOPEZ RIVAS"},
        ]
        self.assertEqual(match_name(doctors, "Juan Perez")[1], "ambiguous")
        found, reason = match_name(doctors, "Maria Lopez")
        self.assertEqual((found["id"] if found else None, reason), ("c", "tokens"))
        self.assertEqual(match_name(doctors, "Ana")[1], "short")

    def test_two_phones_are_not_merged(self):
        chosen, conflicts, gps = merged_fields(
            [
                RosterRow("Juan Perez", "a.xlsx", phone="0412-0000000", gps_staff=True),
                RosterRow("Juan Perez", "b.xlsx", phone="0414-1111111", gps_staff=True),
            ]
        )
        self.assertNotIn("phone", chosen)
        self.assertEqual(conflicts, ["phone"])
        self.assertTrue(gps)


class Stamp(unittest.TestCase):
    def test_a_wider_stamp_ignores_the_clinic_rif(self):
        text = """
        DRA. ANA TORRES
        COLEGIO DE MEDICOS 4321
        R.I.F. V-12345678-9
        G.P.S. RIF J-41029281-4
        """
        found = stamp_candidates(text, "ANA TORRES", None)
        self.assertEqual(found["colegio_number"], "4321")
        self.assertEqual(found["rif"], "V-123456789")


if __name__ == "__main__":
    unittest.main()
