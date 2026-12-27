import { X } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import type { ReactNode } from "react";
import { isPhone } from "../../lib/device";
import { withDialog, type DialogName } from "../../lib/dialogs";
import Dialog from "../Dialog";

const phonesCanOpenThis = window.isSecureContext && !["localhost", "127.0.0.1"].includes(location.hostname);

type PanelProps = { label: string; onClose: () => void; children: ReactNode };

export function Panel({ label, onClose, children }: PanelProps) {
  return (
    <Dialog label={label} onClose={onClose}>
      <button type="button" aria-label="Close" onClick={onClose} className="absolute top-3 right-3 flex size-12 items-center justify-center rounded-full hover:bg-cream">
        <X className="size-6" aria-hidden="true" />
      </button>
      <div className="flex flex-col items-center gap-4 text-center text-lg">{children}</div>
    </Dialog>
  );
}

export function Title({ children }: { children: ReactNode }) {
  return <h2 className="px-10 text-2xl text-balance">{children}</h2>;
}

export function Choice({ hint, children }: { hint: string; children: ReactNode }) {
  return (
    <div className="w-full space-y-2">
      {children}
      <p className="text-base text-balance text-soft">{hint}</p>
    </div>
  );
}

// Opens the same dialog on a phone, which has the camera and maybe NFC.
export function OnYourPhone({ dialog, event, children }: { dialog: DialogName; event?: number; children: string }) {
  if (isPhone || !phonesCanOpenThis) return null;
  const page = event ? `/event/${event}/attendees` : "/profile";
  return (
    <div className="flex items-center gap-4 rounded-2xl bg-cream p-4 text-left text-base">
      <QRCodeSVG value={`${location.origin}${page}${withDialog("", dialog, { event: event?.toString() })}`} title="Opens this on your phone" bgColor="transparent" fgColor="#4a272b" className="size-24 shrink-0" />
      <p>{children}</p>
    </div>
  );
}
