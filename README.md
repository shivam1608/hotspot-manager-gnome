# Hotspot GNOME Extension

A simple GNOME Shell wrapper extension to manage Wi-Fi hotspot for Internet sharing. using create_ap.

<img width="206" height="107" alt="image" src="https://github.com/user-attachments/assets/4e7b3519-f211-419b-b653-ade41f610faa" />
<br>
<details>
  <summary>Settings</summary>
  <img width="641" height="472" alt="image" src="https://github.com/user-attachments/assets/8e6ee257-33fb-495a-a82b-2bb4520a92bd" />
</details>


## Dependencies
This extension relies on the following tools under the hood:
- `create_ap`
- `iw`
- `hostapd`
- and other associated networking utilities.

## Installation

1. Install the required dependencies (`create_ap`, `iw` , `hostapd` and other associated utilities) manually.
2. Clone this repository into your GNOME Shell extensions directory:
   ```bash
   git clone https://github.com/shivzee/hotspot-manager-gnome.git ~/.local/share/gnome-shell/extensions/hotspot@shivzee.in
   ```
   *(Update the repository URL if necessary)*
3. Restart GNOME Shell:
   - **X11:** Press `Alt` + `F2`, type `r`, and press `Enter`.
   - **Wayland:** Log out and log back in.
4. Enable the extension using the command line:
   ```bash
   gnome-extensions enable hotspot@shivzee.in
   ```
   *Alternatively, you can enable it using the "Extensions" or "Extension Manager" GUI app.*

## Note
This extension was specifically tailored for my own personal system setup. If it doesn't work out of the box for you, feel free to make modifications to the code to suit your environment!
