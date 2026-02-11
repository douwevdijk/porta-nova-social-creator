import { onRequest } from "firebase-functions/v2/https";
import { initializeApp } from "firebase-admin/app";
import { getStorage } from "firebase-admin/storage";
import { defineString } from "firebase-functions/params";
import { createHmac } from "crypto";

initializeApp();

const instagramAppId = defineString("INSTAGRAM_APP_ID");
const instagramAppSecret = defineString("INSTAGRAM_APP_SECRET");

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

// ─── exchangeToken ───────────────────────────────────────────────────────────
// Exchanges an Instagram OAuth authorization code for a long-lived access token.

export const exchangeToken = onRequest(
  { cors: true, region: "europe-west1" },
  async (req, res) => {
    if (req.method === "OPTIONS") {
      res.set(CORS_HEADERS).status(204).send("");
      return;
    }
    if (req.method !== "POST") {
      res.status(405).json({ error: "Method not allowed" });
      return;
    }

    const { code, redirectUri } = req.body;
    if (!code || !redirectUri) {
      res.status(400).json({ error: "Missing code or redirectUri" });
      return;
    }

    try {
      // Step 1: Exchange code for short-lived token
      const tokenForm = new URLSearchParams({
        client_id: instagramAppId.value(),
        client_secret: instagramAppSecret.value(),
        grant_type: "authorization_code",
        redirect_uri: redirectUri,
        code,
      });

      const shortRes = await fetch(
        "https://api.instagram.com/oauth/access_token",
        { method: "POST", body: tokenForm }
      );
      const shortData = await shortRes.json();
      if (shortData.error_message) {
        res.status(400).json({ error: shortData.error_message });
        return;
      }

      // Step 2: Exchange short-lived for long-lived token (60 days)
      const longRes = await fetch(
        `https://graph.instagram.com/access_token?grant_type=ig_exchange_token&client_secret=${instagramAppSecret.value()}&access_token=${shortData.access_token}`
      );
      const longData = await longRes.json();
      if (longData.error) {
        res.status(400).json({ error: longData.error.message });
        return;
      }

      // Step 3: Get user info
      const userRes = await fetch(
        `https://graph.instagram.com/v22.0/me?fields=user_id,username&access_token=${longData.access_token}`
      );
      const userData = await userRes.json();
      if (userData.error) {
        res.status(400).json({ error: userData.error.message });
        return;
      }

      res.json({
        accessToken: longData.access_token,
        userId: userData.user_id,
        username: userData.username,
        expiresAt: Date.now() + longData.expires_in * 1000,
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Token exchange failed";
      res.status(500).json({ error: message });
    }
  }
);

// ─── publishPost ─────────────────────────────────────────────────────────────
// Uploads an image to Cloud Storage, publishes it to Instagram via Graph API.

export const publishPost = onRequest(
  { cors: true, region: "europe-west1" },
  async (req, res) => {
    if (req.method === "OPTIONS") {
      res.set(CORS_HEADERS).status(204).send("");
      return;
    }
    if (req.method !== "POST") {
      res.status(405).json({ error: "Method not allowed" });
      return;
    }

    const { imageBase64, caption, accessToken, userId } = req.body;
    if (!imageBase64 || !caption || !accessToken || !userId) {
      res.status(400).json({ error: "Missing required fields" });
      return;
    }

    const bucket = getStorage().bucket();
    const filename = `temp-instagram/${crypto.randomUUID()}.jpg`;
    const file = bucket.file(filename);

    try {
      // Step 1: Upload image to Cloud Storage
      const imageBuffer = Buffer.from(imageBase64, "base64");
      await file.save(imageBuffer, {
        contentType: "image/jpeg",
        metadata: { cacheControl: "public, max-age=300" },
      });
      await file.makePublic();
      const publicUrl = `https://storage.googleapis.com/${bucket.name}/${filename}`;

      // Step 2: Create media container on Instagram
      const containerRes = await fetch(
        `https://graph.instagram.com/v22.0/${userId}/media`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            image_url: publicUrl,
            caption,
            access_token: accessToken,
          }),
        }
      );
      const containerData = await containerRes.json();
      if (containerData.error) {
        throw new Error(containerData.error.message);
      }

      // Step 3: Poll until container is ready (max ~30s)
      const creationId = containerData.id;
      let status = "IN_PROGRESS";
      let attempts = 0;
      while (status === "IN_PROGRESS" && attempts < 15) {
        await new Promise((r) => setTimeout(r, 2000));
        const statusRes = await fetch(
          `https://graph.instagram.com/v22.0/${creationId}?fields=status_code&access_token=${accessToken}`
        );
        const statusData = await statusRes.json();
        status = statusData.status_code;
        attempts++;
      }

      if (status !== "FINISHED") {
        throw new Error(
          `Media container not ready after polling. Status: ${status}`
        );
      }

      // Step 4: Publish the container
      const publishRes = await fetch(
        `https://graph.instagram.com/v22.0/${userId}/media_publish`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            creation_id: creationId,
            access_token: accessToken,
          }),
        }
      );
      const publishData = await publishRes.json();
      if (publishData.error) {
        throw new Error(publishData.error.message);
      }

      // Step 5: Get permalink
      const mediaRes = await fetch(
        `https://graph.instagram.com/v22.0/${publishData.id}?fields=permalink&access_token=${accessToken}`
      );
      const mediaData = await mediaRes.json();

      res.json({
        success: true,
        postId: publishData.id,
        permalink: mediaData.permalink || null,
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Publishing failed";
      res.status(500).json({ error: message });
    } finally {
      // Clean up temporary image
      try {
        await file.delete();
      } catch {
        // Ignore cleanup errors
      }
    }
  }
);

