# Flip Clash: App Store listing

Copy each field into App Store Connect > Flip Clash. Character limits are Apple's.

## Distribution tab > iOS App 1.0

**Screenshots: iPhone.** Upload all six from `docs/app-store/medium/` (1206 × 2622, the required size).
The `large/` set (1320 × 2868) is optional. Add it under the 6.9" slot if Apple shows one.
Upload in order: 1-home, 2-attack, 3-youwin, 4-capture, 5-victory, 6-gallery.

**Promotional text** (170 max, can be changed any time without review)
```
The card game created by two kids, now on your iPhone. Free to play. Peek, remember, flip and clash against the computer or your whole family.
```

**Description** (4000 max)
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
• Online: everyone on their own phone. Share a 4-letter room code (hosting needs Pro)
• Plays offline against the computer

FLIP CLASH PRO
Free to play against the Easy and Medium computer and with pass-and-play. One-time Pro unlock adds:
• The Hard computer, which counts cards
• Hosting online rooms (friends always join free)
• Every future Pro extra
Not a subscription, and shared with your family through Family Sharing.

MADE FOR FAMILIES
• A quick tutorial teaches the rules in a minute
• No ads and no accounts
• Sound, vibration and motion settings

Got the physical deck? The app follows the same rules, so it's a great way to learn before game night.
```

**Keywords** (100 max, commas, no spaces needed; don't repeat words from the name)
```
card game,family,kids,memory,battle,strategy,party,offline,multiplayer,numbers,duel,brain
```

**Support URL:** `https://flipclash.vercel.app/support.html`
**Marketing URL** (optional): `https://flipclash.vercel.app`

**Copyright:** `2026 Treetop Business Solutions, LLC`

**Build:** pick the newest build (the one after this PR is merged and built).

**App Review Information**
- Sign-in required: **No**
- Contact: your name, phone and email
- Notes:
```
No account or sign-in is needed.

To try it: tap Play Game > Play vs Computer > Deal the Cards. The first time you tap Play Game it offers a short tutorial.

Flip Clash Pro (non-consumable In-App Purchase, com.treetopbusiness.flipclash.pro) unlocks the CPU Hard option (Play Game > Play vs Computer) and hosting online rooms. Buy it from Settings > Get Pro, or by tapping CPU Hard. Restore purchases is in Settings and in the Pro sheet.

Online mode needs two devices: on one (with Pro), tap Play Game > Online, enter a name and tap Create a room; on the other, enter the 4-letter room code and tap Join (joining is free). Rooms are private and code-only. The only text players enter is a display nickname, and rooms are deleted after 3 days.
```

## App Information (left menu)

- **Subtitle** (30 max): `Flip. Clash. Win the cards.`
- **Category:** Primary **Games**. Subcategories **Card** and **Family**.
- **Content Rights:** "No, it does not contain, show, or access third-party content." All card art belongs to the game.
- **Age Rating:** answer **None / No** to every question. Notes:
  - Messaging or chat: **No**. There's no chat.
  - User-generated content: **No**. The only thing players type is a nickname shown inside a private, code-only room. If Apple disagrees during review, we'll add a report/rename option.
  - Expected result: **4+**
- **Privacy Policy URL:** `https://flipclash.vercel.app/privacy.html`

## Pricing and Availability
- Price: **Free** (Pro is sold inside the app). All countries, or United States only to start.

## Flip Clash Pro (In-App Purchase): one-time setup
Do this **before** submitting, or the Pro button can't find a price.

1. **Business** (top menu): accept the **Paid Apps Agreement**, then add **bank account** and **tax forms** (W-9 for the LLC).
   Status must say Active. Apple won't load the product, even in TestFlight, until it does.
2. **Small Business Program:** apply at developer.apple.com/app-store/small-business-program, so Apple keeps 15% instead of 30%.
3. **Flip Clash > Monetization > In-App Purchases > +**
   - Type: **Non-Consumable**
   - Reference name: `Flip Clash Pro`
   - Product ID: `com.treetopbusiness.flipclash.pro` (must match exactly)
4. Open it and fill in:
   - **Availability:** all countries (or match the app)
   - **Price:** $2.99 (or your pick)
   - **App Store Localization (English U.S.):** Display name `Flip Clash Pro`; Description `Hard computer, host online rooms, and every future Pro extra.`
   - **Family Sharing:** turn **on**
   - **Review Information:** screenshot `docs/app-store/pro-review.jpg`; notes `Unlocks CPU Hard and hosting online rooms. Settings > Get Pro.`
5. When you submit version 1.0, scroll to **In-App Purchases and Subscriptions** on the version page and add Flip Clash Pro so it's reviewed with the app.

**Testing in TestFlight:** purchases are free test purchases there. Tap Get Pro and confirm with your Apple Account. No real charge.

**Box codes later:** once the app and Pro are live, go to In-App Purchases > Flip Clash Pro > Offer Codes and create free one-time-use codes to print in decks. Test one before printing.

## App Privacy (left menu > App Privacy > Get Started)

"Do you or your third-party partners collect data from this app?" **Yes** (only because of online rooms).

| Data type | Collected for | Linked to identity? | Tracking? |
|---|---|---|---|
| **Identifiers > User ID** (the nickname typed into an online room, plus a random seat token) | App Functionality | No | No |
| **User Content > Gameplay Content** (online room state: turns, cards, wins) | App Functionality | No | No |

Everything else: **not collected**. No ads, no analytics, no location, no contact info.
Purchases: answer **not collected**. Apple processes the payment, and the app only checks with Apple whether Pro is owned. Nothing about the purchase is sent to us.
Rooms are deleted automatically after 3 days without activity (see `server/src/room.ts`, `EXPIRE_MS`).
