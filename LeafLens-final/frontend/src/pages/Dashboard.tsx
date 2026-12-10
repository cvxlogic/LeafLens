import { useEffect, useMemo, useRef, useState } from "react";
import Community from "../components/Community";
import GardenPanel from "../components/GardenPanel";
import SettingsPanel from "../components/SettingsPanel";
import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import {
  addDoc,
  collection,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
} from "firebase/firestore";
import { auth, db } from "../lib/firebase";
import LeafScan from "../components/LeafScan";
import { matchPlants } from "../lib/plantCatalog";
import Logo from "../components/Logo";


import botanicalHeader from "../assets/images/dashboard/botanical-header.png";

import "../styles/dashboard.css";

type Plant = {
  id: string;
  name: string;
  imageUrl: string;
  crop: string;
};

type Analysis = {
  id: string;
  name: string;
  status: string;
  confidence: number | null;
  modelLabel: string;
  demo: boolean;
  diseaseName: string;
  description: string;
  photos: string[];
  careSuggestions: string[];
  imageUrl: string;
  createdAt: Date | null;
  plantId: string;
};

type MessageType = "success" | "error";

const navigation = [
  { label: "Dashboard", icon: "⌂", target: "dashboard-home" },
//   { label: "Analyze Plant", icon: "◎", target: "analyze-section" },
  { label: "My Garden", icon: "♧", target: "garden-section" },
  { label: "History", icon: "◷", target: "recent-section" },
  { label: "Plant Care", icon: "▤", target: "care-section" },
  { label: "Reports", icon: "▥", target: "trend-section" },
  { label: "Insights", icon: "⌁", target: "health-section", divider: true },
  { label: "Community", icon: "♧", target: "community-section" },
  { label: "Settings", icon: "⚙", target: "settings-section" },
];

const careTips = [
  "Keep leaves dry and ensure good air circulation to help prevent fungal diseases.",
  "Water your plants near the soil instead of directly over their leaves.",
  "Check the underside of leaves regularly for early signs of pests.",
  "Avoid overwatering. Check soil moisture before watering.",
  "Remove dead or infected leaves to help prevent disease from spreading.",
];

function getDisplayName(user: User) {
  return user.displayName?.trim() || "My Account";
}

function getInitials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function asSuggestions(value: unknown): string[] {
  if (!Array.isArray(value)) return [];

  return value
    .map((entry) => {
      if (typeof entry === "string") return entry;

      if (entry && typeof entry === "object" && "text" in entry) {
        return asString(entry.text);
      }

      return "";
    })
    .filter(Boolean);
}

function asDate(value: unknown): Date | null {
  if (
    value &&
    typeof value === "object" &&
    "toDate" in value &&
    typeof value.toDate === "function"
  ) {
    return value.toDate();
  }

  return null;
}

function formatDate(date: Date | null) {
  if (!date) return "Recently added";

  return date.toLocaleDateString(document.documentElement.dataset.dateLocale || "en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function normaliseStatus(status: string) {
  return status.trim().toLowerCase();
}

function isPending(item: Analysis) {
  return ["pending", "processing", "queued", "in progress"].includes(
    normaliseStatus(item.status),
  );
}

function isHealthy(item: Analysis) {
  return !item.demo && ["healthy", "normal"].includes(normaliseStatus(item.status));
}

function isDiseased(item: Analysis) {
  if (item.demo || normaliseStatus(item.status) === "inconclusive") return false;
  const status = normaliseStatus(item.status);

  return (
    ["disease", "diseased", "unhealthy"].includes(status) ||
    Boolean(item.diseaseName)
  );
}

function isCompleted(item: Analysis) {
  if (item.demo) return false;
  if (normaliseStatus(item.status) === "inconclusive") return true;
  return (
    isHealthy(item) ||
    isDiseased(item) ||
    ["completed", "complete", "success"].includes(
      normaliseStatus(item.status),
    )
  );
}

function Icon({
  name,
  size = 21,
}: {
  name: string;
  size?: number;
}) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };

  const paths: Record<string, ReactNode> = {
    bell: (
      <>
        <path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
        <path d="M10 21h4" />
      </>
    ),
    upload: (
      <>
        <path d="M12 16V4m-5 5 5-5 5 5" />
        <path d="M4 16v4h16v-4" />
      </>
    ),
    arrow: <path d="M5 12h14m-7-7 7 7-7 7" />,
    chevron: <path d="m7 10 5 5 5-5" />,
    plus: <path d="M12 5v14M5 12h14" />,
    close: <path d="m18 6-12 12M6 6l12 12" />,
    leaf: (
      <>
        <path d="M20 4c-8 0-14 3-14 10a6 6 0 0 0 6 6c7 0 10-6 8-16Z" />
        <path d="M4 21c3-5 7-8 12-11" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
  };

  return <svg {...common}>{paths[name] || paths.leaf}</svg>;
}

