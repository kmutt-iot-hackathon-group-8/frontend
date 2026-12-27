import { hasCamera } from "../../lib/device";
import { useBoxCodes } from "../../lib/useBoxCodes";
import BoxScanner from "../BoxScanner";
import { Panel, Title } from "./parts";

export default function ScanBox({ onClose }: { onClose: () => void }) {
  const { useHere } = useBoxCodes();
  return (
    <Panel label="Scan the box's code" onClose={onClose}>
      <Title>Scan the code</Title>
      {hasCamera
        ? <BoxScanner hint={'Press "No card?" on the box, then point your camera at the code.'} busy="One moment..." onCode={useHere} />
        : <p>Press "No card?" on the box, then scan the code with your phone.</p>}
    </Panel>
  );
}
