# ApexSquad: put it online for free

ApexSquad runs on two free services:
- **Firebase** (by Google) stores accounts, chats and games, and shows who's online.
- **GitHub Pages** gives you the website link.

Neither needs a credit card. Setting it up takes about 20 minutes.

## Part 1: Firebase (the database)

1. Go to **console.firebase.google.com** and sign in with your Google account.
2. Click **Create a project**. Name it `apexsquad`, turn **off** Google Analytics, then click **Create**.
3. **Logins:** in the left menu choose **Build → Authentication → Get started**. Click **Google**, switch it **on**, pick your email as the support email, then **Save**.
4. **Chats and games database:**
   - Choose **Build → Firestore Database → Create database**.
   - Pick the location closest to you (for Dubai, `me-central2` or `europe-west`), then **production mode**, then **Create**.
   - Open the **Rules** tab and delete what's there.
   - Paste everything from `firestore.rules`.
   - Change `you@example.com` to **your own Google email**, then click **Publish**.
5. **Live database (online status, Kart and Tag):**
   - Choose **Build → Realtime Database → Create database**, pick a location and **locked mode**.
   - Open the **Rules** tab and replace everything with the contents of `database.rules.json`, then click **Publish**.
6. **Connect the website:**
   - Click the ⚙️ gear, then **Project settings**. Under **Your apps**, click the **</>** (web) button.
   - Name it `ApexSquad` and click **Register app**. Leave Firebase Hosting unticked.
   - You'll see a block called `firebaseConfig`. Open `firebase-config.js` and copy those values into it, replacing every `PASTE_HERE`.
   - If `databaseURL` is missing from the block, copy the link shown at the top of the **Realtime Database** page.
   - Set `OWNER_EMAIL` to your Google email.

## Part 2: GitHub Pages (the website link)

1. Go to **github.com** and create a free account. Your username becomes part of your link.
2. Click **+** at the top right, then **New repository**. Name it `apexsquad`, keep it **Public**, then click **Create repository**.
3. Click **uploading an existing file**. Drag in **all** the files from this folder, including the `fonts` folder. Then click **Commit changes**.
4. Go to **Settings → Pages**. Under *Branch*, choose `main` and `/ (root)`, then **Save**.
5. Wait 1–2 minutes. Your site will be at **https://YOUR-USERNAME.github.io/apexsquad/**

## Part 3: Let the site use Google sign-in

In Firebase, go to **Authentication → Settings → Authorized domains → Add domain**. Add `YOUR-USERNAME.github.io`.

Then open your link, sign in, and send the link to your friends.

## Good to know

- **Free limits:** roughly 50,000 reads and 20,000 saves a day, and 100 people online at once. That's plenty for a group of friends.
- **Coins and Plus are on trust:** someone who knows how could edit their own coin balance.
- **Hidden game info isn't locked away:** cards in Wild Cards are hidden by the app, but a determined player could still peek.
- **Messages aren't end-to-end encrypted:** you, as the Firebase owner, can see everything stored.
- **Photo sending is off:** file storage costs money on Firebase now.
- **Grand Prix and Golf** open on Claude, so friends need a Claude account with access to them.
- **To change the app later:** edit the files, then upload them again on GitHub. The site updates in a minute or two.
