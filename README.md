# 🌙 Moonlit Minds: student and fee management

React (Vite) + Supabase.

## Setup

1. **Create a project** at supabase.com.
2. **Tables:** SQL Editor > New query > paste all of `supabase/schema.sql` > Run.
3. **Your admin account:** Authentication > Users > Add user (email + password, "Auto confirm").
   Then edit the email in `supabase/make_admin.sql` and run it in the SQL Editor.
4. **Recommended:** turn off "Allow new users to sign up" in the Authentication settings.
5. **Keys:** copy `.env.example` to `.env` and fill in the Project URL and the
   publishable key (or the legacy anon key). Never put a secret / service_role key here.
6. **Run** (Node 20.19+ or 22.12+):

       npm install
       npm run dev

7. Log in under **Teacher / Admin**, open **Settings**, add your phone, address and UPI ID or QR image.

## Deploy
Push to GitHub, import into Vercel or Netlify, set the two `VITE_...` variables.
Build command `npm run build`, output folder `dist`.

## Monthly routine
1. **Fees > Create fees for <month>** (safe to press again, no duplicates).
2. Parent pays cash/UPI: **Mark paid**, the receipt opens.
3. Student pays from their login: check your bank app for the UTR, then **Approve**.
4. **Send reminder** for unpaid students.

## Good to know
- **Messages** open WhatsApp or the SMS app with the text filled in; you press send.
  Fully automatic sending needs a paid WhatsApp/SMS provider.
- **UPI payments are not verified automatically.** Always check your bank before approving.
- **Student passwords** are stored hashed. You can reset them (Students > Edit), not view them.
  5 wrong tries locks that login for 15 minutes.
- Receipt numbers are unique and increasing; a number can be skipped if a save fails.
- Students can only read their own data, through the database functions in `schema.sql`.
- Back up your data from Supabase from time to time.
