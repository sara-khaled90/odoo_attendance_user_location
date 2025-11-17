# -*- coding: utf-8 -*-
{
    'name': 'Geo Location in HR Attendance',
    'version': '13.0.1.0.0',
    'category': 'Human Resources',
    'summary': "Add employee check-in/check-out location to attendance",
    'description': "This module stores geolocation data (address, latitude, longitude, map link) during attendance check-in and check-out.",
    'author': 'Cybrosys Techno Solutions',
    'company': 'Cybrosys Techno Solutions',
    'maintainer': 'Cybrosys Techno Solutions',
    'website': 'https://www.cybrosys.com',
    'depends': ['hr_attendance'],
    'data': [
        'views/hr_attendance_views.xml',
    ],
    'external_dependencies': {
        'python': ['geopy'],
    },
    'images': ['static/description/banner.jpg'],
    'license': 'AGPL-3',
    'installable': True,
    'auto_install': False,
    'application': False,
    'qweb': [
         'static/src/xml/*.xml',
    ],

}
    
