import Adw from 'gi://Adw';
import Gio from 'gi://Gio';
import Gtk from 'gi://Gtk';

import {ExtensionPreferences} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

export default class TransparentTopBarPrefs extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = this.getSettings();

        const page = new Adw.PreferencesPage({
            title: 'General',
            icon_name: 'preferences-system-symbolic',
        });
        window.add(page);

        const group = new Adw.PreferencesGroup({
            title: 'Top Bar Transparency',
            description: 'Adjust transparency of the GNOME top bar.',
        });
        page.add(group);

        // Enabled toggle
        const enabledRow = new Adw.SwitchRow({
            title: 'Enable transparency',
            subtitle: 'Apply transparent background to the top panel',
        });
        group.add(enabledRow);
        settings.bind('enabled', enabledRow, 'active', Gio.SettingsBindFlags.DEFAULT);

        // Opacity slider
        const opacityRow = new Adw.ActionRow({
            title: 'Opacity',
            subtitle: '0.0 = fully transparent, 1.0 = opaque',
        });
        group.add(opacityRow);

        const adjustment = new Gtk.Adjustment({
            lower: 0,
            upper: 1,
            step_increment: 0.05,
            page_increment: 0.1,
            value: settings.get_double('opacity'),
        });

        const scale = new Gtk.Scale({
            adjustment,
            digits: 2,
            draw_value: true,
            value_pos: Gtk.PositionType.RIGHT,
            hexpand: true,
            width_request: 220,
        });
        opacityRow.add_suffix(scale);
        opacityRow.activatable_widget = scale;

        adjustment.connect('value-changed', () => {
            settings.set_double('opacity', adjustment.get_value());
        });

        // Keep slider in sync if changed externally
        this._opacityChangedId = settings.connect('changed::opacity', () => {
            const v = settings.get_double('opacity');
            if (Math.abs(adjustment.get_value() - v) > 0.0001) {
                adjustment.set_value(v);
            }
        });

        window.connect('close-request', () => {
            if (this._opacityChangedId) {
                settings.disconnect(this._opacityChangedId);
                this._opacityChangedId = null;
            }
        });
    }
}
