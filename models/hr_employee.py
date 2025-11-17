# -*- coding: utf-8 -*-
from geopy.geocoders import Nominatim
from geopy.exc import GeocoderUnavailable, GeocoderTimedOut
from odoo import models, fields, exceptions, _


class HrEmployee(models.Model):
    _inherit = 'hr.employee'

    previous_attendance_change_date = fields.Datetime(
        string="Previous Attendance Change Date"
    )

    def attendance_manual(self, next_action, entered_pin=None):
        """Override method to add latitude and longitude"""
        self.ensure_one()
        latitudes = self.env.context.get('latitude', False)
        longitudes = self.env.context.get('longitude', False)
        attendance_user_and_no_pin = self.user_has_groups(
            'hr_attendance.group_hr_attendance_user,'
            '!hr_attendance.group_hr_attendance_use_pin')
        can_check_without_pin = (attendance_user_and_no_pin or self.user_id ==
                                 self.env.user and entered_pin is None)
        if (can_check_without_pin or entered_pin is not None and entered_pin ==
                self.sudo().pin):
            return self._attendance_action(latitudes, longitudes, next_action)
        if not self.user_has_groups('hr_attendance.group_hr_attendance_user'):
            return {'warning': _('To activate Kiosk mode without pin code, you '
                                 'must have access right as an Officer or above '
                                 'in the Attendance app. Please contact your '
                                 'administrator.')}
        return {'warning': _('Wrong PIN')}

    def _attendance_action(self, latitudes, longitudes, next_action):
        """Changes the attendance of the employee."""
        self.ensure_one()
        employee = self.sudo()
        try:
            action_message = self.env.ref('hr_attendance.hr_attendance_action_greeting_message')
        except ValueError:
            raise exceptions.UserError(_('Action message not found. Please ensure hr_attendance module is installed.'))

        action_message['previous_attendance_change_date'] = (
            employee.last_attendance_id and (
                employee.last_attendance_id.check_out
                or employee.last_attendance_id.check_in
            ) or False
        )
        action_message['employee_name'] = employee.name
        action_message['barcode'] = employee.barcode
        action_message['next_action'] = next_action
        action_message['hours_today'] = employee.hours_today

        if employee.user_id:
            modified_attendance = employee.with_user(employee.user_id)._attendance_action_change(
                longitudes, latitudes)
        else:
            modified_attendance = employee._attendance_action_change(longitudes, latitudes)

        action_message['attendance'] = modified_attendance.read()[0]
        action_message['total_overtime'] = employee.total_overtime

        action_message['overtime_today'] = self.env['hr.attendance.overtime'].sudo().search(
            [('employee_id', '=', employee.id),
             ('date', '=', fields.Date.context_today(self)),
             ('adjustment', '=', False)]
        ).duration or 0

        return {'action': action_message}

    def _attendance_action_change(self, longitudes, latitudes):
        """Check In/Check Out action with geolocation, fallback if geolocation fails."""
        self.ensure_one()
        action_date = fields.Datetime.now()
        address = 'Location not available'
        location_url = ''

        # Try to get the geolocation
        if latitudes and longitudes:
            geolocator = Nominatim(user_agent='my-app')
            try:
                location = geolocator.reverse(f"{latitudes}, {longitudes}", timeout=10)
                address = location.address if location else address
                location_url = 'https://www.google.com/maps/place/' + address if location else ''
            except (GeocoderUnavailable, GeocoderTimedOut):
                # Fallback: keep default address
                pass

        # Check In
        if self.attendance_state != 'checked_in':
            vals = {
                'employee_id': self.id,
                'checkin_address': address,
                'checkin_latitude': latitudes,
                'checkin_longitude': longitudes,
                'checkin_location': location_url,
            }
            return self.env['hr.attendance'].create(vals)

        # Check Out
        attendance = self.env['hr.attendance'].search(
            [('employee_id', '=', self.id), ('check_out', '=', False)], limit=1
        )
        if attendance:
            attendance.write({
                'checkout_address': address,
                'checkout_latitude': latitudes,
                'checkout_longitude': longitudes,
                'checkout_location': location_url,
                'check_out': action_date
            })
        else:
            raise exceptions.UserError(_(
                'Cannot perform check out on %(empl_name)s, could not find corresponding check in. '
                'Your attendances may have been modified manually by HR.'
            ) % {'empl_name': self.name})

        return attendance
