odoo.define('odoo_attendance_user_location.my_attendances', function (require) {
    "use strict";

    var MyAttendances = require("hr_attendance.my_attendances");
    var KioskConfirm = require("hr_attendance.kiosk_confirm");
    var session = require("web.session");
    var Dialog = require("web.Dialog");
    var core = require("web.core");
    var QWeb = core.qweb;

    var latitude;
    var longitude;

    /*************************************
     *  EXTEND MY ATTENDANCES (EMPLOYEE)
     *************************************/
    MyAttendances.include({

        update_attendance: function () {
            var self = this;

            // If browser supports geo-location
            if (navigator.geolocation) {

                navigator.geolocation.getCurrentPosition(
                    function (position) {

                        latitude = position.coords.latitude;
                        longitude = position.coords.longitude;

                        var ctx = _.extend({}, session.user_context, {
                            latitude: latitude,
                            longitude: longitude,
                        });

                        self._rpc({
                            model: 'hr.employee',
                            method: 'attendance_manual',
                            args: [[self.employee.id], 'hr_attendance.hr_attendance_action_my_attendances'],
                            context: ctx,
                        }).then(function (result) {
                            if (result.action) {
                                self.do_action(result.action);
                            } else if (result.warning) {
                                self.displayNotification({
                                    title: result.warning,
                                    type: 'danger'
                                });
                            }
                        });
                    },

                    function (error) {
                        if (error) {
                            var d = new Dialog(self, {
                                title: error.message,
                                size: "medium",
                                $content: $('<main/>', {
                                    role: 'alert',
                                    text: error.message + ". Check if your connection is secure (HTTPS).",
                                }),
                                buttons: [{
                                    text: "OK",
                                    classes: "btn-primary",
                                    click: function () {
                                        d.close();
                                    }
                                }],
                            });
                            d.open();
                        }
                    }
                );

            } else {

                // Browser does NOT support geo-location
                self._rpc({
                    model: 'hr.employee',
                    method: 'attendance_manual',
                    args: [[self.employee.id], 'hr_attendance.hr_attendance_action_my_attendances'],
                    context: session.user_context,
                }).then(function (result) {
                    if (result.action) {
                        self.do_action(result.action);
                    } else if (result.warning) {
                        self.displayNotification({
                            title: result.warning,
                            type: 'danger'
                        });
                    }
                });
            }
        },
    });

    /*************************************
     *      EXTEND KIOSK MODE CONFIRM
     *************************************/
    KioskConfirm.include({

        events: _.extend({}, KioskConfirm.prototype.events, {

            // Sign in/out icon click
            "click .o_hr_attendance_sign_in_out_icon": _.debounce(function () {

                var self = this;

                if (navigator.geolocation) {

                    navigator.geolocation.getCurrentPosition(
                        function (position) {

                            latitude = position.coords.latitude;
                            longitude = position.coords.longitude;

                            var ctx = _.extend({}, session.user_context, {
                                latitude: latitude,
                                longitude: longitude,
                            });

                            self._rpc({
                                model: 'hr.employee',
                                method: 'attendance_manual',
                                args: [[self.employee_id], self.next_action],
                                context: ctx,
                            }).then(function (result) {
                                if (result.action) {
                                    self.do_action(result.action);
                                } else if (result.warning) {
                                    self.displayNotification({
                                        title: result.warning,
                                        type: 'danger'
                                    });
                                }
                            });

                        },

                        function (error) {
                            var d = new Dialog(self, {
                                title: error.message,
                                size: "medium",
                                $content: $('<main/>', {
                                    role: 'alert',
                                    text: error.message + ". Check if your connection is secure (HTTPS).",
                                }),
                                buttons: [{
                                    text: "OK",
                                    classes: "btn-primary",
                                    click: function () {
                                        d.close();
                                    }
                                }],
                            });
                            d.open();
                        }
                    );
                }

            }, 200),

            // PIN Pad click
            "click .o_hr_attendance_pin_pad_button_ok": _.debounce(function () {

                var self = this;
                self.pin_pad = true;

                if (navigator.geolocation) {

                    navigator.geolocation.getCurrentPosition(
                        function (position) {

                            latitude = position.coords.latitude;
                            longitude = position.coords.longitude;

                            var ctx = _.extend({}, session.user_context, {
                                latitude: latitude,
                                longitude: longitude,
                            });

                            self._rpc({
                                model: 'hr.employee',
                                method: 'attendance_manual',
                                args: [[self.employee_id], self.next_action, self.$('.o_hr_attendance_PINbox').val()],
                                context: ctx,
                            }).then(function (result) {

                                if (result.action) {
                                    self.do_action(result.action);
                                } else if (result.warning) {
                                    self.displayNotification({
                                        title: result.warning,
                                        type: 'danger',
                                    });

                                    self.$('.o_hr_attendance_PINbox').val('');

                                    setTimeout(function () {
                                        self.$('.o_hr_attendance_pin_pad_button_ok').removeAttr("disabled");
                                    }, 500);
                                }

                            });

                        },

                        function (error) {
                            var d = new Dialog(self, {
                                title: error.message,
                                size: "medium",
                                $content: $('<main/>', {
                                    role: 'alert',
                                    text: error.message + ". Check if your connection is secure (HTTPS).",
                                }),
                                buttons: [{
                                    text: "OK",
                                    classes: "btn-primary",
                                    click: function () {
                                        d.close();
                                    }
                                }],
                            });
                            d.open();
                        }
                    );
                }

            }, 200),

        }),

    });

});
