import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: "5mb" }));
  app.use(express.urlencoded({ extended: true, limit: "5mb" }));

  // Health check endpoint
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", service: "FESMODA Voting & FedaPay Service" });
  });

  // Verify FedaPay transaction status directly with FedaPay REST API
  app.post("/api/fedapay-verify", async (req, res) => {
    try {
      const { transactionId, secretKey, environment } = req.body;

      if (!transactionId) {
        return res.status(400).json({ error: "ID de transaction requis" });
      }

      const apiKey = secretKey || process.env.FEDAPAY_SECRET_KEY || "sk_live_7o_39f91q0oN5szZf5tHVDn7";
      const isSandbox = environment === "sandbox" || apiKey.includes("sandbox");
      const baseUrl = isSandbox
        ? "https://sandbox-api.fedapay.com/v1"
        : "https://api.fedapay.com/v1";

      const response = await fetch(`${baseUrl}/transactions/${transactionId}`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        return res.status(response.status).json({
          verified: false,
          error: `FedaPay API error: ${response.status}`,
          details: errorText,
        });
      }

      const data = await response.json();
      const tx = data.v1?.transaction || data.transaction || data;
      const status = (tx.status || "").toLowerCase();

      const isValidated =
        status === "approved" ||
        status === "transferred" ||
        status === "completed" ||
        status === "checkout_completed";

      return res.json({
        verified: true,
        isValidated,
        status,
        amount: tx.amount,
        reference: tx.reference || tx.id,
        customMetadata: tx.custom_metadata,
        raw: tx,
      });
    } catch (error: any) {
      console.error("Erreur lors de la vérification FedaPay:", error);
      return res.status(500).json({
        verified: false,
        error: error.message || "Erreur serveur lors de la vérification",
      });
    }
  });

  // FedaPay Webhook Endpoint
  app.post("/api/fedapay-webhook", async (req, res) => {
    try {
      const event = req.body;
      console.log("FedaPay Webhook reçu:", JSON.stringify(event));

      const entity = event?.entity || event?.transaction || event?.data;
      const eventType = event?.name || event?.event || "";

      if (entity) {
        const txId = entity.id || entity.reference;
        const status = (entity.status || "").toLowerCase();
        const customMeta = entity.custom_metadata || {};

        console.log(`Traitement Webhook FedaPay ID: ${txId}, Statut: ${status}, Event: ${eventType}`);

        // Webhook received successfully
        return res.status(200).json({
          status: "received",
          transactionId: txId,
          processedStatus: status,
        });
      }

      return res.status(200).json({ status: "ignored" });
    } catch (error: any) {
      console.error("Erreur webhook FedaPay:", error);
      return res.status(500).json({ error: error.message });
    }
  });

  // Vite middleware for development vs static serve for production
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[FESMODA Server] Running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
