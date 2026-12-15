# Dhangadhi FC website

React + Vite (public site), Express (API and admin panel), MySQL.

## Run it
1. Install Node.js 24 LTS from https://nodejs.org (22.13 or newer also works).
2. Start MySQL and create a local `.env` based on the `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_DATABASE`, `MYSQL_USER`, and `MYSQL_PASSWORD` settings.
3. Configure the SMTP settings in `.env` to send verification emails. For Gmail, follow the Gmail SMTP setup below. Never use your normal Gmail password or share an app password.
4. In this folder: `npm install` (first time, needs internet).
5. Run `npm run build`, then `npm start`.
6. Website: http://localhost:3000  Admin: http://localhost:3000/admin

On Windows you can double-click `start-windows.bat` instead.
On a new database, the admin password is printed on the first run only. Forgot it? `npm run reset-password`.

## While editing code
Open two terminals:
- `npm run dev:server`
- `npm run dev:client`  then open http://localhost:5173 (changes appear instantly)

Start the server first. When finished, run `npm run build` again.

## Folders
- `client/src/pages/` React pages
- `client/src/components.jsx` header, footer, cards
- `src/api.js` data the React site uses
- `src/admin.js` and `views/` admin panel
- `public/css/style.css` styles for both
- MySQL database configured by `.env`

## Fan accounts
Fans can optionally register and sign in from the Account link. Registration sends an email verification link; users must verify before signing in. Successful verification lets them sign in and return to the home page, where the header greets them by name. Accounts can update a name and phone number, and view orders placed while signed in; shop checkout remains available to guests. Guest and pre-existing orders are not linked to accounts. Signing in with an unregistered email prompts the fan to register. Password reset is not implemented yet.

## Languages
The public website supports English and Nepali. The language selector remembers the choice in the current browser. Admin pages and database content (such as news, product details, and player bios) remain in their original language.

### Gmail SMTP setup

Enable 2-Step Verification on the Google account, then create an App Password in Google Account security settings. Add these entries to the existing local `.env`, keeping its database settings:

```env
APP_URL=http://localhost:3000
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=your-address@gmail.com
SMTP_PASSWORD=your-16-character-app-password
SMTP_FROM="Dhangadhi FC <your-address@gmail.com>"
```

Use the App Password, not your regular Google password. Save `.env` and restart the server. `.env` is ignored by Git; do not share the App Password or commit it. For a hosted site, set `APP_URL` to the site's public HTTPS address.

## Not included yet
Online payment, ticket sales, password reset, newsletter/contact/order email notifications, public hosting setup.
