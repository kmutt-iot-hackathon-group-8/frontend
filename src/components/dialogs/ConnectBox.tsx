import { useMutation } from "@tanstack/react-query";
import { api, type BoxState, type EventInfo } from "../../lib/api";
import { hasCamera } from "../../lib/device";
import { useOwnBoxes } from "../../lib/queries";
import { sayBoxIsReady, useBoxCodes } from "../../lib/useBoxCodes";
import BoxScanner from "../BoxScanner";
import { OnYourPhone, Panel, Title } from "./parts";

export default function ConnectBox({ event, onClose }: { event: EventInfo; onClose: () => void }) {
  const { connect } = useBoxCodes();
  const free = useOwnBoxes().data?.filter((box) => box.event === null) ?? [];
  const use = useMutation({
    mutationFn: (boxId: number) => api.post<BoxState>(`/events/${event.id}/boxes`, { boxId }),
    onSuccess: ({ name }) => {
      sayBoxIsReady(name, event);
      onClose();
    },
  });
  return (
    <Panel label="Connect a box" onClose={onClose}>
      <Title>Connect a box</Title>
      {hasCamera ? (
        <BoxScanner
          hint={'Press "No card?" on the box, then point your camera at the code.'}
          busy="Connecting the box..."
          onCode={async (code) => {
            await connect(code, event);
            onClose();
          }}
        />
      ) : (
        <p>On the box, tap your card and pick this event. Without a card, press "No card?" and scan the code with your phone.</p>
      )}
      <OnYourPhone dialog="box" event={event.id}>Or scan this with your phone, then point it at the box.</OnYourPhone>
      {free.length > 0 && (
        <section aria-labelledby="free-boxes" className="w-full">
          <h3 id="free-boxes" className="mb-2 text-lg">{free.length > 1 ? "Your free boxes" : "Your free box"}</h3>
          <ul className="space-y-2">
            {free.map((box) => (
              <li key={box.id}>
                <button type="button" disabled={use.isPending} onClick={() => use.mutate(box.id)} className="btn-quiet w-full wrap-anywhere">Use {box.name}</button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </Panel>
  );
}
