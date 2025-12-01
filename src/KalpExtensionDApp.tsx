// src/components/KalpExtensionDApp.tsx
import React, { useCallback, useState } from "react";
import {
  connectToWallet,
  getEnrollmentIdFromWallet,
  getCurrentWalletNetwork,
  getToken,
} from "../utils/extensionMethods";

type ConnectResult = any;

const DEFAULT_NETWORK = process.env.REACT_APP_DEFAULT_NETWORK || "TESTNET";
const APP_NAME = "Kalp Console";
const APP_ICON = `${window.location.origin}/favicon.ico`;
const APP_URL = window.location.origin;

function withTimeout<T>(p: Promise<T>, ms = 10000): Promise<T> {
  return new Promise<T>((res, rej) => {
    const t = setTimeout(() => rej(new Error("timeout")), ms);
    p
      .then((v) => {
        clearTimeout(t);
        res(v);
      })
      .catch((e) => {
        clearTimeout(t);
        rej(e);
      });
  });
}

const KalpExtensionDApp: React.FC = () => {
  const [status, setStatus] = useState<string>("idle");
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [dappToken, setDappToken] = useState<string | null>(() => {
    return localStorage.getItem("dappToken");
  });
  const [enrollmentId, setEnrollmentId] = useState<string | null>(() => {
    return localStorage.getItem("dappEnrollmentId");
  });
  const [network, setNetwork] = useState<string | null>(() => {
    return localStorage.getItem("dappNetwork");
  });
  const [connected, setConnected] = useState<boolean>(!!localStorage.getItem("dappEnrollmentId"));

  const doConnect = useCallback(
    async (preferredNetwork = DEFAULT_NETWORK) => {
      setError(null);
      setLoading(true);
      setStatus("starting_connect");

      try {
        // ensure token
        const token = getToken();
        setDappToken(token);

        setStatus("sending_connect_request");

        // call connectToWallet (dispatches kalpRequest or calls window API)
        const res: ConnectResult = await withTimeout(
          connectToWallet(token, APP_NAME, APP_URL, APP_ICON, preferredNetwork),
          50_000
        );

        setStatus("connect_response_received");
        console.log("connectToWallet response:", res);

        if (res && (res.approved === true || res.result?.approved === true)) {
          setStatus("approved");

          // fetch enrollmentId and network in parallel with individual timeouts
          setStatus("fetching_details");
          try {
            const [enrollResp, networkResp] = await Promise.allSettled([
              withTimeout(
                getEnrollmentIdFromWallet(token, APP_NAME, APP_URL, APP_ICON),
                15_000
              ),
              withTimeout(
                getCurrentWalletNetwork(token, APP_NAME, APP_URL, APP_ICON),
                8_000
              ),
            ]);

            // enrollmentId result
            let enrollmentValue: string | null = null;
            if (enrollResp.status === "fulfilled") {
              // extension may return { result: value } or raw value
              enrollmentValue = enrollResp.value?.result ?? enrollResp.value ?? null;
            } else {
              console.warn("Enrollment fetch failed:", enrollResp.reason);
            }

            // network result
            let networkValue: string | null = null;
            if (networkResp.status === "fulfilled") {
              networkValue = networkResp.value?.result ?? networkResp.value ?? null;
            } else {
              console.warn("Network fetch failed:", networkResp.reason);
            }

            if (enrollmentValue) {
              setEnrollmentId(String(enrollmentValue));
              localStorage.setItem("dappEnrollmentId", String(enrollmentValue));
            }

            if (networkValue) {
              setNetwork(String(networkValue));
              localStorage.setItem("dappNetwork", String(networkValue));
            }

            if (enrollmentValue) {
              setStatus("connected");
              setConnected(true);
            } else {
              setStatus("connected_no_enrollment");
              setConnected(false);
              setError("Connected but failed to fetch enrollment ID from extension.");
            }
          } catch (fetchErr) {
            console.error("Error fetching details:", fetchErr);
            setError("Error fetching wallet details after connect: " + String(fetchErr));
          }
        } else {
          setStatus("rejected");
          setError("Connection rejected by the Kalp DLT Extension or no approval returned.");
        }
      } catch (e: any) {
        console.error("connect failed", e);
        setError(e?.message ? String(e.message) : String(e));
        setStatus("error");
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const doDisconnect = useCallback(async () => {
    // Try to call a disconnect method if the extension provides it; otherwise clear local session.
    setStatus("disconnecting");
    setLoading(true);
    setError(null);

    try {
      const win: any = window;
      // attempt direct window api (if extension exposes)
      const candidate = win.kalpDLT || win.kalpwallet || win.kalpWallet || win.__KALP_PROVIDER__ || win.kalpProvider;

      if (candidate && typeof candidate.DISCONNECT_WALLET === "function") {
        try {
          // some extension APIs may require the dappToken/dappName/dappURL
          await candidate.DISCONNECT_WALLET(dappToken, APP_NAME, APP_URL);
        } catch (err) {
          console.warn("direct disconnect API call failed:", err);
        }
      }

      // Clear local state
      setEnrollmentId(null);
      setNetwork(null);
      localStorage.removeItem("dappEnrollmentId");
      localStorage.removeItem("dappNetwork");
      setConnected(false);
      setStatus("disconnected");
    } catch (err) {
      console.warn("disconnect error:", err);
      setError("Failed to disconnect cleanly: " + String(err));
    } finally {
      setLoading(false);
    }
  }, [dappToken]);

  return (
    <div style={{ maxWidth: 560, margin: "16px auto", padding: 20, border: "1px solid #ddd", borderRadius: 8, fontFamily: "Arial, sans-serif" }}>
      <h3 style={{ marginTop: 0 }}>Kalp DLT Extension — DApp Test</h3>

      <div style={{ marginBottom: 12 }}>
        <strong>App:</strong> {APP_NAME} &nbsp; <small>({APP_URL})</small>
      </div>

      <div style={{ marginBottom: 12 }}>
        <strong>Stored dappToken:</strong> {dappToken ?? "—"}
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
        <button
          onClick={() => doConnect(DEFAULT_NETWORK)}
          disabled={loading || connected}
          style={{
            padding: "10px 14px",
            background: "#463AF2",
            color: "white",
            border: "none",
            borderRadius: 6,
            cursor: loading || connected ? "not-allowed" : "pointer",
            fontWeight: 600,
          }}
        >
          {connected ? "Connected" : loading ? "Working..." : "Connect Kalp Extension"}
        </button>

        <button
          onClick={doDisconnect}
          disabled={!connected || loading}
          style={{
            padding: "10px 14px",
            background: "#e74c3c",
            color: "white",
            border: "none",
            borderRadius: 6,
            cursor: !connected || loading ? "not-allowed" : "pointer",
            fontWeight: 600,
          }}
        >
          Disconnect
        </button>
      </div>

      <div style={{ marginBottom: 12 }}>
        <strong>Status:</strong> {status}
      </div>

      {error && (
        <div style={{ color: "crimson", marginBottom: 12 }}>
          <strong>Error:</strong> {error}
        </div>
      )}

      <div style={{ marginTop: 8, padding: 12, background: "#fafafa", borderRadius: 6 }}>
        <div style={{ marginBottom: 6 }}>
          <strong>Enrollment ID:</strong> {enrollmentId ?? "—"}
        </div>
        <div>
          <strong>Network:</strong> {network ?? "—"}
        </div>
      </div>

      <div style={{ marginTop: 14 }}>
        <small style={{ color: "#666" }}>
          Notes: This component uses your DApp's `getToken`, `connectToWallet`, `getEnrollmentIdFromWallet`, and `getCurrentWalletNetwork` helpers. It first attempts the extension's direct window API, then falls back to the event-based `kalpRequest`/`kalpResponse` protocol.
        </small>
      </div>
    </div>
  );
};

export default KalpExtensionDApp;
