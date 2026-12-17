import { useState, useEffect } from "react";
import { FaUserCircle } from "react-icons/fa";
import "./addEventModal.css";
import { createPortal } from "react-dom";



// True if two time ranges overlap
const overlaps = (aStart, aEnd, bStart, bEnd) =>
  new Date(aStart) < new Date(bEnd) && new Date(aEnd) > new Date(bStart);

const formatTime = (d) =>
  new Date(d).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

const localDay = (d) => new Date(d).toLocaleDateString("en-CA");
const localHM = (d) => new Date(d).toTimeString().slice(0, 5);

// people: [{ id, username }]

export default function AddEventModal({ date, people, events, event, error, searchPeople, onSave, onDelete, onClose }) {

  const editing = !!event;
  const [title, setTitle] =useState(event?.title ?? "");
  const [day, setDay] = useState(event ? localDay(event.start) : date || "");
  const [startTime, setStartTime] = useState(event ? localHM(event.start) : "09:00");
  const [endTime, setEndTime] = useState(event ? localHM(event.end) : "10:00");
  const [description, setDescription] = useState(event?.description ?? "");
  const [search, setSearch]= useState("");

  const [invited, setInvited] = useState(
    (event?.attendeeIds ?? []).map((id) => people.find((p) => p.id === id) ?? { id, username: "Unknown" })
  );
  const [saving, setSaving] =useState(false);
  const [remote, setRemote] = useState([]);

   useEffect(() => {
    const q = search.trim();
    if (!searchPeople || !q) { setRemote([]); return; }
    const t = setTimeout(() => {
      searchPeople(q)
        .then((users) => setRemote(users.map((u) => ({ id: String(u._id), username: u.username }))))
        .catch(() => setRemote([]));
    }, 250);
    return () => clearTimeout(t);
  }, [search, searchPeople]);

  const start = new Date(`${day}T${startTime}`);
  const end = new Date(`${day}T${endTime}`);
  const timeValid = day && startTime < endTime;

  const conflictFor = (person) =>
    timeValid &&
    events.find(
      (e) =>
        e.id !== event?.id && (e.busyUserId === person.id || e.attendeeIds?.includes(person.id)) &&
        overlaps(start, end, e.start, e.end)
    );

  const invitedIds = invited.map((p) => p.id);
  const pool = [...people, ...remote.filter((r) => !people.some((p) => p.id === r.id))];
  const matches = search.trim()
    ? pool.filter(
        (p) => p.username.toLowerCase().includes(search.trim().toLowerCase())
         && !invitedIds.includes(p.id)
      )
    : [];

  const addPerson = (person) => {
    setInvited([...invited, person]);
    setSearch("");
  };
  const removePerson = (id) => setInvited(invited.filter((p) => p.id !== id));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) return alert("Event needs a name");
    if (!timeValid) return alert("End time has to be after start time");
    setSaving(true);
    await onSave({
      title: title.trim(),
      start: start.getTime(), // backend wants ms numbers
      end: end.getTime(),
      description: description.trim(),
      attendeeIds: invitedIds,
    });
    setSaving(false);
  };

  const ConflictTag = ({ person }) => {
    const c = conflictFor(person);
    return c ? (
      <span className="conflict-tag busy" style={{ marginLeft: 8 }}>
        Busy {formatTime(c.start)}–{formatTime(c.end)}
      </span>
    ) : (
      <span className="conflict-tag free" style={{ marginLeft: 8 }}>Free</span>
    );
  };

  return createPortal(
    <div className="modal-overlay" onClick={onClose}>
      <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={handleSubmit}>
        <div className="modal-head">
          <h3>{editing ? "Edit event" : "New event"}</h3>
          <button type="button" className="modal-close" onClick={onClose}>×</button>
        </div>

        <label htmlFor="event-title">Event name</label>
        <input id="event-title" value={title} onChange={(e) => setTitle(e.target.value)}
          placeholder="Team meeting" autoFocus />

        <label htmlFor="event-date">Date</label>
        <input id="event-date" type="date" value={day} onChange={(e) => setDay(e.target.value)} />

        <div className="time-row">
          <div>
            <label htmlFor="event-start">Start</label>
            <input id="event-start" type="time" value={startTime}
              onChange={(e) => setStartTime(e.target.value)} />
          </div>
          <div>
            <label htmlFor="event-end">End</label>
            <input id="event-end" type="time" value={endTime}
              onChange={(e) => setEndTime(e.target.value)} />
          </div>
        </div>

        <label htmlFor="event-desc">Description</label>
        <textarea id="event-desc" rows={3} value={description}
          onChange={(e) => setDescription(e.target.value)} placeholder="What's this for?" />

        <label htmlFor="event-people">Add people</label>
        <input id="event-people" value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name" autoComplete="off" />

        {matches.length > 0 && (
          <ul className="search-results">
            {matches.map((p) => (
              <li key={p.id} onClick={() => addPerson(p)}>
                <FaUserCircle size={20} />
                <span>{p.username}</span>
                <ConflictTag person={p} />
              </li>
            ))}
          </ul>
        )}
        {search.trim() && matches.length === 0 && 
        <p className="muted">No matches</p>
        }

        {invited.length > 0 && (
          <ul className="invited-list">

            {invited.map((p) => (

              <li key={p.id}>
                <FaUserCircle size={20} />
                <span>{p.username}</span>
                <ConflictTag person={p} />
                <button type="button" onClick={() => removePerson(p.id)}> x </button>
              </li>
              
            ))}
          </ul>
        )}

        {error && (
          <p style={{ color: "#b42318", background: "#fef3f2", padding: "8px 10px", borderRadius: 6, margin: "8px 0" }}>
            {error}
          </p>
        )}


        <div className="modal-actions">
          <button type="submit" className="primary" disabled={saving}>
            {saving ? "Saving…" : editing ? "Save changes" : "Save event"}
          </button>
          <button type="button" onClick={onClose}>Cancel</button>

          {editing && (

            <button type="button" className="danger" onClick={onDelete} style={{ marginLeft: "auto" }}>
              Delete
            </button>

          )}
        </div>
      </form>
    </div>,
    document.body
  );
}