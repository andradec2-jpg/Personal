
import { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { FaUserCircle } from "react-icons/fa";
import { io } from "socket.io-client";
import "./calendarHome.css";
import AddEventModal from "./addEventModal";
import {
  getMe, getGroup, createGroup, joinGroup, leaveGroup, editGroup, deleteGroup,
  searchUsers, addMembers, getInvitedEvents,
  listEvents, createEvent, editEvent, deleteEvent, getAvailability, editSchedule
} from "../api";

// FullCalendar v7: npm install @fullcalendar/react@7 temporal-polyfill -w client
import FullCalendar from "@fullcalendar/react";
import themePlugin from "@fullcalendar/react/themes/classic";
import dayGridPlugin from "@fullcalendar/react/daygrid";
import timeGridPlugin from "@fullcalendar/react/timegrid";
import interactionPlugin from "@fullcalendar/react/interaction";
import "@fullcalendar/react/skeleton.css";
import "@fullcalendar/react/themes/classic/theme.css";
import "@fullcalendar/react/themes/classic/palette.css";



const DAY = 24 * 60 * 60 * 1000;
const formatTime = (d) => new Date(d).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
const localDay = (d) => new Date(d).toLocaleDateString("en-CA"); // YYYY-MM-DD in local time

// first guess at the visible range, replaced by FullCalendar's datesSet
const defaultRange = () => {
  const now = new Date();
  const first = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  return { start: first - 7 * DAY, end: first + 42 * DAY };
};

export default function CalendarHome() {
  const navigate = useNavigate();

  const [me, setMe] = useState(null);
  const [groups, setGroups] = useState([]);
  const [events, setEvents] = useState([]);
  const [busyBlocks, setBusyBlocks] = useState([]);
  const [range, setRange] = useState(defaultRange);
  const [error, setError] = useState("");

  const [currentCalendarId, setCurrentCalendarId] = useState("personal");
  const [filter, setFilter] = useState("all");
  const [selectedDate, setSelectedDate] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [peopleSearch, setPeopleSearch] = useState("");

  const [showAddEvent, setShowAddEvent] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);

  const [showNewCal, setShowNewCal] = useState(false);
  const [newCalName, setNewCalName] = useState("");
  const [showJoin, setShowJoin] = useState(false);
  const [joinId, setJoinId] = useState("");
  const [editingGroup, setEditingGroup] = useState(false);
  const [groupForm, setGroupForm] = useState({ name: "", description: "" });
  const [memberQuery, setMemberQuery] = useState("");
  const [memberResults, setMemberResults] = useState([]);
  const [showBusy, setShowBusy] = useState(true);
  const username = me?.username ?? localStorage.getItem("username");

  // ---------- calendars ----------
  const calendarList = useMemo(() => {
    if (!me) return [{ id: "personal", name: "My Calendar" }];
    return [
      { id: "personal", name: "My Calendar", cal: { kind: "user", ownerId: me._id, scheduleId: me.schedules } },
      ...groups.map((g) => ({
        id: g._id, name: g.name, group: g,
        cal: { kind: "group", ownerId: g._id, scheduleId: g.schedules },
      })),
    ];
  }, [me, groups]);

  const currentCalendar = calendarList.find((c) => c.id === currentCalendarId) ?? calendarList[0];
  const currentGroup = currentCalendar.group ?? null;
  const isOwner = currentGroup && me && String(currentGroup.owner?._id ?? currentGroup.owner) === String(me._id);

  // id -> username for everyone we know about
  const names = useMemo(() => {
    const map = {};
    if (me) map[me._id] = me.username;
    groups.forEach((g) => g.members?.forEach((m) => (map[m._id] = m.username)));
    return map;
  }, [me, groups]);
  const nameOf = (id) => names[id] ?? "Unknown";

  // ---------- loading ----------
  const loadAll = useCallback(async () => {
    try {
      setError("");
      const user = await getMe();
      const loadedGroups = (
        await Promise.all((user.groups ?? []).map((id) => getGroup(id).catch(() => null)))
      ).filter(Boolean);

      setMe(user);
      setGroups(loadedGroups);
      localStorage.setItem("username", user.username);

      const cals = [
        { id: "personal", type: "mine", cal: { kind: "user", ownerId: user._id, scheduleId: user.schedules } },
        ...loadedGroups.map((g) => ({
          id: g._id, type: "group", cal: { kind: "group", ownerId: g._id, scheduleId: g.schedules },
        })),
      ];

      // Until the list-events route exists, a failed list keeps whatever that
      // calendar already shows (events added this session) instead of wiping it.
      const lists = await Promise.all(
        cals.map((c) =>
          listEvents(c.cal)
            .then((list) => ({ id: c.id, events: list.map((e) => toCalEvent(e, c.id, c.type)) }))
            .catch((err) => {
              console.warn(`Couldn't list events for ${c.id}:`, err.message);
              return { id: c.id, events: null };
            })
        )
      );
      // events other people invited me to (AC7), skipping ones already loaded
      const invited = await getInvitedEvents().catch(() => []);

      setEvents((prev) => {
        const own = lists.flatMap((l) => l.events ?? prev.filter((e) => e.calendarId === l.id));
        const ids = new Set(own.map((e) => e.id));
        const extra = invited
          .filter((e) => !ids.has(String(e._id)))
          .map((e) => ({ ...toCalEvent(e, "invited", "group"), readOnly: true }));
        return [...own, ...extra];
      });
    } catch (err) {
      setError(err.message);
      if (/token|auth/i.test(err.message)) navigate("/login");
    }
  }, [navigate]);

  useEffect(() => { loadAll(); }, [loadAll]);

  // member busy blocks for the group calendar (AC8: busy only, no titles)
  useEffect(() => {
    if (!currentGroup) { setBusyBlocks([]); return; }
    let cancelled = false;
    getAvailability(currentGroup._id, range.start, range.end)
      .then((data) => {
        if (cancelled) return;
        const blocks = (data.users ?? []).flatMap(({ user, busy }) =>
          (busy ?? []).map((b, i) => ({
            id: `busy-${user.id}-${i}`,
            title: `${user.username} busy`,
            start: b.start,
            end: b.end,
            color: b.color,
            calendarId: currentGroup._id,
            type: "group",
            busyOnly: true,
            busyUserId: String(user.id),
            className: "busy-block",
            editable: false,
          }))
        );
        setBusyBlocks(blocks);
      })
      .catch((err) => !cancelled && setError(`Member schedules: ${err.message}`));
    return () => { cancelled = true; };
  }, [currentGroup, range, events]);

  // live updates: any server ping reloads the data
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;
    const socket = io({ auth: { token } });
    socket.on("connect", () => console.log("Live updates connected"));
    socket.on("connect_error", (err) => console.warn("Socket error:", err.message));
    socket.on("auth:expired", () => {
      localStorage.removeItem("token");
      localStorage.removeItem("username");
      navigate("/login");
    });
    socket.onAny((event) => { if (event !== "auth:expired") loadAll(); });
    return () => socket.disconnect();
  }, [navigate, loadAll]);

  // owner's "add member" search, waits 250ms after typing stops
  useEffect(() => {
    const q = memberQuery.trim();
    if (!q || !currentGroup) { setMemberResults([]); return; }
    const t = setTimeout(() => {
      searchUsers(q)
        .then((users) => {
          const ids = currentGroup.members.map((m) => String(m._id));
          setMemberResults(users.filter((u) => !ids.includes(String(u._id))));
        })
        .catch((err) => setError(err.message));
    }, 250);
    return () => clearTimeout(t);
  }, [memberQuery, currentGroup]);

  function toCalEvent(e, calendarId, type) {
    return {
      id: e._id,
      title: e.title,
      start: e.span?.start,
      end: e.span?.end,
      allDay: !!e.span?.allDay,
      description: e.description ?? "",
      calendarId,
      type,
      color: e.color ?? "#0e84f9", // default blue
      creatorId: String(e.creator?._id ?? e.creator ?? ""),
      creatorName: e.creator?.username,
      attendeeIds: (e.attendees ?? []).map(String),
    };
  }

  // ---------- what's shown ----------
    const visibleEvents = [...events, ...(showBusy ? busyBlocks : [])]
    .filter((e) => currentCalendarId === "personal" ? !e.busyOnly : e.calendarId === currentCalendarId)
    .filter((e) => filter === "all" || e.type === filter)
    .map((e) => ({
      ...e,
      invited: e.attendeeIds?.map(nameOf) ?? [],
      createdBy: e.creatorName ?? nameOf(e.creatorId),
      className: e.readOnly ? "invited-event" : e.className,
    }));

  const dayEvents = selectedDate ? visibleEvents.filter((e) => localDay(e.start) === selectedDate) : [];

  // people for the side panel and the attendee search
  const members = currentGroup?.members ?? [];
  const allPeople = currentGroup
    ? members.filter((m) => m._id !== me?._id).map((m) => ({ id: m._id, username: m.username }))
    : Object.entries(names).filter(([id]) => id !== me?._id).map(([id, u]) => ({ id, username: u }));

  const inviteCounts = {};
  visibleEvents.forEach((e) => e.invited.forEach((n) => (inviteCounts[n] = (inviteCounts[n] || 0) + 1)));
  const q = peopleSearch.trim().toLowerCase();
  const commonPeople = Object.entries(inviteCounts)
    .sort((a, b) => b[1] - a[1])
    .filter(([n]) => n.toLowerCase().includes(q));
  const memberMatches = members.filter((m) => m.username.toLowerCase().includes(q));

  // ---------- handlers ----------
  const run = async (fn) => {
    try { setError(""); await fn(); } catch (err) { setError(err.message); }
  };

  const handleDateClick = (info) => setSelectedDate(info.dateStr.slice(0, 10));

  const openEdit = (ev) => {
    if (!ev || ev.busyOnly || ev.readOnly) return; // only the creator's calendar can edit
    setEditingEvent(ev);
    setShowAddEvent(true);
  };

  const handleEventClick = (info) => {
    setSelectedDate(localDay(info.event.start));
    openEdit(events.find((e) => e.id === info.event.id));
  };

  const closeModal = () => { setShowAddEvent(false); setEditingEvent(null); setError(""); };

  const switchCalendar = (id) => {
    setCurrentCalendarId(id);
    setFilter("all");
    setSelectedDate(null);
    setMenuOpen(false);
    setEditingGroup(false);
  };

  // data from the modal: { title, start (ms), end (ms), description, attendeeIds }
  const handleSaveEvent = (data) => run(async () => {
    if (editingEvent) {
      const cal = calendarList.find((c) => c.id === editingEvent.calendarId)?.cal;
      const before = editingEvent.attendeeIds ?? [];
      const { event: saved } = await editEvent(cal, editingEvent.id, {
        title: data.title,
        start: data.start,
        end: data.end,
        description: data.description,
        addAttendees: data.attendeeIds.filter((id) => !before.includes(id)),
        remAttendees: before.filter((id) => !data.attendeeIds.includes(id)),
      });
      // swap in the server's copy so the calendar updates without a reload
      setEvents((prev) => prev.map((e) =>
        e.id === editingEvent.id ? toCalEvent(saved, editingEvent.calendarId, editingEvent.type) : e));
    } else {
      const { event: created } = await createEvent(currentCalendar.cal, {
        title: data.title,
        start: data.start,
        end: data.end,
        description: data.description,
        attendees: data.attendeeIds,
      });
      const type = currentCalendarId === "personal" ? "mine" : "group";
      setEvents((prev) => [...prev, toCalEvent(created, currentCalendarId, type)]);
    }
    setSelectedDate(localDay(data.start));
    closeModal();
  });

  const handleDeleteEvent = () => run(async () => {
    if (!editingEvent || !window.confirm(`Delete "${editingEvent.title}"?`)) return;
    const cal = calendarList.find((c) => c.id === editingEvent.calendarId)?.cal;
    await deleteEvent(cal, editingEvent.id);
    setEvents((prev) => prev.filter((e) => e.id !== editingEvent.id));
    closeModal();
  });

  const handleCreateCalendar = (e) => run(async () => {
    e.preventDefault();
    if (!newCalName.trim()) return;
    const { group } = await createGroup(newCalName.trim());
    setNewCalName("");
    setShowNewCal(false);
    await loadAll();
    switchCalendar(group._id);
  });

  const handleJoin = (e) => run(async () => {
    e.preventDefault();
    if (!joinId.trim()) return;
    await joinGroup(joinId.trim());
    const id = joinId.trim();
    setJoinId("");
    setShowJoin(false);
    await loadAll();
    switchCalendar(id);
  });

  const startEditGroup = () => {
    setGroupForm({ name: currentGroup.name, description: currentGroup.description ?? "" });
    setEditingGroup(true);
  };

  const handleSaveGroup = (e) => run(async () => {
    e.preventDefault();
    if (!groupForm.name.trim()) return setError("Group name is required");
    await editGroup(currentGroup._id, { name: groupForm.name.trim(), description: groupForm.description.trim() });
    setEditingGroup(false);
    await loadAll();
  });

  const handleDeleteGroup = () => run(async () => {
    if (!window.confirm(`Delete "${currentGroup.name}" for everyone? This can't be undone.`)) return;
    await deleteGroup(currentGroup._id);
    switchCalendar("personal");
    await loadAll();
  });

  const handleLeaveGroup = () => run(async () => {
    if (!window.confirm(`Leave "${currentGroup.name}"?`)) return;
    await leaveGroup(currentGroup._id);
    switchCalendar("personal");
    await loadAll();
  });

  const handleAddMember = (user) => run(async () => {
    await addMembers(currentGroup._id, [user._id]);
    setMemberQuery("");
    setMemberResults([]);
    await loadAll();
  });

  const copyGroupId = () => navigator.clipboard?.writeText(currentGroup._id);

  const handleSignOut = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("username");
    navigate("/login");
  };

  const handleColorChange = (color) => run(async () => {
    console.log(groups);
    console.log(currentCalendar);
    const type = currentCalendar.cal.kind === "user" ? true : currentCalendar.cal.kind === "group" ? false : null;
    if (type===null) return;

    await editSchedule(currentCalendar.cal.scheduleId, currentCalendar.cal.ownerId, type, { color: color });

  });

  // ---------- render ----------
  return (
    <div className="cal-page">
      <div className="cal-topbar">
        <button className="user-btn" onClick={() => setMenuOpen(!menuOpen)}>
          <FaUserCircle size={32} />
          <span>{username}</span>
        </button>

        <div className="filters topbar-right">
        {!currentGroup ? (
          ["all", "mine", "group"].map((f) => (
          <button key={f} className={filter === f ? "filter-btn active" : "filter-btn"}
          onClick={() => setFilter(f)}>
          {f === "all" ? "All" : f === "mine" ? "Mine" : "Group"}
          </button>
        ))) : (
          <label className="filter-btn">
          <input type="checkbox" checked={showBusy}
          onChange={(e) => setShowBusy(e.target.checked)} />
          {" "}Show members' busy times
          </label>
        )}
        </div>

        {menuOpen && (
          <div className="user-dropdown">
            <p className="dropdown-label">Calendars</p>
            {calendarList.map((c) => (
              <button key={c.id} onClick={() => switchCalendar(c.id)}>
                {c.id === currentCalendarId ? "✓ " : ""}{c.name}
              </button>
            ))}

            {showNewCal ? (
              <form onSubmit={handleCreateCalendar}>
                <input autoFocus placeholder="Group name" value={newCalName}
                  onChange={(e) => setNewCalName(e.target.value)} />
                <button type="submit">Create</button>
              </form>
            ) : (
              <button onClick={() => setShowNewCal(true)}>+ New Group</button>
            )}

            {showJoin ? (
              <form onSubmit={handleJoin}>
                <input autoFocus placeholder="Paste group ID" value={joinId}
                  onChange={(e) => setJoinId(e.target.value)} />
                <button type="submit">Join</button>
              </form>
            ) : (
              <button onClick={() => setShowJoin(true)}>Join a group</button>
            )}

            <hr />
            <button onClick={() => navigate("/profile")}>Profile & account</button>
            <button onClick={handleSignOut}>Sign out</button>
          </div>
        )}
      </div>

      {error && (
        <div className="cal-error" onClick={() => setError("")}>
          {error} <span className="muted">(click to dismiss)</span>
        </div>
      )}

      <div className="cal-body">
        <main>
          <div className="cal-header">
            <h2>{currentCalendar.name}</h2>
            {/*<button className="filter-btn-add-event" onClick={() => setShowAddEvent(true)}>
            + Add Event
            </button>*/}
            <input
            type="color"
            value={currentCalendar.group?.schedules?.color ?? "#0e84f9"} // default blue
            onChange={(e) => handleColorChange(e.target.value)}
            title="Change schedule color"
            aria-label="Change schedule color"
            className="color-picker"
            />

            {currentGroup && (
              <div className="group-bar">
              {editingGroup ? (
                <form className="group-edit" onSubmit={handleSaveGroup}>
                <input value={groupForm.name} placeholder="Group name"
                onChange={(e) => setGroupForm({ ...groupForm, name: e.target.value })} />
                <input value={groupForm.description} placeholder="Description"
                onChange={(e) => setGroupForm({ ...groupForm, description: e.target.value })} />
                <button type="submit">Save</button>
                <button type="button" onClick={() => setEditingGroup(false)}>Cancel</button>
                </form>
              ) : (
                <>
                <div className="group-actions">
                <button onClick={copyGroupId} title="Share this so others can join">
                Copy group ID
                </button>
                {isOwner ? (
                  <>
                  <button onClick={startEditGroup}>Edit group</button>
                  <button className="danger" onClick={handleDeleteGroup}>Delete group</button>
                  </>
                ) : (
                  <button className="danger" onClick={handleLeaveGroup}>Leave group</button>
                )}
                </div>
                </>
              )}
              </div>
            )}
          </div>
          {currentGroup && currentGroup.description && (
            <p className="muted desc-margin">{currentGroup.description}</p>
          )}

          <FullCalendar
            plugins={[themePlugin, dayGridPlugin, timeGridPlugin, interactionPlugin]}
            initialView="dayGridMonth"
            headerToolbar={{
              left: "prev,next today",
              center: "title",
              right: "dayGridMonth,timeGridWeek,timeGridDay",
            }}
            eventDisplay="list-item"
            events={visibleEvents}
            dateClick={handleDateClick}
            eventClick={handleEventClick}
            datesSet={(info) => setRange((r) =>
              r.start === info.start.getTime() && r.end === info.end.getTime()
                ? r : { start: info.start.getTime(), end: info.end.getTime() })}
            dayCellClass={(info) =>
              info.date.toISOString().slice(0, 10) === selectedDate ? "selected-day" : ""}
            height="auto"
          />

          {selectedDate && (
            <section className="day-summary">
              <div className="summary-head">
                <h3>
                  {new Date(selectedDate + "T00:00").toLocaleDateString([], {
                    weekday: "long", month: "long", day: "numeric",
                  })}
                </h3>
                <button onClick={() => setShowAddEvent(true)}>+ Add event</button>
              </div>

              {dayEvents.length === 0 && <p>No events. Click "+ Add event" to create one.</p>}

              {dayEvents.map((e) => (
                <div key={e.id} className={e.busyOnly || e.readOnly ? "summary-event" : "summary-event clickable"}
                  onClick={() => openEdit(events.find((x) => x.id === e.id))}>
                  <strong>{e.title}</strong>
                  <p>{formatTime(e.start)} – {formatTime(e.end)}</p>
                  {e.busyOnly ? (
                    <p className="muted">Details are private</p>
                  ) : (
                    <>
                      {e.description && <p>{e.description}</p>}
                      <p>Created by: {e.createdBy}</p>
                      <p>Invited: {e.invited.length ? e.invited.join(", ") : "No one"}</p>
                      <p className="muted">
                        {e.readOnly ? "You're invited. Only the creator can edit this." : "Click to edit or delete"}
                      </p>
                    </>
                  )}
                </div>
              ))}
            </section>
          )}
        </main>

        <aside className="people-panel">
          <input className="people-search" type="search" value={peopleSearch}
            onChange={(e) => setPeopleSearch(e.target.value)} placeholder="Search people" />

          {currentGroup ? (
            <>
              <h3>Members ({members.length})</h3>
              {isOwner && (
                <div className="add-member">
                  <input type="search" value={memberQuery} placeholder="Add member by username"
                    onChange={(e) => setMemberQuery(e.target.value)} />
                  {memberResults.length > 0 && (
                    <ul className="add-member-results">
                      {memberResults.map((u) => (
                        <li key={u._id}>
                          <FaUserCircle size={20} />
                          <span>{u.username}</span>
                          <button onClick={() => handleAddMember(u)}>Add</button>
                        </li>
                      ))}
                    </ul>
                  )}
                  {memberQuery.trim() && memberResults.length === 0 && (
                    <p className="muted">No one to add</p>
                  )}
                </div>
              )}
              <ul>
                {memberMatches.map((m) => (
                  <li key={m._id}>
                    <FaUserCircle size={24} />
                    <span>{m.username}</span>
                    {String(currentGroup.owner?._id ?? currentGroup.owner) === m._id && (
                      <span className="muted">owner</span>
                    )}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <>
              <h3>Commonly invited</h3>
              {commonPeople.length === 0 && (
                <p className="muted">{peopleSearch ? "No matches" : "No one yet"}</p>
              )}
              <ul>
                {commonPeople.map(([n, count]) => (
                  <li key={n}>
                    <FaUserCircle size={24} />
                    <span>{n}</span>
                    <span className="muted">{count}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </aside>
      </div>

      {showAddEvent && (
        <AddEventModal
          date={selectedDate || new Date().toLocaleDateString("en-CA")}
          people={allPeople}
          events={[...events, ...busyBlocks]}
          event={editingEvent}
          error={error}
          searchPeople={currentGroup ? null : searchUsers}
          onSave={handleSaveEvent}
          onDelete={handleDeleteEvent}
          onClose={closeModal}
        />
      )}
    </div>
  );
}
