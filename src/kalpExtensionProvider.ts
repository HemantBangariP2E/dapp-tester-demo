// kalpExtensionProvider.ts
export type RawProvider = any;

export type UnifiedProvider = {
  raw: RawProvider | null;
  request: (args: { method: string; params?: any[] }) => Promise<any>;
  on?: (event: string, handler: (...args: any[]) => void) => void;
  removeListener?: (event: string, handler: (...args: any[]) => void) => void;
  addEventListener?: (event: string, handler: (...args: any[]) => void) => void;
};

const CANDIDATES = [
  "kalpDLT",
  "kalpDLTProvider",
  "kalpwallet",
  "kalpWallet",
  "kalp_wallet",
  "kalp_dlt",
  "kalpwalletready",
  "ethereum",
  "web3",
];

function findRawProvider(): RawProvider | null {
  const win = window as any;
  for (const name of CANDIDATES) {
    if (typeof win[name] !== "undefined" && win[name] !== null) {
      return win[name];
    }
  }
  return null;
}

function promisifySend(provider: any, method: string, params?: any[]) {
  return new Promise((resolve, reject) => {
    // sendAsync (legacy)
    if (typeof provider.sendAsync === "function") {
      try {
        provider.sendAsync(
          { method, params: params || [], jsonrpc: "2.0", id: Date.now() },
          (err: any, res: any) => {
            if (err) return reject(err);
            // result may be in res.result
            return resolve(res?.result ?? res);
          }
        );
      } catch (e) {
        reject(e);
      }
      return;
    }

    // send (some providers use send with callback or return)
    if (typeof provider.send === "function") {
      try {
        // Some send accept (method, params, callback)
        const maybe = provider.send(method, params || []);
        // If it's synchronous or returns a promise
        if (maybe && typeof maybe.then === "function") {
          return maybe.then((r: any) => resolve(r?.result ?? r)).catch(reject);
        }
        // If response object
        return resolve(maybe?.result ?? maybe);
      } catch (e) {
        // some providers expect a callback signature
        try {
          provider.send(
            { method, params: params || [], jsonrpc: "2.0", id: Date.now() },
            (err: any, res: any) => {
              if (err) return reject(err);
              resolve(res?.result ?? res);
            }
          );
        } catch (err2) {
          reject(err2);
        }
      }
      return;
    }

    // Some providers use postMessage or custom method (best-effort)
    if (typeof provider.postMessage === "function") {
      try {
        // There's no standard here — fail loudly
        return reject(new Error("Provider does not support direct RPC call via request/sendAsync/send"));
      } catch (e) {
        return reject(e);
      }
    }

    reject(new Error("No JSON-RPC method available on provider"));
  });
}

/**
 * Return a unified provider object with a .request() function.
 */
export function getUnifiedProvider(): UnifiedProvider {
  const raw = findRawProvider();

  const request = async ({ method, params }: { method: string; params?: any[] }) => {
    if (!raw) throw new Error("No provider found");

    // If provider already has request (EIP-1193)
    if (typeof raw.request === "function") {
      return raw.request({ method, params });
    }

    // If provider has send (legacy) or sendAsync
    if (typeof raw.send === "function" || typeof raw.sendAsync === "function") {
      return promisifySend(raw, method, params);
    }

    // If provider is a boolean flag (like kalpwallet === true), try window.ethereum
    const win = window as any;
    if (win.ethereum && typeof win.ethereum.request === "function") {
      return win.ethereum.request({ method, params });
    }

    throw new Error("Provider does not implement a callable RPC interface (request/send/sendAsync)");
  };

  // try to surface event methods if present
  const on = typeof raw?.on === "function" ? raw.on.bind(raw) : undefined;
  const removeListener = typeof raw?.removeListener === "function" ? raw.removeListener.bind(raw) : undefined;
  const addEventListener = typeof raw?.addEventListener === "function" ? raw.addEventListener.bind(raw) : undefined;

  return {
    raw,
    request,
    on,
    removeListener,
    addEventListener,
  };
}
