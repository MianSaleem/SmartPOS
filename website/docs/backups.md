# Backups & sync

> How SmartPOS backs up your data automatically, how to back up and restore by hand, use Google Drive, and sync several tills with CouchDB.

Web page: https://smartpos.co/docs/backups/

Your data lives on your computer, so backups are up to you, but SmartPOS does most of the work. It keeps local backups automatically, can copy them to your own Google Drive, and can sync several tills through your own server.

## Automatic backups

SmartPOS saves a full backup shortly after it starts and again when you close it. The files go to the `Backups` folder in the app's data folder. Older automatic copies are removed after a while: about a month for start-up backups and a week for closing ones. Open the folder from the app menu with **Open Backups**, and copy a file somewhere safe if you want to keep it longer.

SmartPOS also saves a safety backup there before anything that replaces or deletes data, such as a restore or **Reset Data**.

## Backing up by hand

Choose **Backup** from the app menu and pick where to save the file, for example a USB stick. The backup is a single `.db` file containing every record, including photos. Only admins can back up and restore.

> **Keep backup files private.** They contain all your business data, including customer details and users' password hashes.

## Restoring a backup

1. Choose **Restore** from the app menu.
2. Select a `.db` backup file. SmartPOS checks it's a valid backup with at least one active admin.
3. Confirm. SmartPOS saves a copy of your current data to the Backups folder, restores the file and restarts.

To move SmartPOS to a new computer, install it there, then restore your latest backup.

## Google Drive

Automatic backups can also be uploaded to your own Google Drive, so you still have your data if the computer is lost or broken. SmartPOS uses a Google sign-in that you create, so your backups go straight to your Drive and never pass through anyone else.

1. In [Google Cloud Console](https://console.cloud.google.com/apis/credentials), create a project and enable the **Google Drive API**.
2. Create an **OAuth client ID** of type **Desktop app**. Copy its client ID and client secret.
3. In SmartPOS, open **Settings → Enable Google Drive Backups** and paste both values.
4. Click **Connect Google Drive**, sign in in your browser and allow access. Copy the authorization code Google shows you and paste it back into SmartPOS.

SmartPOS can only see the files it creates in your Drive. If the connection expires, SmartPOS asks you to reconnect.

## Multi-till sync

To run SmartPOS on several computers with the same products, customers and sales, sync them through a [CouchDB](https://couchdb.apache.org/) server that you run, on your own network or in the cloud. Each till keeps working offline and catches up when the connection returns.

1. Set up CouchDB and create a database and a user for SmartPOS.
2. Close SmartPOS on the till and open `smartpos.env` (see [where it lives](https://smartpos.co/docs/installation/#where-your-data-lives)).
3. Set the sync options and save the file:

```
APP_DATABASE_MODE="local"
APP_DATABASE_SYNC="1"
APP_DATABASE_URL="https://user:password@couchdb.example.com/smartpos"
```

Start SmartPOS again. Do the same on each till, using the same URL. Use HTTPS when the server is on the internet, because the URL contains the password.

> **Set up the first till, then add the others.** Register and set up one till, let it sync, then point new tills at the same database. They download everything, including users, on first start.