function ScanResult({ item, close }: { item: Analysis; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => node?.close();
  }, []);
  const photos = Array.from(new Set([item.imageUrl, ...item.photos].filter(Boolean)));
  const uncertain = normaliseStatus(item.status) === "inconclusive";
  return <dialog className="ll-result" ref={dialog} aria-labelledby="scan-result-title"
    onCancel={close} onClick={event => { if (event.target === dialog.current) close(); }}>
    <div className="ll-result-inner">
      <header><h2 id="scan-result-title">Scan result</h2><button autoFocus onClick={close}>Close</button></header>
      <small>{formatDate(item.createdAt)}</small>
      {photos.map((url, index) => <img key={url} src={url} alt={ 'Saved leaf photo ' + (index + 1) } />)}
      <h3>{item.demo ? "Temporary model · archived scan" : item.status}</h3>
      {uncertain ? <p>No confident match. Try a clear, well-lit close-up of a single leaf.</p>
        : <p>{item.description || item.diseaseName || item.name}</p>}
      {uncertain && item.modelLabel && <p>Closest model match (uncertain): <strong>{item.modelLabel}</strong></p>}
      {uncertain && item.confidence !== null && <p>Model confidence: <strong>{(item.confidence * 100).toFixed(1)}%</strong> (50% required)</p>}
    </div>
  </dialog>;
}

