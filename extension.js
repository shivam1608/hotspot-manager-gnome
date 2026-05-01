import { Extension } from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as QuickSettings from 'resource:///org/gnome/shell/ui/quickSettings.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';
import GObject from 'gi://GObject';
import GLib from 'gi://GLib';
import Gio from 'gi://Gio';

const HotspotIndicator = GObject.registerClass(
    class HotspotIndicator extends QuickSettings.SystemIndicator {
        _init(extensionName, settings) {
            super._init();
            this._extensionName = extensionName;
            this._settings = settings;

            this._indicator = this._addIndicator();
            this._indicator.iconName = 'network-wireless-hotspot-symbolic';

            const [success, stdout, stderr, exitStatus] = GLib.spawn_command_line_sync('bash -c "pgrep -f /usr/bin/create_ap"');
            const isCurrentlyRunning = success && exitStatus === 0;

            this._indicator.visible = isCurrentlyRunning;

            this._toggle = new QuickSettings.QuickMenuToggle({
                title: 'Hotspot',
                iconName: 'network-wireless-hotspot-symbolic', // Built-in GNOME hotspot icon
                toggleMode: true,
            });

            this._interfaceItems = [];
            this._toggle.menu.setHeader('network-wireless-hotspot-symbolic', 'Internet Interface');
            this._toggle.menu.connect('open-state-changed', (menu, isOpen) => {
                if (isOpen) {
                    this._buildInterfaceMenu();
                }
            });

            if (isCurrentlyRunning) {
                this._toggle.checked = true;
            }

            this._toggle.connect('notify::checked', () => {
                if (!this._toggle.reactive) return;

                const isChecked = this._toggle.checked;
                this._log(`Toggle state: ${isChecked ? 'on' : 'off'}`);

                const internetInterface = this._settings.get_string('internet-interface');
                const apInterface = this._settings.get_string('ap-interface');
                const ssid = this._settings.get_string('ssid');
                const password = this._settings.get_string('password');

                this._toggle.reactive = false;
                this._toggle.iconName = 'process-working-symbolic';

                const onComplete = (proc, res) => {
                    try {
                        proc.wait_finish(res);
                    } catch (e) {
                        this._log(`Command error: ${e.message}`);
                    }
                    this._toggle.reactive = true;
                    this._toggle.iconName = 'network-wireless-hotspot-symbolic';
                };

                if (isChecked) {
                    this._log('Starting access point...');
                    this._log(`Internet interface: ${internetInterface || 'not set'}`);
                    this._log(`AP interface: ${apInterface || 'not set'}`);
                    
                    if (internetInterface && apInterface) {
                        this._indicator.visible = true;

                        // Ethernet interfaces don't have Wi-Fi channels. Only fetch if internet interface looks like Wi-Fi.
                        let channelCmd = '';
                        let channelArg = '';
                        if (internetInterface.startsWith('w') || internetInterface.startsWith('wl')) {
                            channelCmd = `CHANNEL=$(iw dev ${internetInterface} info 2>/dev/null | grep 'channel ' | awk '{print $2}' | head -n 1); [ -z "$CHANNEL" ] && CHANNEL=3; `;
                            channelArg = '-c $CHANNEL ';
                        }
                        
                        const command = `${channelCmd}systemd-inhibit --what=sleep:idle:handle-lid-switch --who="create_ap" --why="VPN Hotspot" sudo create_ap ${apInterface} ${internetInterface} "${ssid}" "${password}" ${channelArg}> /tmp/create_ap.log 2>&1 &`;
                        try {
                            const proc = Gio.Subprocess.new(['bash', '-c', command], Gio.SubprocessFlags.NONE);
                            proc.wait_async(null, onComplete);
                        } catch (e) {
                            this._log(`Launch error: ${e.message}`);
                            onComplete(null, null);
                        }
                    } else {
                        onComplete(null, null);
                        this._toggle.checked = false;
                    }
                } else {
                    this._log('Stopping access point...');
                    this._indicator.visible = false;
                    
                    if (apInterface) {
                        try {
                            const proc = Gio.Subprocess.new(['sudo', 'create_ap', '--stop', apInterface], Gio.SubprocessFlags.NONE);
                            proc.wait_async(null, onComplete);
                        } catch (e) {
                            this._log(`Launch error: ${e.message}`);
                            onComplete(null, null);
                        }
                    } else {
                        onComplete(null, null);
                    }
                }
            });

            this.quickSettingsItems.push(this._toggle);
        }

        _buildInterfaceMenu() {
            if (this._interfaceItems) {
                this._interfaceItems.forEach(item => item.destroy());
            }
            this._interfaceItems = [];

            const [success, stdout] = GLib.spawn_command_line_sync('ls -1 /sys/class/net/');
            if (success) {
                const interfaces = new TextDecoder().decode(stdout).trim().split('\n');
                const currentIface = this._settings.get_string('internet-interface');
                
                interfaces.forEach(iface => {
                    if (!iface || iface === 'lo') return;
                    
                    const item = new PopupMenu.PopupMenuItem(iface);
                    
                    if (iface === currentIface) {
                        item.setOrnament(PopupMenu.Ornament.DOT);
                    }

                    item.connect('activate', () => {
                        this._settings.set_string('internet-interface', iface);
                        
                        this._interfaceItems.forEach(m => m.setOrnament(PopupMenu.Ornament.NONE));
                        item.setOrnament(PopupMenu.Ornament.DOT);
                        
                        this._log(`Internet interface changed to ${iface}`);
                    });
                    this._toggle.menu.addMenuItem(item);
                    this._interfaceItems.push(item);
                });
            }
        }

        _log(message) {
            console.log(`[${this._extensionName}] ${message}`);
        }
    }
);

export default class HotspotExtension extends Extension {
    enable() {
        this._settings = this.getSettings();
        this._indicator = new HotspotIndicator(this.metadata.name, this._settings);
        
        Main.panel.statusArea.quickSettings.addExternalIndicator(this._indicator);
        
        console.log(`[${this.metadata.name}] Enabled successfully.`);
    }

    disable() {
        if (this._indicator) {
            if (this._indicator.quickSettingsItems) {
                this._indicator.quickSettingsItems.forEach(item => item.destroy());
            }
            this._indicator.destroy();
            this._indicator = null;
        }

        this._settings = null;
        
        console.log(`[${this.metadata.name}] Disabled and cleaned up.`);
    }
}