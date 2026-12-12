# LEGEND-MD Vercel Web — Firebase Bridge

Vercel API routes use Firebase Admin SDK to enqueue pairing requests and read session status. The browser never receives Firebase credentials and never connects directly to Firestore.

## Vercel environment variables
- `FIREBASE_SERVICE_ACCOUNT_BASE64`: base64-encoded JSON service-account key. Use a dedicated service account for Vercel.
- `FIREBASE_PROJECT_ID`: Firebase project ID.

## Firestore collections
- `legendPairingRequests/{sessionId}`: short-lived queue item. Phone number and owner hash are deleted after the runtime accepts/fails the request.
- `legendSessions/{sessionId}`: owner-token hash, status, masked number, temporary pairing code (2-minute application expiry), and timestamps.
- `legendServers/{serverId}`: runtime heartbeat and aggregate counts.

## Security
- Pairing creation is limited to 3 requests per source IP per 15-minute window (hashed IP identifier).
- Deploy Firestore rules denying all direct client reads/writes. Only trusted server Admin SDKs use the database; Admin SDK bypasses Firestore Rules, so protect service-account IAM credentials.
- Never put service-account JSON/base64 in `index.html`, `NEXT_PUBLIC_*`, Git, or public ZIPs.
- Use separate service accounts for Vercel and KataBump. Restrict each to only the required Firestore database access using Google Cloud IAM.
- Pairing codes are temporary and returned only after the HttpOnly session cookie is validated.
- Pairing code expiry is checked by the API; optional Firestore TTL is not relied on for security.

## Deploy
1. Deploy KataBump backend with `FIREBASE_BRIDGE_ENABLED=true`, `FIREBASE_SERVICE_ACCOUNT_BASE64`, and `FIREBASE_PROJECT_ID`.
2. Deploy this folder as Vercel root with its own `FIREBASE_SERVICE_ACCOUNT_BASE64` and `FIREBASE_PROJECT_ID`.
3. Test one connection, then two separate browsers. Check logs and Firestore documents.

WhatsApp authentication remains encrypted in MongoDB Atlas. Firestore is only the control-plane bridge, not the WhatsApp credential store.