export default function Dashboard() {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const notificationRef = useRef<HTMLDivElement>(null);

  const [user, setUser] = useState<User | null>(null);
  const [profileNameOverride, setProfileNameOverride] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [plants, setPlants] = useState<Plant[]>([]);
  const [analyses, setAnalyses] = useState<Analysis[]>([]);

  const [activeNav, setActiveNav] = useState("Dashboard");
  const [showProfile, setShowProfile] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [communityOpen,setCommunityOpen]=useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [openScanId, setOpenScanId] = useState<string | null>(null);
  const openScan = analyses.find(item => item.id === openScanId);
  const [showAllHistory, setShowAllHistory] = useState(false);
  const [scanNotifications, setScanNotifications] = useState(true);
  const [careNotifications, setCareNotifications] = useState(false);

  const [tipIndex, setTipIndex] = useState(0);
  const [selectedPlant, setSelectedPlant] = useState<string | null>(null);

  const [message, setMessage] = useState("");
  const [gardenOpen, setGardenOpen] = useState(false);
const [scanPlantId, setScanPlantId] = useState<string | null>(null);

const diaryPlant = plants.find(p => p.id === selectedPlant) ?? null;
const scanPlant = plants.find(p => p.id === scanPlantId) ?? null;
  const [messageType, setMessageType] = useState<MessageType>("success");


  function showMessage(text: string, type: MessageType = "success") {
    setMessage(text);
    setMessageType(type);
  }

  // Authentication
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);

      if (!currentUser) {
        navigate("/login", { replace: true });
      }
    });

    return unsubscribe;
  }, [navigate]);

  // User's real garden data
  useEffect(() => {
    if (!user) return;

    let active = true;
    getDoc(doc(db, "users", user.uid, "settings", "preferences"))
      .then(snapshot => {
        if (!active || !snapshot.exists()) return;
        const preferences = snapshot.data();
        setScanNotifications(preferences.scanUpdates !== false);
        setCareNotifications(preferences.careReminders === true);
        document.documentElement.dataset.theme = preferences.theme === "dark" ? "dark" : "light";
        document.documentElement.dataset.dateLocale = preferences.language === "Hindi" ? "hi-IN" : "en-IN";
      })
      .catch(error => console.error("Settings preference load:", error));
    return () => { active = false; };
  }, [user]);

  useEffect(() => {
    if (!user) return;

    const plantsQuery = query(
      collection(db, "users", user.uid, "plants"),
      orderBy("createdAt", "desc"),
    );

    const unsubscribe = onSnapshot(
      plantsQuery,
      (snapshot) => {
        const records: Plant[] = snapshot.docs.map((document) => {
          const data = document.data();

          return {
            id: document.id,
            name: asString(data.name) || "Unnamed plant",
            crop: asString(data.crop) || (
  ["patato", "potato"].includes(asString(data.name).trim().toLowerCase())
    ? "Potato"
    : asString(data.name) || "Plant"
),
            imageUrl: asString(data.imageUrl) || asString(data.image),
          };
        });

        setPlants(records);
      },
      (error) => {
        console.error("Garden listener:", error);
        showMessage("Unable to load your garden. Check Firestore rules.", "error");
      },
    );

    return unsubscribe;
  }, [user]);

  // User's real analysis data
  useEffect(() => {
    if (!user) return;

    const analysesQuery = query(
      collection(db, "users", user.uid, "analyses"),
      orderBy("createdAt", "desc"),
    );

    const unsubscribe = onSnapshot(
      analysesQuery,
      (snapshot) => {
        const records: Analysis[] = snapshot.docs.map((document) => {
          const data = document.data();

          return {
            id: document.id,
            plantId: asString(data.plantId),
            name: asString(data.name) || "Plant image",
            status: asString(data.status) || "Pending",
            confidence: typeof data.confidence === "number" && data.confidence >= 0 && data.confidence <= 1 ? data.confidence : null,
            modelLabel: asString(data.modelLabel),
            demo: /temporary model/i.test([data.detail, data.description, data.message].join(" ")),
            diseaseName:
              asString(data.diseaseName) ||
              asString(data.prediction) ||
              asString(data.disease),
            description:
              asString(data.description) ||
              asString(data.detail) ||
              asString(data.message),
            photos: Array.isArray(data.photos)
              ? data.photos.map(photo => asString(photo?.imageUrl)).filter(Boolean)
              : [],
            careSuggestions: asSuggestions(
              data.careSuggestions ??
                data.recommendations ??
                data.treatment,
            ),
            imageUrl: asString(data.imageUrl),
            createdAt: asDate(data.createdAt),
          };
        });

        setAnalyses(records);
      },
      (error) => {
        console.error("Analysis listener:", error);
        showMessage("Unable to load analysis history. Check Firestore rules.", "error");
      },
    );

    return unsubscribe;
  }, [user]);

  // Close profile and notification menus when clicking outside
  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      const target = event.target as Node;

      if (profileRef.current && !profileRef.current.contains(target)) {
        setShowProfile(false);
      }

      if (
        notificationRef.current &&
        !notificationRef.current.contains(target)
      ) {
        setShowNotifications(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, []);

  const displayName = profileNameOverride ?? (user ? getDisplayName(user) : "My Account");
  const firstName = displayName.split(/\s+/)[0];
  const selectedGardenPlant = plants.find((plant) => plant.id === selectedPlant) ?? null;
  const selectedPlantTip = selectedGardenPlant
    ? matchPlants(selectedGardenPlant.crop, true)[0]?.care
    : null;

  const completedAnalyses = useMemo(
    () => analyses.filter(isCompleted),
    [analyses],
  );

  const diseaseCount = useMemo(
    () => analyses.filter(isDiseased).length,
    [analyses],
  );

  const pendingCount = useMemo(
    () => analyses.filter(isPending).length,
    [analyses],
  );

  const healthyCount = useMemo(
    () => analyses.filter(isHealthy).length,
    [analyses],
  );



  function goToSection(label: string, target: string) {
    setActiveNav(label);

    if (label === "Analyze Plant") {
      document.getElementById(target)?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });

      fileInputRef.current?.click();
      return;
    }

    if (label === "Settings") {
      setSettingsOpen(true);
      return;
    }

    if (label === "Community") {
      setCommunityOpen(true);
      return;
    }

    if (label === "History") {
      setShowAllHistory(true);
    } else {
      setShowAllHistory(false);
    }

    document.getElementById(target)?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

