import { Camera, Pencil } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { hasCamera } from "../../lib/device";
import { useBoxCodes } from "../../lib/useBoxCodes";
import BoxScanner from "../BoxScanner";
import Mod from "../Mod";
import { Choice, OnYourPhone, Panel, Title } from "./parts";

export default function AddEvent({ onClose }: { onClose: () => void }) {
  const [camera, setCamera] = useState(false);
  const { startEvent } = useBoxCodes();
  if (camera) {
    return (
      <Panel label="Add an event" onClose={onClose}>
        <Title>Scan the box</Title>
        <BoxScanner hint={'Press "No card?" on the box, then point your camera at the code.'} busy="Connecting to the box..." onCode={startEvent} />
        <button type="button" onClick={() => setCamera(false)} className="btn-quiet px-5">Back</button>
      </Panel>
    );
  }
  return (
    <Panel label="Add an event" onClose={onClose}>
      <Mod mood="curious" standing className="w-40" />
      <Title>Add an event</Title>
      <div className="w-full space-y-5">
        {hasCamera && (
          <Choice hint="Your event is on the box as soon as you create it.">
            <button type="button" onClick={() => setCamera(true)} className="btn w-full"><Camera className="size-5" aria-hidden="true" /> Scan a box</button>
          </Choice>
        )}
        <Choice hint="You can connect a box later.">
          <Link to="/add-event" replace className={`w-full ${hasCamera ? "btn-quiet" : "btn"}`}><Pencil className="size-5" aria-hidden="true" /> Just fill in the form</Link>
        </Choice>
      </div>
      <OnYourPhone dialog="event">Next to a check-in box? Scan this with your phone to make the event and connect the box in one go.</OnYourPhone>
    </Panel>
  );
}