// ─── dataDeleteCallback ──────────────────────────────────────────────────────
// Meta Data Deletion Callback — called when a user requests data deletion
// via their Meta/Instagram account settings.

function parseSignedRequest(
  signedRequest: string,
  secret: string
): { algorithm: string; issued_at: number; user_id: string } | null {
  const [encodedSig, payload] = signedRequest.split(".", 2);
  if (!encodedSig || !payload) return null;

  // Decode base64url
  const sig = Buffer.from(encodedSig.replace(/-/g, "+").replace(/_/g, "/"), "base64");
  const data = JSON.parse(
    Buffer.from(payload.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf-8")
  );

  if (data.algorithm?.toUpperCase() !== "HMAC-SHA256") return null;

  // Verify signature
  const expectedSig = createHmac("sha256", secret).update(payload).digest();
  if (!sig.equals(expectedSig)) return null;

  return data;
}

export const dataDeleteCallback = onRequest(
  { cors: false, region: "europe-west1" },
  async (req, res) => {
    if (req.method !== "POST") {
      res.status(405).json({ error: "Method not allowed" });
      return;
    }

    const signedRequest = req.body?.signed_request;
    if (!signedRequest) {
      res.status(400).json({ error: "Missing signed_request" });
      return;
    }

    const data = parseSignedRequest(signedRequest, instagramAppSecret.value());
    if (!data) {
      res.status(403).json({ error: "Invalid signed_request" });
      return;
    }

    // Generate confirmation code from user_id and timestamp
    const confirmationCode = `PN-DEL-${data.user_id}-${Date.now()}`;
    const statusUrl =
      `https://porta-nova-social.web.app/deletion-status?id=${encodeURIComponent(confirmationCode)}`;

    // Note: All user data is stored client-side in localStorage.
    // There is no server-side user database to purge. Temporary Cloud Storage
    // images are already auto-deleted after publishing. We log the request
    // and return confirmation to Meta.
    console.log(
      `Data deletion requested for user_id=${data.user_id}, confirmation=${confirmationCode}`
    );

    res.json({
      url: statusUrl,
      confirmation_code: confirmationCode,
    });
  }
);
