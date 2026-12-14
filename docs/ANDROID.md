# Flip Clash on Google Play

The Android app wraps the same web build as the iPhone app (Capacitor, `android/` folder).
It's built in the cloud by GitHub Actions (`.github/workflows/android.yml`), so no Android Studio is needed.

## 1. One-time: the upload key (GitHub secrets)

Google Play only accepts app bundles signed with your **upload key**. Google then re-signs the app with its own key
(Play App Signing), so if the upload key is ever lost, Play Console support can reset it.

Add these four secrets in GitHub: **flipclash repo > Settings > Secrets and variables > Actions > New repository secret**.

| Secret | Value |
|---|---|
| `ANDROID_KEYSTORE_BASE64` | the keystore file, base64-encoded |
| `ANDROID_KEYSTORE_PASSWORD` | the keystore password |
| `ANDROID_KEY_ALIAS` | `upload` |
| `ANDROID_KEY_PASSWORD` | same as the keystore password |

To make a keystore (any computer with Java):
```
keytool -genkeypair -keystore upload.jks -storetype PKCS12 -alias upload -keyalg RSA -keysize 4096 -validity 10000
base64 -w0 upload.jks      # macOS: base64 -i upload.jks
```

## 2. Build

GitHub > **Actions > Android app > Run workflow**. When it finishes (about 5 minutes), open the run and download
**flip-clash-android-N** under Artifacts. Unzip it to get `flip-clash-N.aab`.
Every run uses a higher version code automatically.

Pull requests that touch the app also run this workflow as an unsigned build check (nothing is uploaded).

## 3. Play Console: account

1. Go to play.google.com/console and sign up as an **Organization** (Treetop Business Solutions, LLC) with the D-U-N-S number.
   The fee is $25, one time. Organization accounts skip the "12 testers for 14 days" rule that personal accounts have.
2. Google verifies the organization and your identity. This can take a few days.
3. **Setup > Payments profile:** create it (bank account and US tax info, the same S-Corp W-9 answers as Apple). It's needed to sell Pro.

## 4. Create the app

**Home > Create app**
- App name: `Flip Clash`
- Default language: English (United States)
- App or game: **Game**
- Free or paid: **Free** (Pro is sold inside the app)
- Accept the declarations

## 5. First upload (internal testing)

Pro can't be created until Google sees a build that uses Google Play Billing, so upload first.

1. **Test and release > Testing > Internal testing > Create new release**
2. When asked about app signing, keep **Google-generated key** (Play App Signing).
3. Upload the `.aab`. Release name: `1.0 (N)`. Release notes: `First release.`
4. **Testers** tab: create an email list with your Google account (and family). Save, then copy the **join link**.
5. Open the join link on your Android phone, accept, and install Flip Clash from Google Play.

## 6. Flip Clash Pro (one-time product)

**Monetize with Play > Products > One-time products > Create one-time product**
- Product ID: `com.treetopbusiness.flipclash.pro` (must match exactly; can never be reused)
- Name: `Flip Clash Pro`
- Description: `Hard computer, host online rooms, and every future Pro extra.`
- Purchase option: **Buy**, price $2.99 (or match the App Store). Use "Set prices" for all countries.
- **Activate** it.

**Free test purchases:** **Settings (left menu, all apps) > License testing**, add your Google account. Then buying Pro
in the internal test app shows "Test card, always approves" and costs nothing.

**Codes for family and friends:** **Monetize with Play > Promo codes** (one-time-use codes for Flip Clash Pro).
In the app, Redeem code opens Google Play to enter the code; then come back and Pro unlocks (or tap Restore).
Test one code before handing them out.

## 7. Store listing

**Grow users > Store presence > Main store listing**

- **App name** (30 max): `Flip Clash`
- **Short description** (80 max):
```
The card game created by two kids. Peek, remember, flip and clash to win!
```
- **Full description** (4000 max):
```
FLIP CLASH is a fast, simple card battle created by two kids, Beckett and Archer, and now you can play it anywhere.

Every player gets 9 face-down cards on a diamond board. Peek at 3 of them once, then you'll have to remember where your big numbers are hiding. On your turn, attack another player: you both pick a card in secret, flip at the same time, and the higher number wins the other card.

First to 4 wins takes the game.

HOW IT WORKS
• 65 original character cards in 5 colors, numbered 1 to 13
• Peek at 3 cards, then play from memory
• Pick a card, lock it in, and flip at the same moment
• Higher number captures the other card. Ties use up both cards
• First to 4 wins, or the most wins when the cards run out

WAYS TO PLAY
• Vs the computer: Easy and Medium free, Hard with Pro
• Pass and play: 2 to 4 players on one phone
• Online: everyone on their own phone, iPhone or Android. Share a 4-letter room code (hosting needs Pro)
• Plays offline against the computer

FLIP CLASH PRO
Free to play against the Easy and Medium computer and with pass-and-play. One-time Pro unlock adds:
• The Hard computer, which counts cards
• Hosting online rooms (friends always join free)
• Every future Pro extra
Not a subscription.

MADE FOR FAMILIES
• A quick tutorial teaches the rules in a minute
• No ads and no accounts
• Sound, vibration and motion settings

Got the physical deck? The app follows the same rules, so it's a great way to learn before game night.
```
- **App icon:** `docs/play-store/icon-512.png`
- **Feature graphic:** `docs/play-store/feature-graphic-1024x500.png`
- **Phone screenshots:** all six from `docs/play-store/screenshots/` (1080 × 2160), in order 1 to 6.
- Tablet screenshots: skip (the app is built for phones).

**Store settings** (same menu)
- Category: **Game > Card**. Tags: Card, Family, Casual (or the closest offered).
- Contact email: `mburly33@hotmail.com`. Website: `https://flipclash.vercel.app`

## 8. App content (Policy and programs > App content)

- **Privacy policy:** `https://flipclash.vercel.app/privacy.html`
- **App access:** All functionality is available without special access.
- **Ads:** No, the app does not contain ads.
- **Content rating:** start the questionnaire, email as above, category **Game**. Answer No to violence, fear, sex,
  language, drugs, gambling and crime. Interactive features: users can interact (online rooms show nicknames to
  people with the room code); no sharing of location; digital purchases: **Yes** (Pro).
- **Target audience:** pick the ages you want (it's built for families). If you include under 13, Google applies its
  Families policy. Flip Clash already fits it: no ads, no analytics, no accounts, no personal data.
- **Data safety:**
  - Collects data: **Yes**. Encrypted in transit: **Yes**. Users can request deletion: **No** (rooms delete themselves after 3 days).
  - **App activity > Other user-generated content:** the room nickname and game moves. Collected, not shared,
    not processed ephemerally, required for online play only (optional for the app), purpose **App functionality**.
  - **Device or other IDs:** the random seat token for reconnecting. Same answers as above.
  - Everything else: not collected. Purchases are handled by Google Play and nothing is sent to us.
- News app: No. Government app: No. Financial features: None. Health: No.

## 9. Production

When the internal test build works (Pro purchase, Restore, online room with an iPhone):
**Test and release > Production > Create new release**, add the same bundle from the library, choose countries
(all, or United States), **Review release > Start rollout**. Google's first review usually takes a few days.
