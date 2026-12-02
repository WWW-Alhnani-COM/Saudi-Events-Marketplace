# ImageKit media upload setup

The provider business logo and portfolio uploads use ImageKit. Firebase Authentication and Firestore remain unchanged.

## Render environment variables

In the Render Dashboard, open the `saudi-events-marketplace` web service, then open **Environment** and add:

| Key | Value |
|---|---|
| `IMAGEKIT_PUBLIC_KEY` | ImageKit dashboard → Developer Options → API Keys → Public Key |
| `IMAGEKIT_PRIVATE_KEY` | ImageKit dashboard → Developer Options → API Keys → Private Key |
| `NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT` | `https://ik.imagekit.io/yc9xlpfgb` |

Save changes. Render will restart/redeploy the service to apply the environment. Add the same variables to the Development service if you want to test uploads there before production.

## Security

- Never commit `IMAGEKIT_PRIVATE_KEY` to GitHub or put it in a `NEXT_PUBLIC_*` variable.
- The browser requests a short-lived upload signature from `/api/media/imagekit-auth`; the server verifies the Firebase ID token and signs the upload using the private key.
- The ImageKit public key is not a secret, but it is still supplied by the server to the upload client.
- Do not send the private key in chat. If it has been exposed, rotate it in ImageKit.

## Current integration scope

Provider business logo and portfolio images/videos upload to ImageKit. The existing portfolio limits remain: up to eight items, images up to 5 MB, videos up to 50 MB and 30 seconds. Other Firebase Storage use (such as provider verification documents and support attachments) is not migrated by this change.
