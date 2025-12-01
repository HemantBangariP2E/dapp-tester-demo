import React, { useState } from "react";
import {
  getToken,
  connectToWallet,
  getEnrollmentIdFromWallet,
  getCurrentWalletNetwork,
  writeTransaction,
  readTransaction,
  disconnect,
} from "./utils/extensionMethods";

const DAPP_NAME = "Kalp DLT Demo";
const DAPP_ICON = `${window.location.origin}/favicon.ico`;
const DAPP_URL = window.location.origin;

const TIMEOUT = 10000; // 10 seconds

function withTimeout(promise, timeout = TIMEOUT) {
  return Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error("Extension timeout")), timeout)
    ),
  ]);
}

const KalpDltDApp = () => {
  const [dappToken, setDappToken] = useState("");
  const [enrollmentId, setEnrollmentId] = useState("");
  const [network, setNetwork] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Connect Wallet
  const handleConnect = async () => {
    setError("");
    setStatus("");
    setLoading(true);
    try {
      const token = getToken();
      setDappToken(token);

      const connectPayload = {
        dappToken: token,
        dappName: DAPP_NAME,
        dappURL: DAPP_URL,
        dappIcon: DAPP_ICON,
        methodArgs: [],
        methodCallId: Date.now(),
        methodName: "connectToWallet",
      };

      const res = await withTimeout(connectToWallet(connectPayload));
      if (res?.approved) {
        setStatus("Connected to extension");
        // Get Enrollment ID
        const enrollPayload = {
          dappToken: token,
          dappName: DAPP_NAME,
          dappURL: DAPP_URL,
          dappIcon: DAPP_ICON,
          methodArgs: [],
          methodCallId: Date.now(),
          methodName: "getEnrollmentIdFromWallet",
        };
        const eid = await withTimeout(getEnrollmentIdFromWallet(enrollPayload));
        setEnrollmentId(eid);

        // Get Network
        const networkPayload = {
          dappToken: token,
          dappName: DAPP_NAME,
          dappURL: DAPP_URL,
          dappIcon: DAPP_ICON,
          methodArgs: [],
          methodCallId: Date.now(),
          methodName: "getCurrentWalletNetwork",
        };
        const net = await withTimeout(getCurrentWalletNetwork(networkPayload));
        setNetwork(net?.result || "");
      } else {
        setError("Extension connection not approved");
      }
    } catch (err) {
      setError(err.message || "Connection failed");
    }
    setLoading(false);
  };

  // Read Transaction
  const handleRead = async () => {
    setError("");
    setStatus("");
    setLoading(true);
    try {
      const payload = {
        dappToken,
        dappName: DAPP_NAME,
        dappURL: DAPP_URL,
        dappIcon: DAPP_ICON,
        methodArgs: [],
        methodCallId: Date.now(),
        methodName: "readTransaction",
      };
      const res = await withTimeout(readTransaction(payload));
      setStatus("Read Transaction: " + JSON.stringify(res));
    } catch (err) {
      setError(err.message || "Read failed");
    }
    setLoading(false);
  };

  // Write Transaction
  const handleWrite = async () => {
    setError("");
    setStatus("");
    setLoading(true);
    try {
      const payload = {
        dappToken,
        dappName: DAPP_NAME,
        dappURL: DAPP_URL,
        dappIcon: DAPP_ICON,
        methodArgs: [{ to: "0x0000000000000000000000000000000000000000", value: "0x0" }],
        methodCallId: Date.now(),
        methodName: "writeTransaction",
      };
      const res = await withTimeout(writeTransaction(payload));
      setStatus("Write Transaction: " + JSON.stringify(res));
    } catch (err) {
      setError(err.message || "Write failed");
    }
    setLoading(false);
  };

  // Disconnect Wallet
  const handleDisconnect = async () => {
    setError("");
    setStatus("");
    setLoading(true);
    try {
      const payload = {
        dappToken,
        dappName: DAPP_NAME,
        dappURL: DAPP_URL,
        dappIcon: DAPP_ICON,
        methodArgs: [],
        methodCallId: Date.now(),
        methodName: "disconnect",
      };
      await withTimeout(disconnect(payload));
      setStatus("Disconnected");
      setEnrollmentId("");
      setNetwork("");
      setDappToken("");
    } catch (err) {
      setError(err.message || "Disconnect failed");
    }
    setLoading(false);
  };

  return (
    <div style={{ maxWidth: 420, margin: "40px auto", padding: 24, fontFamily: "Arial, sans-serif", border: "1px solid #eee", borderRadius: 12 }}>
      <h2 style={{ marginBottom: 24 }}>KALP DLT Extension DApp</h2>
      <button
        onClick={handleConnect}
        disabled={loading || !!enrollmentId}
        style={{
          width: "100%",
          padding: 12,
          background: "#463AF2",
          color: "white",
          border: "none",
          borderRadius: 8,
          fontWeight: 600,
          marginBottom: 16,
          cursor: loading || !!enrollmentId ? "not-allowed" : "pointer",
        }}
      >
        {enrollmentId ? "Connected" : "Connect Wallet"}
      </button>
      {enrollmentId && (
        <>
          <div style={{ marginBottom: 8 }}>
            <strong>Wallet Address:</strong> {enrollmentId}
          </div>
          <div style={{ marginBottom: 16 }}>
            <strong>Network:</strong> {network}
          </div>
          <button
            onClick={handleRead}
            disabled={loading}
            style={{
              width: "100%",
              padding: 12,
              background: "#14A44D",
              color: "white",
              border: "none",
              borderRadius: 8,
              fontWeight: 600,
              marginBottom: 10,
              cursor: loading ? "not-allowed" : "pointer",
            }}
          >
            Read Transaction
          </button>
          <button
            onClick={handleWrite}
            disabled={loading}
            style={{
              width: "100%",
              padding: 12,
              background: "#ffc107",
              color: "#111",
              border: "none",
              borderRadius: 8,
              fontWeight: 600,
              marginBottom: 10,
              cursor: loading ? "not-allowed" : "pointer",
            }}
          >
            Write Transaction
          </button>
          <button
            onClick={handleDisconnect}
            disabled={loading}
            style={{
              width: "100%",
              padding: 12,
              background: "#6c757d",
              color: "white",
              border: "none",
              borderRadius: 8,
              fontWeight: 600,
              marginBottom: 10,
              cursor: loading ? "not-allowed" : "pointer",
            }}
          >
            Disconnect Wallet
          </button>
        </>
      )}
      {status && <div style={{ marginTop: 16, color: "#333" }}>{status}</div>}
      {error && <div style={{ marginTop: 16, color: "red" }}>{error}</div>}
      {loading && <div style={{ marginTop: 16, color: "#555" }}>Loading...</div>}
    </div>
  );
};

export default KalpDltDApp;
