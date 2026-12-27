"use client";

import { useEffect, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Printer } from "lucide-react";

type Props = {
  clientName: string;
  qr: string;
  login: string;
  portalUrl: string;
  expiresAt: string;
  passwordIsLogin: boolean;
};

const PRINT_ATTRIBUTE = "data-print-qr-card";

/** The browser never changes, so there is nothing to subscribe to: this only tells server and client renders apart. */
const subscribeNever = () => () => {};

function formatDeadline(iso: string): string {
  return new Date(iso).toLocaleTimeString("es-VE", { hour: "2-digit", minute: "2-digit" });
}

/**
 * A button plus a card that only exists on paper. The card is rendered straight into `document.body`
 * so the print stylesheet can hide every other page element and print this alone.
 */
export function ClientQrPrintCard({ clientName, qr, login, portalUrl, expiresAt, passwordIsLogin }: Props) {
  const mounted = useSyncExternalStore(subscribeNever, () => true, () => false);

  useEffect(() => {
    const clear = () => document.body.removeAttribute(PRINT_ATTRIBUTE);
    window.addEventListener("afterprint", clear);
    return () => {
      window.removeEventListener("afterprint", clear);
      clear();
    };
  }, []);

  function print() {
    document.body.setAttribute(PRINT_ATTRIBUTE, "true");
    window.print();
  }

  return (
    <>
      <button
        type="button"
        onClick={print}
        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-border px-4 text-sm font-medium text-foreground outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Printer className="size-4" aria-hidden="true" />
        Imprimir tarjeta
      </button>
      {mounted
        ? createPortal(
            <div className="qr-print-card" aria-hidden="true">
              {/* Plain images: next/image adds nothing for a data URL and a print-only logo. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.png" alt="" width={578} height={215} className="qr-print-logo" />
              <p className="qr-print-kicker">Tu portal de cliente</p>
              {clientName ? <p className="qr-print-name">{clientName}</p> : null}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qr} alt="" width={320} height={320} className="qr-print-code" />
              <p className="qr-print-step">Abre la cámara de tu teléfono y apunta al código.</p>
              <p className="qr-print-deadline">
                Sirve una sola vez, hasta las <strong>{formatDeadline(expiresAt)}</strong> de hoy.
              </p>
              <dl className="qr-print-fallback">
                <p className="qr-print-fallback-title">Para entrar más adelante</p>
                <div>
                  <dt>Dirección</dt>
                  <dd>{portalUrl.replace(/^https?:\/\//, "")}</dd>
                </div>
                <div>
                  <dt>Usuario</dt>
                  <dd>{login}</dd>
                </div>
                {passwordIsLogin ? (
                  <div>
                    <dt>Contraseña inicial</dt>
                    <dd>tu número de cédula</dd>
                  </div>
                ) : null}
              </dl>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
