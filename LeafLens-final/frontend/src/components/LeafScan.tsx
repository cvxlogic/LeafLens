import { useEffect, useRef, useState, type RefObject } from "react";
import { api, photoPayload } from "../lib/server";
import "./LeafScan.css";

type Props = {
  uid: string;
  picker: RefObject<HTMLInputElement | null>;
  plant: { id: string; name: string } | null;
  onSaved: (id: string) => void;
  onClearPlant: () => void;
};
const formats = ["image/jpeg", "image/png", "image/webp"];

function Photo({ file, alt }: { file: File; alt: string }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const next = URL.createObjectURL(file);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [file]);
  return url ? <img src={url} alt={alt} /> : null;
}
export default function LeafScan({ picker, plant, onClearPlant, onSaved }: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const scanId = useRef("");

  function select(list: FileList | null) {
    if (!list?.length || lock.current) return;
    if (list.length !== 1) return setNote("Choose one photo per scan.");
    const next = list[0];
    if (!formats.includes(next.type) || next.size > 10 * 1024 * 1024)
      return setNote("Use JPG, PNG or WebP, up to 10 MB.");
    scanId.current = "";
    setFile(next);
    setNote("");
  }

  async function submit() {
    if (lock.current || !file) return;
    lock.current = true;
    setBusy(true);
    scanId.current ||= crypto.randomUUID();
    try {
      setNote("Analyzing your leaf…");
      const photo = await photoPayload(file);
      const result = await api("scans", "POST", { id: scanId.current, plantId: plant?.id ?? null, photos: [photo] });
      onSaved(scanId.current);
      scanId.current = "";
      setFile(null);
      setNote("Scan saved. " + (result.detail || "View it in History."));
    } catch (e) {
      setNote(e instanceof Error ? e.message : "Could not save scan.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return <section className="leafscan" id="analyze-section">
    <header><h2>Analyze a Leaf</h2></header>
    {plant && (
  <p>
    Scanning for <strong>{plant.name}</strong>
    {" · "}
    <button
      type="button"
      disabled={busy}
      onClick={onClearPlant}
      style={{ textDecoration: "underline" }}
    >
      Switch to general scan
    </button>
  </p>
)}
    <p>Upload a close-up of one leaf to check for a supported condition.</p>
    <input ref={picker} type="file" hidden disabled={busy}
      accept={formats.join(",")} onChange={e => { select(e.target.files); e.target.value = ""; }} />
    <div className="leafscan-body" onDragOver={e => e.preventDefault()}
      onDrop={e => { e.preventDefault(); select(e.dataTransfer.files); }}>
      <div className="leafscan-preview">
        {file ? <>
          <Photo file={file} alt="Selected leaf" />
          <div className="leafscan-tools">
            <strong>Selected photo</strong>
            <button disabled={busy} onClick={() => picker.current?.click()}>Replace</button>
            <button disabled={busy} onClick={() => {
              scanId.current = "";
              setFile(null);
              setNote("");
            }}>Remove</button>
          </div>
        </> : <button className="leafscan-empty" onClick={() => picker.current?.click()}>
          <strong>Choose leaf photo</strong><small>or drop it here</small>
        </button>}
      </div>
    </div>
    <footer><small>JPG, PNG, WebP · 10 MB per photo</small>
      <button className="leafscan-submit" disabled={busy || !file} onClick={submit}>
        {busy ? "Analyzing…" : "Analyze leaf"}
      </button></footer>
    <p className="leafscan-model-note">History keeps a small preview of each scan.</p>
    {note && <p role="status">{note}</p>}
  </section>;
}
