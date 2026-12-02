import Peer from "peerjs";

const PREFIX = "capyeuro";

export type WireSend = (msg: unknown) => void;
export type WireListen = (handler: (msg: unknown) => void) => void;

let current: Peer | null = null;

function dropCurrent(): void {
  current?.destroy();
  current = null;
}

export function openEuroHost(code: string, attach: (send: WireSend, listen: WireListen) => void): Promise<void> {
  dropCurrent();
  return new Promise((resolve, reject) => {
    const peer = new Peer(`${PREFIX}${code}`, { secure: true });
    current = peer;
    let opened = false;
    const timer = window.setTimeout(() => {
      if (opened) return;
      dropCurrent();
      reject(new Error("No se pudo abrir la sala. Comprueba la conexión y crea otra."));
    }, 12000);
    peer.on("open", () => {
      opened = true;
      window.clearTimeout(timer);
      resolve();
    });
    peer.on("error", (error) => {
      if (opened) return;
      window.clearTimeout(timer);
      dropCurrent();
      reject(new Error(error.type === "unavailable-id" ? "Ese código acaba de usarse. Crea la sala otra vez." : "No se pudo abrir la sala. Comprueba la conexión."));
    });
    peer.on("connection", (conn) => {
      conn.on("open", () => {
        attach(
          (msg) => conn.send(msg),
          (handler) => conn.on("data", (data) => handler(data)),
        );
      });
    });
  });
}

export function openEuroGuest(code: string): Promise<{ send: WireSend; listen: WireListen; close: () => void }> {
  dropCurrent();
  return new Promise((resolve, reject) => {
    const peer = new Peer({ secure: true });
    current = peer;
    let opened = false;
    const fail = (message: string) => {
      if (opened) return;
      window.clearTimeout(timer);
      dropCurrent();
      reject(new Error(message));
    };
    const timer = window.setTimeout(() => fail("No hay ninguna sala con ese código. Quien lo creó tiene que dejarla abierta."), 12000);
    peer.on("open", () => {
      const conn = peer.connect(`${PREFIX}${code}`, { reliable: true });
      conn.on("open", () => {
        opened = true;
        window.clearTimeout(timer);
        resolve({
          send: (msg) => conn.send(msg),
          listen: (handler) => conn.on("data", (data) => handler(data)),
          close: () => dropCurrent(),
        });
      });
      conn.on("error", () => fail("No hay ninguna sala con ese código. Quien lo creó tiene que dejarla abierta."));
    });
    peer.on("error", () => fail("No se pudo entrar. Comprueba la conexión y el código."));
  });
}
