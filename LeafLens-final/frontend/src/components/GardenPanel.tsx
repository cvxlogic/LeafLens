import { useEffect, useRef, useState, type FormEvent } from "react";
import { lookupInfo, matchPlants, searchOnline } from "../lib/plantCatalog";

type GardenPlant = { id: string; name: string; crop: string };
type GardenScan = {
  id: string; status: string; diseaseName: string; createdAt: Date | null;
  photos: string[]; imageUrl: string;
};
type Props = {
  plant: GardenPlant | null;
  scans: GardenScan[];
  onClose: () => void;
  onAdd: (crop: string, name: string) => Promise<void>;
  onScan: (plant: GardenPlant) => void;
};

const field = "w-full rounded-lg border border-[#cbcbb6] bg-white px-3 py-2";
const action = "rounded-lg bg-[#29543a] px-4 py-2 text-white disabled:opacity-50";
const textButton = "rounded-lg border border-[#bec9ac] px-3 py-2 disabled:opacity-50";

function PlantInfo({ crop }: { crop: string }) {
  const local = matchPlants(crop, true)[0];
  const title = local?.article ?? crop;
  const [summary, setSummary] = useState("");
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setSummary("");
    lookupInfo(title, controller.signal)
      .then(value => { if (!controller.signal.aborted) setSummary(value); })
      .catch(() => {})
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [title, attempt]);

  return <section className="space-y-2">
    <h3 className="font-serif text-xl">About {local?.name ?? crop}</h3>
    {local && <p>{local.hindi} · {local.name}</p>}
    {loading ? <p role="status">Loading plant profile…</p> : summary ? <>
      <p>{summary}</p>
      <small><a className="underline" href={"https://en.wikipedia.org/wiki/" + encodeURIComponent(title)}
        target="_blank" rel="noreferrer">Wikipedia contributors</a> · <a className="underline"
        href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA</a></small>
    </> : <p>Online profile unavailable. <button type="button" className="underline"
      onClick={() => setAttempt(n => n + 1)}>Try again</button></p>}
    {local && <p><strong>Care tip</strong> · {local.care}</p>}
    {local && ["Tomato", "Potato"].includes(local.name) && <details>
      <summary className="cursor-pointer">Common diseases guide</summary>
      <p>Early blight can cause brown spots with concentric rings. Late blight can cause irregular, water-soaked patches.</p>
      <a className="underline" href="https://extension.umn.edu/disease-management/early-blight-tomato-and-potato"
        target="_blank" rel="noreferrer">Early blight identification guide</a>
    </details>}
  </section>;
}

export default function GardenPanel({ plant, scans, onClose, onAdd, onScan }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const request = useRef<AbortController | null>(null);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState("");
  const [nickname, setNickname] = useState("");
  const [online, setOnline] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [searching, setSearching] = useState(false);
  const [saving, setSaving] = useState(false);
  const inFlight = useRef(false);
  const matches = matchPlants(query);
  const options = [...new Set([...matches.map(p => p.name), ...online])];

  useEffect(() => {
    const panel = dialog.current;
    panel?.showModal();
    return () => { request.current?.abort(); panel?.close(); };
  }, []);

  function changeQuery(value: string) {
    request.current?.abort();
    setQuery(value);
    setOnline([]);
    setSelected("");
    setMessage("");
    setSearching(false);
  }

  async function findMore() {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setSearching(true);
    setMessage("");
    try {
      const names = await searchOnline(query.trim(), controller.signal);
      if (controller.signal.aborted) return;
      setOnline(names);
      if (!names.length) setMessage("No online matches. You can add a custom plant.");
    } catch {
      if (!controller.signal.aborted) setMessage("Online search is unavailable. Popular and custom plants still work.");
    } finally {
      if (!controller.signal.aborted) setSearching(false);
    }
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!selected || inFlight.current) return;
    inFlight.current = true;
    setSaving(true);
    try {
      await onAdd(selected, nickname.trim() || selected);
      onClose();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Could not save the plant.");
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  }

  return <dialog ref={dialog} aria-labelledby="garden-heading"
    className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-dvh w-full max-w-md overflow-y-auto border-l border-[#ddd2b9] bg-[#fffaf0] p-6 text-[#21452f] backdrop:bg-black/35"
    onCancel={e => { e.preventDefault(); if (!saving) onClose(); }}>
    <header className="mb-5 flex items-center justify-between gap-3 border-b border-[#ddd2b9] pb-4">
      <div><small>My Garden</small><h2 id="garden-heading" className="font-serif text-3xl">
        {plant ? plant.name : "Add a plant"}</h2></div>
      <button type="button" className={textButton} aria-label="Close garden panel" disabled={saving} onClick={onClose}>✕</button>
    </header>
    {plant ? <div className="space-y-5">
      <PlantInfo key={plant.crop} crop={plant.crop} />
      <button type="button" className={action} onClick={() => onScan(plant)}>Scan this plant</button>
      <section><h3 className="font-serif text-xl">Scan history</h3>
        {!scans.length && <p>Your first scan for {plant.name} will appear here.</p>}
        {scans.map(scan => <details key={scan.id} className="border-b py-2">
          <summary>{scan.createdAt?.toLocaleDateString("en-IN") ?? "Just added"} · {scan.status}</summary>
          {scan.diseaseName && <p>{scan.diseaseName}</p>}
          <div className="flex flex-wrap gap-2">{(scan.photos?.length ? scan.photos : [scan.imageUrl])
            .filter(Boolean).map((url, i) => <a key={url} href={url} target="_blank" rel="noreferrer">
              <img className="h-16 w-16 rounded-lg object-cover" src={url} alt={"Open photo " + (i + 1)} />
            </a>)}</div>
        </details>)}
      </section>
    </div> : <form onSubmit={save}><fieldset disabled={saving} className="space-y-4">
      <label className="block">Search plants<input className={field} type="search" value={query}
        maxLength={80} placeholder="Try Tulsi, तुलसी or holy basil" onChange={e => changeQuery(e.target.value)} /></label>
      <div className="flex max-h-52 flex-wrap content-start gap-2 overflow-auto">
        {options.map(name => <button type="button" key={name} aria-pressed={selected === name}
          className={selected === name ? action : textButton} onClick={() => setSelected(name)}>{name}</button>)}
      </div>
      {query.trim().length >= 2 && <div className="flex flex-wrap gap-2">
        <button type="button" className={textButton} disabled={searching} onClick={findMore}>
          {searching ? "Searching…" : "Search more species online"}</button>
        {!matchPlants(query, true).length && <button type="button" className={textButton}
          onClick={() => setSelected(query.trim())}>Use as custom plant</button>}
      </div>}
      {selected && <><PlantInfo key={selected} crop={selected} />
        <label className="block">Nickname (optional)<input className={field} value={nickname}
          maxLength={60} placeholder={"e.g. Balcony " + selected} onChange={e => setNickname(e.target.value)} /></label></>}
      {message && <p role="status">{message}</p>}
      <button className={action} disabled={!selected || saving}>{saving ? "Saving…" : "Add to my garden"}</button>
    </fieldset></form>}
  </dialog>;
}
