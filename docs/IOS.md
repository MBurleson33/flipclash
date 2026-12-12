# Flip Clash iPhone app

The iPhone app wraps the same game as flipclash.vercel.app using [Capacitor](https://capacitorjs.com).
A GitHub-hosted Mac builds it and uploads it to TestFlight, so no Mac is needed.

- Bundle ID: `com.treetopbusiness.flipclash`
- iPhone only, portrait
- Native extras: vibration on taps, flips, clashes and wins (Settings > Vibration), dark status bar, splash screen
- Online play uses the same room server (`VITE_ROOM_SERVER`, set in `.github/workflows/ios.yml`)

## One-time setup (about 15 minutes)

### 1. Register the app ID
developer.apple.com/account > Certificates, IDs & Profiles > Identifiers > **+**
- App IDs > App
- Description: `Flip Clash`
- Bundle ID: Explicit, `com.treetopbusiness.flipclash`
- No capabilities needed. Continue > Register.

### 2. Create the app in App Store Connect
appstoreconnect.apple.com > Apps > **+** > New App
- Platform: iOS
- Name: `Flip Clash` (if it's taken, try `Flip Clash Card Game`)
- Primary language: English (U.S.)
- Bundle ID: pick `com.treetopbusiness.flipclash`
- SKU: `flipclash`
- User access: Full Access

### 3. Make an API key for the cloud build
App Store Connect > Users and Access > Integrations > App Store Connect API > Team Keys > **+**
- Name: `GitHub builds`
- Access: **Admin** (needed so the build can make its own signing certificate)
- Download the `.p8` file. Apple only lets you download it once, so keep it somewhere safe.
- Note the **Key ID** (next to the key) and the **Issuer ID** (above the list).

Your **Team ID** is on developer.apple.com/account > Membership details.

### 4. Add four secrets to GitHub
github.com/MBurleson33/flipclash > Settings > Secrets and variables > Actions > New repository secret

| Name | Value |
|---|---|
| `APPLE_TEAM_ID` | Team ID (10 characters) |
| `ASC_KEY_ID` | Key ID |
| `ASC_ISSUER_ID` | Issuer ID (long, with dashes) |
| `ASC_KEY_P8` | Open the `.p8` file in Notepad and paste everything, including the BEGIN and END lines |

Never paste these anywhere else.

## Making a build
GitHub > Actions > **iPhone app** > Run workflow. It takes about 10 to 20 minutes.
Apple then processes the build for 5 to 30 minutes.

First time only: App Store Connect > Flip Clash > TestFlight > Internal Testing > **+** to make a group, add yourself,
then install the **TestFlight** app on your iPhone and accept the invite.

Each run gets a new build number automatically. To change the version shown in the store (1.0, 1.1, ...),
change `MARKETING_VERSION` in `ios/App/App.xcodeproj/project.pbxproj`.

## Working on it locally
After changing the game, `npm run build` then `npx cap sync ios` (Capacitor's CLI needs Node 24).
The `ios/App/App/public` folder is generated and not committed.
