const DATE_PATTERN = /^(\\d{4})-(\\d{2})-(\\d{2})$/;
const TIME_PATTERN = /^([01]\\d|2[0-3]):[0-5]\\d$/;

export function isValidEventDate(value) {
  if (typeof value !== "string") return false;
  const match = DATE_PATTERN.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

export function isValidEventTime(value) {
  return typeof value === "string" && TIME_PATTERN.test(value);
}

export function getBookingLockIds(providerId, eventDate, eventTime, durationMinutes) {
  if (typeof providerId !== "string" || !providerId.trim() || providerId.includes("/")) throw new Error("INVALID_PROVIDER");
  if (!isValidEventDate(eventDate) || !isValidEventTime(eventTime)) throw new Error("INVALID_EVENT_TIME");
  if (!Number.isInteger(durationMinutes) || durationMinutes < 5 || durationMinutes > 720) throw new Error("INVALID_DURATION");
  const startMinute = Number(eventTime.slice(0, 2)) * 60 + Number(eventTime.slice(3, 5));
  const endMinute = startMinute + durationMinutes;
  if (endMinute > 1440) throw new Error("INVALID_EVENT_TIME");
  const count = Math.ceil(endMinute / 5) - Math.floor(startMinute / 5);
  return Array.from({ length: count }, (_, index) => {
    const minute = Math.floor(startMinute / 5) * 5 + index * 5;
    return providerId + "_" + eventDate + "_" + String(Math.floor(minute / 60)).padStart(2, "0") + "-" + String(minute % 60).padStart(2, "0");
  });
}

const TRANSITIONS = {
  customer: {
    new: ["cancelled"],
    pending: ["cancelled"],
  },
  provider: {
    new: ["pending", "accepted", "rejected"],
    pending: ["accepted", "rejected"],
    accepted: ["confirmed", "in_progress"],
    confirmed: ["in_progress"],
    in_progress: ["completed"],
  },
  admin: {
    new: ["pending", "accepted", "rejected", "cancelled"],
    pending: ["accepted", "rejected", "cancelled"],
    accepted: ["confirmed", "in_progress", "cancelled"],
    confirmed: ["in_progress", "cancelled"],
    in_progress: ["completed"],
  },
};

export function canTransitionOrderStatus(currentStatus, nextStatus, actor) {
  if (!Object.prototype.hasOwnProperty.call(TRANSITIONS, actor)) return false;
  const allowed = TRANSITIONS[actor][String(currentStatus || "")] || [];
  return allowed.includes(String(nextStatus || ""));
}

export function getOrderNextStatuses(currentStatus, actor) {
  return [...(TRANSITIONS[actor]?.[String(currentStatus || "")] || [])];
}
