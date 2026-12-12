import QRCode from "qrcode";

/** A PNG data URL: dark blue modules on white, so phone cameras read it in light and dark mode. */
export function qrDataUrl(text: string): Promise<string> {
  return QRCode.toDataURL(text, {
    errorCorrectionLevel: "M",
    margin: 2,
    width: 320,
    color: { dark: "#0a2a6b", light: "#ffffff" },
  });
}
