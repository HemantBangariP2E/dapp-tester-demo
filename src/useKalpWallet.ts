// useKalpWallet.ts
import { useEffect, useState } from "react";
import { getUnifiedProvider, UnifiedProvider } from "./kalpExtensionProvider";

export const useKalpWallet = () => {
  const [provider, setProvider] = useState<UnifiedProvider | null>(null);
  const [account, setAccount] = useState<string | null>(null);
  const [chainId, setChainId] = useState<string | null>(null);
  const [connected, setConnected] = useState<boolean>(false);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    let mounted = true;
    (async () => {
      const p = getUnifiedProvider();
      if (!mounted) return;
      if (!p.raw) {
        setError("Kalp DLT extension not detected.");
        return;
      }
      setProvider(p);

      const handleAccounts = (accounts: any) => {
        // some providers pass string[] or object
        const acc = Array.isArray(accounts) ? accounts[0] : accounts;
        setAccount(acc ?? null);
        setConnected(!!acc);
      };

      const handleChain = (cid: any) => {
        setChainId(String(cid ?? ""));
      };

      // attach event handlers if supported
      try {
        if (p.on) {
          p.on("accountsChanged", handleAccounts);
          p.on("chainChanged", handleChain);
        } else if (p.addEventListener) {
          p.addEventListener("accountsChanged", handleAccounts);
          p.addEventListener("chainChanged", handleChain);
        }
      } catch (e) {
        console.warn("attach listeners failed", e);
      }

      // initial data
      try {
        const accounts = await p.request({ method: "eth_accounts" });
        handleAccounts(accounts);

        const cid = await p.request({ method: "eth_chainId" });
        handleChain(cid);

        setError("");
      } catch (err: any) {
        console.warn("initial provider requests failed", err);
      }
    })();

    return () => {
      mounted = false;
      // we don't keep references to handlers for removeListener here,
      // but you can expand this to keep handlers and call removeListener if supported.
    };
  }, []);

  const connect = async () => {
    setError("");
    if (!provider) {
      setError("No provider found");
      return;
    }
    try {
      const accounts = await provider.request({ method: "eth_requestAccounts" });
      const acc = Array.isArray(accounts) ? accounts[0] : accounts;
      setAccount(acc ?? null);
      setConnected(!!acc);
      setError("");
    } catch (err: any) {
      setError("Connection failed: " + (err?.message || String(err)));
    }
  };

  const sendTransaction = async (tx: any) => {
    if (!provider) throw new Error("No provider");
    return provider.request({ method: "eth_sendTransaction", params: [tx] });
  };

  const signMessage = async (message: string) => {
    if (!provider) throw new Error("No provider");
    return provider.request({ method: "personal_sign", params: [message, account] });
  };

  return {
    provider,
    account,
    chainId,
    connected,
    error,
    connect,
    sendTransaction,
    signMessage,
  };
};
