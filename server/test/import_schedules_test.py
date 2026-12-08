import importlib.util
from pathlib import Path
import unittest

spec = importlib.util.spec_from_file_location('importer', Path(__file__).parents[1] / 'scripts/import-schedules.py')
importer = importlib.util.module_from_spec(spec)
spec.loader.exec_module(importer)


class ImportTests(unittest.TestCase):
    def test_course_parser_keeps_real_room_and_blocks_unresolved_times(self):
        xml = '''<subject><cascadingCourses><cascadingCourse id="CS 100"><detailedSections>
        <detailedSection><startDate>08-24-26Z</startDate><endDate>12-09-26Z</endDate><meetings>
        <meeting><buildingName>Campus Instructional Facility</buildingName><roomNumber>101</roomNumber><daysOfTheWeek>T R</daysOfTheWeek><start>12:00PM</start><end>01:00PM</end></meeting>
        <meeting><buildingName>Campus Instructional Facility</buildingName><roomNumber>102</roomNumber><start>ARRANGED</start></meeting>
        <meeting><buildingName>n.a.</buildingName><roomNumber>ONLINE</roomNumber></meeting>
        </meetings></detailedSection></detailedSections></cascadingCourse></cascadingCourses></subject>'''
        result = importer.parse_subject(xml)
        self.assertEqual(len(result), 2)
        self.assertEqual(result[0]['start'], 720)
        self.assertEqual(result[0]['days'], 'TR')
        self.assertEqual(result[0]['last'], '2026-12-09')
        self.assertTrue(result[1]['unresolved'])

    def test_missing_course_structure_fails_import(self):
        with self.assertRaises(ValueError):
            importer.parse_subject('<error>Unavailable</error>')

    def test_library_closed_unknown_cutoff_and_overnight(self):
        result = importer.parse_calendar({'success': True, 'no_hours_date': '2026-12-11T00:00:00', 'nextSevenDays': [
            {'date': '12/07/2026', 'hours': [{'startTime': '2026-12-07T08:30:00', 'endTime': '2026-12-08T02:00:00'}]},
            {'date': '12/08/2026', 'hours': [{'label': 'Closed'}]},
            {'date': '12/09/2026', 'hours': [{'label': 'To Be Announced'}]},
            {'date': '12/11/2026', 'hours': [{'label': 'Closed'}]},
        ]})
        self.assertEqual(result, {'2026-12-07': [[510, 1560]], '2026-12-08': []})

    def test_failed_calendar_does_not_become_closed(self):
        with self.assertRaises(ValueError):
            importer.parse_calendar({'success': False})


if __name__ == '__main__':
    unittest.main()
