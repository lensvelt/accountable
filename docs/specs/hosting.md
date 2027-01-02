# Settings, Supabase and Render

See also: [architecture.md](architecture.md) for how the app is built and started, [sign-in.md](sign-in.md) for what people see, and [sample-data.md](sample-data.md) for resetting the data.

Accountable runs in two ways, which never share data:

| | Shared app | Local copy |
|---|---|---|
| For | The team's real work | Trying things out, building changes, and ui-check |
| Started by | Render, or `npm start` on a computer | `npm run dev` |
| Data | Postgres on Supabase | A SQLite file on the computer, `data/local.db` |
| People | Accounts in Supabase | Made-up people (R85), checked by a stand-in for Supabase Auth |
| Reset by | `npm run seed:shared` | `npm run seed` |
| Internet | Needed | Not needed |

Supabase holds the shared app's data and accounts. Render runs it on the web. Both are on their free plans.

## Settings

The shared app needs three settings. The local copy needs none, and ignores any it finds.

| Setting | What it is | Secret |
|---|---|---|
| `DATABASE_URL` | The address of the Postgres database, with its password | Yes. Only the server has it |
| `SUPABASE_URL` | The address of the Supabase project | No |
| `SUPABASE_PUBLISHABLE_KEY` | The key the browser uses to sign people in | No |

- On a computer they are in `.env`, which git ignores. On Render they are typed into its dashboard. `render.yaml` names them without their values.
- A setting already given to the program wins over `.env`. That is how the local copy and the tests replace all three.
- If one is missing, the shared app doesn't start, and says which and where to put it. It never falls back to a local database.
- Only the two that aren't secret are built into the screens, each by name, so `DATABASE_URL` can't be included by mistake. Changing either on Render needs a new build.
- If `SUPABASE_PUBLISHABLE_KEY` holds one of Supabase's secret keys, of either the newer or the older kind, the screens aren't built and the message says why. Anyone can read what is built into them.
- `npm start` and Render use the same Supabase project, so a change made in one shows in the other. `npm start` says so when it starts. It also brings the tables up to date, so a branch that changes them shouldn't be run this way until it is ready for the team.

## Supabase

- **R79** The app's server is the only way to the data. Supabase can also offer tables straight to browsers through its own Data API, and the publishable key is public, so every table has row level security on with no policies. That refuses everyone except the server, whatever the project's settings. Each new table gets the same.
- **R80** Only people added in Supabase's dashboard can sign in. The project has "Allow new users to sign up" turned off, because the publishable key would otherwise let anyone create an account without a sign-up page. Anonymous sign-ins are off too.

The project also needs:

- Signing keys of the newer, asymmetric kind, which the server can check without holding a secret. New projects have them.
- `DATABASE_URL` set to the **session pooler** address. Supabase's direct address uses IPv6, which Render can't reach.
- The same region as the Render service, because each page makes several trips between the two.

People are added with an email and a password, already confirmed. An invitation by email isn't used, because the app has no screen for choosing a password. To help someone who has forgotten theirs, give the account a new password, or remove it and add it again with the same email. Their name stays on everything they added.

Removing an account stops new sign-ins at once. A browser already signed in can carry on until its pass runs out, which is an hour with Supabase's usual setting.

## Render

- One web service, described in `render.yaml`. The build makes the screens, and FastAPI serves them and the API from one `onrender.com` address, over HTTPS.
- Each start brings the database's tables up to date before the app answers. If that fails, the start fails and the data is left as it was.
- Render checks that the app is up by asking for the sign-in screen. There is no API route that answers without a sign-in.
- After 15 minutes without a visitor the free plan puts the app to sleep, and the next visit takes about a minute to wake it. A free Supabase project is paused after about a week with little use, and has to be started again from its dashboard.
- Nothing is kept on Render's own disk.
