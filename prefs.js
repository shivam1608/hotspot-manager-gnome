import Adw from 'gi://Adw';
import Gio from 'gi://Gio';
import Gtk from 'gi://Gtk';
import GLib from 'gi://GLib';

import { ExtensionPreferences } from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

function listNetworkInterfaces() {
    const ifaceDir = Gio.File.new_for_path('/sys/class/net');
    let names = [];

    try {
        const enumerator = ifaceDir.enumerate_children(
            'standard::name',
            Gio.FileQueryInfoFlags.NONE,
            null
        );

        let info;
        while ((info = enumerator.next_file(null)) !== null) {
            const name = info.get_name();
            if (name !== 'lo')
                names.push(name);
        }
        enumerator.close(null);
    } catch (error) {
        logError(error, 'Failed to enumerate network interfaces');
    }

    names.sort();
    return names;
}

function ensureValueInList(value, list) {
    if (!value)
        return list;

    if (!list.includes(value))
        list.push(value);

    return list;
}

function buildInterfaceCombo(settings, key) {
    const currentValue = settings.get_string(key);
    let interfaces = listNetworkInterfaces();
    interfaces = ensureValueInList(currentValue, interfaces);

    const model = new Gtk.StringList();
    model.append('Select interface');
    for (const name of interfaces)
        model.append(name);

    const combo = new Adw.ComboRow({
        model,
        useSubtitle: true,
        subtitle: currentValue || 'Not set',
    });

    const currentIndex = currentValue ? interfaces.indexOf(currentValue) + 1 : 0;
    combo.set_selected(currentIndex >= 0 ? currentIndex : 0);

    combo.connect('notify::selected', () => {
        const index = combo.get_selected();
        const selectedName = index > 0 ? model.get_string(index) : '';
        settings.set_string(key, selectedName);
        combo.subtitle = selectedName || 'Not set';
    });

    return combo;
}

export default class HotspotPreferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = this.getSettings();

        const page = new Adw.PreferencesPage({
            title: 'Hotspot',
            iconName: 'network-wireless-hotspot-symbolic',
        });

        const group = new Adw.PreferencesGroup({
            title: 'Interfaces',
            description: 'Choose network interfaces used by the hotspot.',
        });

        const internetRow = buildInterfaceCombo(settings, 'internet-interface');
        internetRow.title = 'Internet interface';

        const apRow = buildInterfaceCombo(settings, 'ap-interface');
        apRow.title = 'AP interface';

        const ssidRow = new Adw.EntryRow({
            title: 'Hotspot Name (SSID)',
            text: settings.get_string('ssid')
        });
        ssidRow.connect('notify::text', () => {
            settings.set_string('ssid', ssidRow.text);
        });

        const passwordRow = new Adw.PasswordEntryRow({
            title: 'Password',
            text: settings.get_string('password')
        });
        passwordRow.connect('notify::text', () => {
            settings.set_string('password', passwordRow.text);
        });

        group.add(internetRow);
        group.add(apRow);
        group.add(ssidRow);
        group.add(passwordRow);
        page.add(group);
        window.add(page);
    }
}