function addPlant() {
  setSelectedPlant(null);
  setGardenOpen(true);
}

async function saveGardenPlant(crop: string, name: string) {
  if (!user) throw new Error("Please sign in again.");

  const duplicate = plants.some(
    p => p.name.trim().toLowerCase() === name.trim().toLowerCase()
  );
  if (duplicate) {
    throw new Error("This name is already in your garden. Try a different nickname.");
  }

  await addDoc(collection(db, "users", user.uid, "plants"), {
    name,
    crop,
    createdAt: serverTimestamp(),
  });

  showMessage(`${name} added to your garden.`);
}

  async function handleLogout() {
    try {
      await signOut(auth);
      navigate("/login", { replace: true });
    } catch (error) {
      console.error("Logout:", error);
      showMessage("Unable to sign out. Please try again.", "error");
    }
  }

  if (!authReady || !user) {
    return (
      <div className="ll-dashboard-loading">
        <span>🌿</span>
        <p>Loading your LeafLens garden...</p>
      </div>
    );
  }



  return (
    <div className="ll-dashboard" id="dashboard-home">
      {/* Sidebar */}
      <aside className="ll-sidebar">
        <div className="ll-brand">
          <Logo className="ll-brand-logo" />
        </div>

        <nav className="ll-navigation" aria-label="Main navigation">
          {navigation.map((item) => (
            <button
              key={item.label}
              type="button"
              className={`ll-nav-item ${
                activeNav === item.label ? "active" : ""
              } ${item.divider ? "with-divider" : ""}`}
              onClick={() => goToSection(item.label, item.target)}
            >
              <span className="ll-nav-icon">{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="ll-sidebar-note">
          <span className="ll-note-sprout">♧</span>
          <p>Healthy Plants</p>
          <p>Healthier Harvests</p>
          <span className="ll-note-line" />
        </div>
      </aside>

      {/* Main area */}
      <main className="ll-main">
        {/* Top bar */}
        <header className="ll-topbar">
          <div className="ll-topbar-spacer" />

          <div className="ll-user-area">
            <div className="ll-notification-wrap" ref={notificationRef}>
              <button
                type="button"
                className="ll-notification"
                aria-label="Notifications"
                aria-expanded={showNotifications}
                onClick={() => {
                  setShowNotifications((value) => !value);
                  setShowProfile(false);
                }}
              >
                <Icon name="bell" size={23} />
                {scanNotifications && pendingCount > 0 && <span className="ll-notification-dot" />}
              </button>

              {showNotifications && (
                <div className="ll-dropdown ll-notification-dropdown">
                  <strong>Notifications</strong>
                  {scanNotifications && pendingCount > 0 && <p>{pendingCount} {pendingCount === 1 ? "scan is" : "scans are"} saved and waiting for the model.</p>}
                  {careNotifications && <p><strong>Care reminder</strong> · {selectedPlantTip || careTips[tipIndex]}</p>}
                  {(!scanNotifications || pendingCount === 0) && !careNotifications && <p>No in-app notifications right now.</p>}
                </div>
              )}
            </div>

            <div className="ll-profile-wrap" ref={profileRef}>
              <button
                type="button"
                className="ll-user"
                aria-label="Open profile menu"
                aria-expanded={showProfile}
                onClick={() => {
                  setShowProfile((value) => !value);
                  setShowNotifications(false);
                }}
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt=""
                    referrerPolicy="no-referrer"
                    onError={(event) => {
                      event.currentTarget.style.display = "none";
                    }}
                  />
                ) : (
                  <span className="ll-avatar-fallback">
                    {getInitials(displayName)}
                  </span>
                )}

                <strong>{displayName}</strong>

                <span className="ll-profile-chevron">
                  <Icon name="chevron" size={17} />
                </span>
              </button>

              {showProfile && (
                <div className="ll-dropdown ll-profile-dropdown">
                  <div className="ll-profile-identity">
                    <strong>{displayName}</strong>
                    <span>LeafLens account</span>
                  </div>

                  <button
                    type="button"
                    className="ll-logout-button"
                    onClick={handleLogout}
                  >
                    Logout
                    <Icon name="arrow" size={17} />
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Feedback message */}
        {message && (
          <div
            role="status"
            className={`ll-message ${
              messageType === "error"
                ? "ll-message-error"
                : "ll-message-success"
            }`}
          >
            <span>{message}</span>
            <button
              type="button"
              aria-label="Dismiss message"
              onClick={() => setMessage("")}
            >
              <Icon name="close" size={17} />
            </button>
          </div>
        )}

        {/* Botanical welcome banner */}
        <section className="ll-welcome">
          <div className="ll-welcome-content">
            <p className="ll-eyebrow">YOUR PERSONAL PLANT HEALTH JOURNAL</p>
            <h1>
              Welcome back, {firstName}! <span>🌿</span>
            </h1>
            <p>Your personal plant health journal.</p>
          </div>
          <img
            className="ll-welcome-art-image"
            src={botanicalHeader}
            alt=""
            aria-hidden="true"
          />
        </section>

        <div className="ll-dashboard-grid">
          <div className="ll-center-column">
 
{/* NEW ANALYZE A LEAF SECTION */}
<LeafScan
  key={user.uid}
  uid={user.uid}
  picker={fileInputRef}
  plant={scanPlant}
  onSaved={setOpenScanId}
  onClearPlant={() => setScanPlantId(null)}
/>

{openScan && <ScanResult item={openScan} close={() => setOpenScanId(null)} />}
{gardenOpen && (
  <GardenPanel
    plant={diaryPlant}
    scans={
      diaryPlant
        ? analyses.filter((item) => item.plantId === diaryPlant.id)
        : []
    }
    onClose={() => setGardenOpen(false)}
    onAdd={saveGardenPlant}
    onScan={(plant) => {
      setScanPlantId(plant.id);
      setGardenOpen(false);

      requestAnimationFrame(() => {
        document.getElementById("analyze-section")?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      });
    }}
  />
)}

{/* EXISTING DASHBOARD CONTENT - KEEP EVERYTHING BELOW */}

            {/* Real statistics only */}
            <section className="ll-stats-grid">
              <StatCard
                icon="leaf"
                value={String(completedAnalyses.length)}
                label="Completed Analyses"
              />
              <StatCard
                icon="alert"
                value={String(diseaseCount)}
                label="Diseases Detected"
              />
              <StatCard
                icon="garden"
                value={String(plants.length)}
                label="Plants in Garden"
              />
            </section>

            {/* Recent analysis records */}
            <section className="ll-middle-grid">
              <div className="ll-panel ll-recent-panel" id="recent-section">
                <PanelHeading
                  title={showAllHistory ? "Scan History" : "Recent Analyses"}
                  action={showAllHistory ? "Recent only" : "Analyze Plant"}
                  onAction={
                    showAllHistory
                      ? () => setShowAllHistory(false)
                      : () => {
                          setActiveNav("Analyze Plant");
                          document.getElementById("analyze-section")?.scrollIntoView({
                            behavior: "smooth",
                            block: "center",
                          });
                          fileInputRef.current?.click();
                        }
                  }
                />

                <div className="ll-analysis-grid">
                  {analyses.length > 0 ? (
                    (showAllHistory ? analyses : analyses.slice(0, 4)).map((item) => (
                      <button className="ll-analysis-card" key={item.id} type="button" onClick={() => setOpenScanId(item.id)}>
                        <span className="ll-analysis-image">
                          {item.imageUrl || item.photos[0] ? <img src={item.imageUrl || item.photos[0]} alt="" /> : <Icon name="leaf" size={30} />}
                        </span>
                        <strong>{item.demo ? "Archived demo" : item.status}</strong>
                        <span>{item.demo ? item.name : item.diseaseName || item.name}</span>
                        <small>{formatDate(item.createdAt)}</small>
                        <span className="ll-result-link">View result →</span>
                      </button>
                    ))
                  ) : (
                    <EmptyState
                      title="No analyses yet"
                      description="Your uploaded plant analyses will appear here."
                    />
                  )}
                </div>
              </div>

              {/* Real health overview */}
              <div className="ll-panel ll-health-panel" id="health-section">
                <PanelHeading title="Plant Health Overview" />

                {completedAnalyses.length > 0 ? (
                  <div className="ll-health-content">
                    <div className="ll-health-summary">
                      <strong>{completedAnalyses.length}</strong>
                      <span>Completed analyses</span>
                    </div>

                    <div className="ll-health-breakdown">
                      <div>
                        <span className="ll-health-dot healthy" />
                        <span>Healthy</span>
                        <strong>{healthyCount}</strong>
                      </div>

                      <div>
                        <span className="ll-health-dot diseased" />
                        <span>Disease detected</span>
                        <strong>{diseaseCount}</strong>
                      </div>
                      <div><span>Inconclusive</span><strong>{analyses.filter(item => !item.demo && normaliseStatus(item.status) === "inconclusive").length}</strong></div>
                    </div>
                  </div>
                ) : (
                  <EmptyState
                    title="Insights are growing"
                    description="Analyze a leaf to see its health summary."
                  />
                )}
              </div>
            </section>

            {/* No fabricated trend or disease chart */}
            <section className="ll-bottom-grid">
              <div className="ll-panel ll-trend-panel" id="trend-section">
                <PanelHeading title="Scan Activity · Last 7 Days" />
                <div className="ll-report-bars">
                  {Array.from({ length: 7 }, (_, offset) => {
                    const day = new Date();
                    day.setHours(0, 0, 0, 0);
                    day.setDate(day.getDate() - (6 - offset));
                    const count = analyses.filter(item =>
                      item.createdAt?.toDateString() === day.toDateString()
                    ).length;
                    return (
                      <div className="ll-report-bar" key={day.toISOString()}>
                        <span title={count + " scans"} style={{ height: Math.max(6, count * 24) + "px" }} />
                        <small>{day.toLocaleDateString("en-IN", { weekday: "short" })}</small>
                        <small>{count}</small>
                      </div>
                    );
                  })}
                </div>
                <p className="ll-report-caption">Uploaded scans, based on your saved history. Disease trends appear when model results are available.</p>
              </div>

              <div className="ll-panel ll-common-panel">
                <PanelHeading title="Common Diseases Detected" />

                {analyses.filter(isDiseased).length > 0 ? (
                  <div className="ll-common-disease-list">
                    {analyses
                      .filter(isDiseased)
                      .slice(0, 4)
                      .map((item) => (
                        <div className="ll-common-disease-item" key={item.id}>
                          <span>{item.diseaseName || item.name}</span>
                          <small>{formatDate(item.createdAt)}</small>
                        </div>
                      ))}
                  </div>
                ) : (
                  <EmptyState
                    title="No disease records"
                    description="Detected conditions from your scans appear here."
                  />
                )}
              </div>
            </section>
          </div>

          {/* Right column */}
          <aside className="ll-right-column">
            <section className="ll-paper-card ll-care-card" id="care-section">
              <div className="ll-card-title">
                <span>✳</span>
                <h2>{selectedGardenPlant ? `Care tip · ${selectedGardenPlant.name}` : "Today’s Care Tip"}</h2>
              </div>

              <p>{selectedPlantTip || careTips[tipIndex]}</p>

              <button
                type="button"
                aria-label="Next care tip"
                className="ll-round-arrow"
                onClick={() =>
                  setTipIndex((index) => (index + 1) % careTips.length)
                }
              >
                <Icon name="arrow" size={20} />
              </button>

              <span className="ll-paper-leaf">♧</span>
            </section>

            <section className="ll-panel ll-garden-panel" id="garden-section">
              <PanelHeading
                title="My Garden"
                action="Add Plant"
                onAction={addPlant}
              />

              {plants.length > 0 ? (
                <div className="ll-garden-grid">
                  {plants.map((plant) => (
                    <button
                      type="button"
                      className="ll-garden-plant"
                      key={plant.id}
                      aria-pressed={selectedPlant === plant.id}
                      onClick={() => {
                        setSelectedPlant(plant.id);
                         setGardenOpen(true);
                      }}
                    >
                      {plant.imageUrl ? (
                        <img src={plant.imageUrl} alt={plant.name} />
                      ) : (
                        <span className="ll-garden-plant-placeholder">
                          <Icon name="leaf" size={28} />
                        </span>
                      )}
                      <span>{plant.name}</span>
                    </button>
                  ))}

                  <button
                    type="button"
                    className="ll-add-plant"
                    onClick={addPlant}
                  >
                    <Icon name="plus" size={24} />
                    <span>Add Plant</span>
                  </button>
                </div>
              ) : (
                <div className="ll-garden-empty">
                  <span className="ll-garden-empty-icon">
                    <Icon name="leaf" size={32} />
                  </span>
                  <h3>Your garden is waiting</h3>
                  <p>Add your first plant to start your personal garden.</p>
                  <button
                    type="button"
                    className="ll-outline-button"
                    onClick={addPlant}
                  >
                    <Icon name="plus" size={17} />
                    Add your first plant
                  </button>
                </div>
              )}
            </section>

            <section
              className="ll-paper-card ll-explore-card"
              id="community-section"
            >
              <div>
                <h2>Explore &amp; Learn</h2>
                <p>
                  Guides, tips and helpful knowledge for healthier plants.
                </p>
                <button
                  type="button"
                  className="ll-outline-button"
                  onClick={() => {
                    setActiveNav("Plant Care");
                    document.getElementById("care-section")?.scrollIntoView({
                      behavior: "smooth",
                    });
                  }}
                >
                  Browse Care Tips
                  <Icon name="arrow" size={17} />
                </button>
              </div>
              <span className="ll-books-art">♧</span>
            </section>
          </aside>
        </div>
      </main>
      {communityOpen && <Community uid={user.uid} onClose={()=>setCommunityOpen(false)}/>}
      {settingsOpen && (
        <SettingsPanel
          user={user}
          onClose={() => setSettingsOpen(false)}
          onProfileUpdated={setProfileNameOverride}
          onPreferencesUpdated={preferences => {
            setScanNotifications(preferences.scanUpdates);
            setCareNotifications(preferences.careReminders);
          }}
          onDeleted={() => navigate("/login", { replace: true })}
        />
      )}
    </div>
  );
}

function StatCard({
  icon,
  value,
  label,
}: {
  icon: string;
  value: string;
  label: string;
}) {
  return (
    <article className="ll-stat-card">
      <div className={`ll-stat-icon ${icon}`}>
        {icon === "alert" ? "!" : icon === "garden" ? "♧" : "♧"}
      </div>
      <div className="ll-stat-info">
        <strong>{value}</strong>
        <span>{label}</span>
      </div>
    </article>
  );
}

function PanelHeading({
  title,
  action,
  onAction,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <div className="ll-panel-heading">
      <h2>{title}</h2>
      {action && (
        <button
          type="button"
          className="ll-text-action"
          onClick={onAction}
        >
          {action}
          <Icon name="arrow" size={15} />
        </button>
      )}
    </div>
  );
}

function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="ll-empty-state">
      <span className="ll-empty-state-icon">♧</span>
      <strong>{title}</strong>
      <p>{description}</p>
    </div>
  );
}
