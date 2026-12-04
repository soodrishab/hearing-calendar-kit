# Use Hearing Calendar Kit

Choose your device: [iPhone](#iphone) · [Android](#android) · [Mac](#mac) · [Windows](#windows). You can try the fictional calendar sample without building the app. To enter your own dates, run the app on a Mac or Windows computer. Direct use from a phone browser requires someone to host the built app over HTTPS.

## Get a sample calendar

Open the [sample file](../examples/quickstart-hearings.ics) on GitHub and use **Download raw file**. If you opened the [v0.1.0 release](https://github.com/soodrishab/hearing-calendar-kit/releases/tag/v0.1.0), use its **synthetic sample** link. If your browser displays calendar text, save the original file with its `.ics` extension.

Import the sample once into a separate test calendar. Look for these two single-day, all-day events:

| Date | Event |
| --- | --- |
| 31 December 2026 | Example hearing, year-end |
| 4 January 2027 | Hearing |

See the [compatibility matrix](CALENDAR-COMPATIBILITY.md) for tested clients. The steps below follow the calendar providers’ instructions. Imports into Apple Calendar, Google Calendar, and Outlook are untested with this release.

## iPhone

1. Download the fictional sample in Safari and locate the `.ics` file under **Downloads** in **Files**.
2. Attach it to an email to yourself. Open the received message in **Apple Mail** and tap the calendar attachment. If the import view opens, add the events to a separate test calendar.
3. Open **Calendar** and check that both events appear on the dates above. If you don’t see an import action in Mail, you can try importing the file on a Mac into an iCloud calendar that syncs to your iPhone. [Apple’s iPhone Calendar guide](https://support.apple.com/en-ie/guide/iphone/ipha0d932e96/27/ios/27) · [Apple’s Mac import guide](https://support.apple.com/guide/calendar/import-or-export-calendars-icl1023/mac)

To use your own hearing dates, build and export the file on a [Mac](#mac) or [Windows computer](#windows), then import into a calendar that syncs to your phone. Prefer generic titles if sending the file by email.

## Android

1. Download the sample or generate your own file on a computer using the [Mac](#mac) or [Windows](#windows) steps.
2. On the computer, open **Google Calendar**. Go to **Settings → Import & export** and select the `.ics` file.
3. Choose the destination calendar and click **Import**. For the fictional sample, use a test calendar.
4. Open **Google Calendar** on Android with the same Google account. Make sure the destination calendar is visible and syncing, then check the event dates. [Google’s import instructions](https://support.google.com/calendar/answer/37118) · [Android sync instructions](https://support.google.com/calendar/answer/151674?co=GENIE.Platform%3DAndroid&hl=en)

## Mac

1. Download **Source code (zip)** from the [v0.1.0 release](https://github.com/soodrishab/hearing-calendar-kit/releases/tag/v0.1.0) and extract it.
2. Install Node.js 22.18 or later and Python 3 if needed. Open **Terminal** in the extracted project folder, the one containing `package.json`.
3. Run these commands, then leave the Terminal window open while you use the app:

   ```sh
   npm ci
   npm run build
   python3 -m http.server 4173 --bind 127.0.0.1 --directory dist
   ```

4. Follow [Create your calendar file](#create-your-calendar-file).
5. In **Apple Calendar**, choose **File → Import**. Select the downloaded file, choose the destination calendar, and confirm. Choose an iCloud calendar if you want the events to sync to your iPhone. [Apple’s Mac import guide](https://support.apple.com/guide/calendar/import-or-export-calendars-icl1023/mac)

## Windows

1. Download **Source code (zip)** from the [v0.1.0 release](https://github.com/soodrishab/hearing-calendar-kit/releases/tag/v0.1.0) and extract it.
2. Install Node.js 22.18 or later and Python 3 if needed. Open **Command Prompt** in the extracted project folder, the one containing `package.json`.
3. Run these commands, then leave Command Prompt open while you use the app. If Python is available as `python` on your computer, use `python` in place of `py -3`.

   ```bat
   npm ci
   npm run build
   py -3 -m http.server 4173 --bind 127.0.0.1 --directory dist
   ```

4. Follow [Create your calendar file](#create-your-calendar-file).
5. For **Outlook on the web**, open **Calendar → Add calendar → Upload from file**. Choose the `.ics` file and destination calendar, then select **Import**. For Google Calendar, follow the [desktop import steps under Android](#android). [Microsoft’s Outlook import instructions](https://support.microsoft.com/en-gb/outlook/import-or-subscribe-to-a-calendar-in-outlook-com-or-outlook-on-the-web)

## Create your calendar file

1. Open [the local app](http://127.0.0.1:4173/) in your browser on the same computer where you ran the commands.
2. Enter a date you’ve checked against your own records and select **Add hearing**. The title, reference alias, and location are optional. A blank title defaults to **Hearing**.
3. Repeat for each date, up to 200. Select **Review export** and check every date and field.
4. Select **Download .ics** and find `hearing-calendar.ics` in your browser’s downloads. Import it into your calendar using the steps for your device.
5. After downloading, stop the local server with **Ctrl+C** in the window you used to start it.

Closing or refreshing the tab clears your unsaved draft. Importing can sync all exported fields to your calendar provider. Reimporting may create duplicate events.

## Star the repository from an iPhone

Open [Hearing Calendar Kit on GitHub](https://github.com/soodrishab/hearing-calendar-kit) in Safari, sign in, and tap **Star** near the top of the repository page. It changes to **Starred**. If the mobile layout hides the button, use Safari’s **Page Menu → Request Desktop Website**. [GitHub’s starring guide](https://docs.github.com/en/get-started/exploring-projects-on-github/saving-repositories-with-stars) · [Apple’s Safari guide](https://support.apple.com/en-asia/guide/iphone/iphb3100d149/ios)
