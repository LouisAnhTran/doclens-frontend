# doclens-frontend

The web app for **DocLens**, a small platform that extracts chosen fields from documents.

1. Sign in with Google.
2. Create a model. It starts with 8 fields for invoices and receipts, so a name is enough.
3. Upload PDFs or photos.
4. Watch each job finish, and read the fields next to the original document.

**Built with:** React, TypeScript, Vite, and nginx to serve the built app.

It talks only to [doclens-api](https://github.com/LouisAnhTran/doclens-api), under `/api` on the same
address. That keeps the session cookie on one site and needs no cross-origin setup. The documents are
read by [doclens-worker](https://github.com/LouisAnhTran/doclens-worker).

## Run it

Needs Node 24 or later, and the API on port 8200.

```sh
npm install
npm run dev        # http://localhost:5190
```

## Check it

```sh
npm run lint && npm test && npm run build
```

## Notes

- Pages with unfinished jobs refresh every 1.5 seconds, and stop once every job is done.
- nginx does not forward `/api/internal`, which is only for other services.
- The content security policy allows scripts only from the app itself.
