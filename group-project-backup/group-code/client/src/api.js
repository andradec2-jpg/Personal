
const token = () => localStorage.getItem("token");

export async function api(path, { method = "GET", body } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);

  let res;
  try {
    res = await fetch(path, {
      method,
      headers: {
        Authorization: `Bearer ${token()}`,
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch (err) {
    throw new Error(err.name === "Abort Error"
      ? `The server didn't answer (${method} ${path}).`
      : "Can't reach the server.");
  } finally {
    clearTimeout(timer);
  }

  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));

  if (!res.ok) throw new Error(data.msg ?? data.message ?? data.error ?? `Request failed (${res.status})`);
  return data;
}

// user
export const getMe = () => api("/user/me").then(d => d.user);
export const editMe = fields => api("/user/me/edit", { method: "PATCH", body: fields });
export const changeCredentials = body => api("/user/me/change-credentials", { method: "PATCH", body });
export const deleteMe = (email, password) => api("/user/me/delete", { method: "DELETE", body: { email, password } });

export const searchUsers = q => api(`/user/search?${new URLSearchParams({ username: q })}`).then(d => d.users ?? []);
export const getInvitedEvents = () => api("/user/me/schedule/all").then(d => d.events ?? []);


// group
export const getGroup = id => api(`/group/${id}`);
export const createGroup = (name, description = "") => api("/group/create", { method: "POST", body: { name, description } });
export const joinGroup = id => api(`/group/${id}/join`, { method: "POST" });
export const leaveGroup = id => api(`/group/${id}/leave`, { method: "POST" });
export const addMembers = (id, userIds) => api(`/group/${id}/members`, { method: "POST", body: { userIds } });
export const editGroup = (id, fields) => api(`/group/${id}/edit`, { method: "PATCH", body: fields });
export const deleteGroup = id => api(`/group/${id}/delete`, { method: "DELETE" });

// Events
const eventBase = cal =>
  `/${cal.kind}/${cal.ownerId}/schedule/${cal.scheduleId}/event`;



export const listEvents = cal =>
  api(`/${cal.kind}/${cal.ownerId}/schedule/all`).then((d) => {
    const sched = d.schedules?.[0];
    let events = sched.events ?? [];
    if (events) events = events.map(e => ({...e, color: sched.color}));
    return events; });
export const createEvent = (cal, body) => api(`${eventBase(cal)}/create`, { method: "POST", body });
export const editEvent = (cal, id, body) => api(`${eventBase(cal)}/${id}/edit`, { method: "PATCH", body });
export const deleteEvent = (cal, id) => api(`${eventBase(cal)}/${id}/delete`, { method: "DELETE" });

// schedules
export const editSchedule = (scheduleId, ownerId, type = true, fields) => api(`${type ? "user" : "group"}/${ownerId}/schedule/${scheduleId}/edit`, { method: "PATCH", body: { args: fields } }); // true uses user path

//availability 
export const getAvailability = (groupId, start, end) =>
  api(`/group/${groupId}/availability?${new URLSearchParams({
    start: new Date(start).toISOString(),
    end: new Date(end).toISOString(),
  })}`);
