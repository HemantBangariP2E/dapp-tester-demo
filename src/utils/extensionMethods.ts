// src/utils/extensionMethods.ts
// Communicates with Kalp DLT Extension using the extension's METHODNAMES and kalpRequest/kalpResponse events.
// Matches the METHODNAMES constants you provided:
// CONNECT_TO_WALLET: 'connectToWallet'
// GET_ENROLLMENTID: 'getEnrollmentId'
// WRITE_TRANSACTION: 'writeTransaction'
// READ_TRANSACTION: 'readTransaction'
// DISCONNECT_WALLET: 'disconnectWallet'
// REENGAGE_EVENTS: 'reengageEvents'
// GET_CURRENT_NETWORK: 'getCurrentNetwork'

// Minimal uuidv4 implementation (RFC4122 compliant)
function uuidv4() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

const DEFAULT_TIMEOUT_MS = 40_000; // 40 seconds

// exact method name constants (from your extension)
const METHODNAMES = {
  CONNECT_TO_WALLET: "connectToWallet",
  GET_ENROLLMENTID: "getEnrollmentId",
  WRITE_TRANSACTION: "writeTransaction",
  READ_TRANSACTION: "readTransaction",
  DISCONNECT_WALLET: "disconnectWallet",
  REENGAGE_EVENTS: "reengageEvents",
  GET_CURRENT_NETWORK: "getCurrentNetwork",
};

// Helper: build event name used by extension
function buildEventName(methodName: string, dappURL: string) {
  return `kalp:${methodName}_${dappURL}`;
}

// Generic sender: dispatches a kalpRequest and waits for a kalpResponse with matching eventName
function sendKalpRequest(
  methodName: string,
  dappToken: string,
  dappName: string,
  dappURL: string,
  dappIcon: string,
  methodArgs: any[] = [],
  timeoutMs: number = DEFAULT_TIMEOUT_MS
): Promise<any> {
  const eventName = buildEventName(methodName, dappURL);

  const payload = {
    dappToken: dappToken ?? "",
    dappName: dappName ?? "",
    dappIcon: dappIcon ?? "",
    dappURL,
    methodArgs,
    methodCallId: uuidv4(),
    methodName,
  };

  return new Promise((resolve, reject) => {
    let timer: number | undefined;

    const handler = (ev: Event) => {
      try {
        const custom = ev as CustomEvent;
        const detail = custom?.detail ?? {};
        const respEventName = detail.eventName ?? detail?.eventName; // defensive
        const respDetail = detail.detail ?? detail?.detail ?? detail;

        // match by eventName
        if (respEventName === eventName) {
          if (timer) clearTimeout(timer);
          // cleanup listeners
          document.removeEventListener("kalpResponse", handler as EventListener);
          window.removeEventListener("kalpResponse", handler as EventListener);

          resolve(respDetail);
        }
      } catch (err) {
        // ignore malformed response
        console.warn("Malformed kalpResponse event", err);
      }
    };

    // register listeners on both document and window to be robust
    document.addEventListener("kalpResponse", handler as EventListener);
    window.addEventListener("kalpResponse", handler as EventListener);

    // dispatch the request (extension listens for kalpRequest)
    try {
      const customEvent = new CustomEvent("kalpRequest", {
        detail: {
          eventName,
          detail: payload,
        },
      });
      // extension code you posted uses window.dispatchEvent(event)
      window.dispatchEvent(customEvent);
    } catch (err) {
      // fallback to document dispatch if window fails
      try {
        document.dispatchEvent(
          new CustomEvent("kalpRequest", { detail: { eventName, detail: payload } })
        );
      } catch (e) {
        // remove listeners and reject
        document.removeEventListener("kalpResponse", handler as EventListener);
        window.removeEventListener("kalpResponse", handler as EventListener);
        return reject(new Error("Failed to dispatch kalpRequest: " + String(e)));
      }
    }

    // timeout
    timer = window.setTimeout(() => {
      document.removeEventListener("kalpResponse", handler as EventListener);
      window.removeEventListener("kalpResponse", handler as EventListener);
      reject(new Error(`Timeout waiting for kalpResponse for event ${eventName}`));
    }, timeoutMs);
  });
}

/* -------------------------
   Public helper functions
   ------------------------- */

/**
 * getToken - create or return stored dappToken
 */
export function getToken(): string {
  let token = localStorage.getItem("dappToken");
  if (!token) {
    token = uuidv4();
    localStorage.setItem("dappToken", token);
  }
  return token;
}

/**
 * connectToWallet
 */
export function connectToWallet(
  dappToken: string,
  dappName: string,
  dappURL: string,
  dappIcon: string,
  network: string
) {
  return sendKalpRequest(
    METHODNAMES.CONNECT_TO_WALLET,
    dappToken,
    dappName,
    dappURL,
    dappIcon,
    [network],
    DEFAULT_TIMEOUT_MS
  );
}

/**
 * reEngagingEvents
 */
export function reEngagingEvents(
  dappToken: string,
  dappName: string,
  dappURL: string,
  dappIcon: string
) {
  return sendKalpRequest(
    METHODNAMES.REENGAGE_EVENTS,
    dappToken,
    dappName,
    dappURL,
    dappIcon,
    [],
    DEFAULT_TIMEOUT_MS
  );
}

/**
 * getEnrollmentIdFromWallet
 */
export function getEnrollmentIdFromWallet(
  dappToken: string,
  dappName: string,
  dappURL: string,
  dappIcon: string
) {
  return sendKalpRequest(
    METHODNAMES.GET_ENROLLMENTID,
    dappToken,
    dappName,
    dappURL,
    dappIcon,
    [],
    DEFAULT_TIMEOUT_MS
  );
}

/**
 * getCurrentWalletNetwork
 */
export function getCurrentWalletNetwork(
  dappToken: string,
  dappName: string,
  dappURL: string,
  dappIcon: string
) {
  return sendKalpRequest(
    METHODNAMES.GET_CURRENT_NETWORK,
    dappToken,
    dappName,
    dappURL,
    dappIcon,
    [],
    DEFAULT_TIMEOUT_MS
  );
}

/**
 * writeTransaction
 */
export function writeTransaction(
  dappToken: string,
  dappName: string,
  dappURL: string,
  dappIcon: string,
  channelName: string,
  chaincodeName: string,
  transactionName: string,
  transactionParams: any
) {
  return sendKalpRequest(
    METHODNAMES.WRITE_TRANSACTION,
    dappToken,
    dappName,
    dappURL,
    dappIcon,
    [channelName, chaincodeName, transactionName, transactionParams],
    DEFAULT_TIMEOUT_MS
  );
}

/**
 * readTransaction
 */
export function readTransaction(
  dappToken: string,
  dappName: string,
  dappURL: string,
  dappIcon: string,
  channelName: string,
  chaincodeName: string,
  transactionName: string,
  transactionParams: any
) {
  return sendKalpRequest(
    METHODNAMES.READ_TRANSACTION,
    dappToken,
    dappName,
    dappURL,
    dappIcon,
    [channelName, chaincodeName, transactionName, transactionParams],
    DEFAULT_TIMEOUT_MS
  );
}

/**
 * disconnect
 */
export function disconnect(
  dappToken: string,
  dappName: string,
  dappURL: string
) {
  return sendKalpRequest(
    METHODNAMES.DISCONNECT_WALLET,
    dappToken,
    dappName,
    dappURL,
    "",
    [],
    DEFAULT_TIMEOUT_MS
  );
}
