import GLib from 'gi://GLib';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';

export default class TransparentTopBarExtension extends Extension {
    enable() {
        this._settings = this.getSettings();
        this._overviewShowingId = null;
        this._overviewShownId = null;
        this._overviewHidingId = null;
        this._overviewHiddenId = null;
        this._panelStyleChangedId = null;
        this._reapplyTimeoutId = null;
        this._isApplying = false;

        this._applyStyle();

        this._settingsChangedId = this._settings.connect('changed', () => {
            this._applyStyle();
        });

        // If something else overwrites panel style, re-apply
        if (Main.panel) {
            Main.panel.add_style_class_name('transparent-top-bar');
            this._panelStyleChangedId = Main.panel.connect('notify::style', () => {
                if (this._isApplying) return;
                // small delay to avoid loops
                if (this._reapplyTimeoutId) {
                    GLib.source_remove(this._reapplyTimeoutId);
                }
                this._reapplyTimeoutId = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 30, () => {
                    this._reapplyTimeoutId = null;
                    this._applyStyle();
                    return GLib.SOURCE_REMOVE;
                });
            });
        }

        // Re-apply when Activities/overview changes panel styling
        if (Main.overview) {
            const scheduleReapply = () => {
                if (this._reapplyTimeoutId) {
                    GLib.source_remove(this._reapplyTimeoutId);
                }
                let tries = 0;
                const tick = () => {
                    this._applyStyle();
                    tries += 1;
                    if (tries >= 6) {
                        this._reapplyTimeoutId = null;
                        return GLib.SOURCE_REMOVE;
                    }
                    this._reapplyTimeoutId = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 60, tick);
                    return GLib.SOURCE_REMOVE;
                };
                this._reapplyTimeoutId = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 60, tick);
            };

            this._overviewShowingId = Main.overview.connect('showing', scheduleReapply);
            this._overviewShownId = Main.overview.connect('shown', scheduleReapply);
            this._overviewHidingId = Main.overview.connect('hiding', scheduleReapply);
            this._overviewHiddenId = Main.overview.connect('hidden', scheduleReapply);
        }
    }

    disable() {
        if (this._settingsChangedId && this._settings) {
            this._settings.disconnect(this._settingsChangedId);
            this._settingsChangedId = null;
        }

        if (this._overviewShowingId && Main.overview) {
            Main.overview.disconnect(this._overviewShowingId);
            this._overviewShowingId = null;
        }
        if (this._overviewShownId && Main.overview) {
            Main.overview.disconnect(this._overviewShownId);
            this._overviewShownId = null;
        }
        if (this._overviewHidingId && Main.overview) {
            Main.overview.disconnect(this._overviewHidingId);
            this._overviewHidingId = null;
        }
        if (this._overviewHiddenId && Main.overview) {
            Main.overview.disconnect(this._overviewHiddenId);
            this._overviewHiddenId = null;
        }

        if (this._panelStyleChangedId && Main.panel) {
            Main.panel.disconnect(this._panelStyleChangedId);
            this._panelStyleChangedId = null;
        }

        if (this._reapplyTimeoutId) {
            GLib.source_remove(this._reapplyTimeoutId);
            this._reapplyTimeoutId = null;
        }

        this._settings = null;

        if (Main.panel) {
            Main.panel.set_style(null);
            Main.panel.remove_style_class_name('transparent-top-bar');
        }
    }

    _applyStyle() {
        const enabled = this._settings?.get_boolean('enabled') ?? true;
        const opacity = this._settings?.get_double('opacity') ?? 0.35;

        if (!Main.panel) return;

        this._isApplying = true;
        try {
            Main.panel.add_style_class_name('transparent-top-bar');
            if (!enabled) {
                Main.panel.set_style(null);
                return;
            }

            const alpha = Math.max(0, Math.min(1, opacity));
            const bg = `rgba(0, 0, 0, ${alpha})`;
            Main.panel.set_style(`background-color: ${bg}; box-shadow: none;`);
        } finally {
            this._isApplying = false;
        }
    }
}
