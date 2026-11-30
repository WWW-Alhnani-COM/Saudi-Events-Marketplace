const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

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

export function isValidServiceOptions(options) {
  if (!Array.isArray(options) || options.length > 20) return false;
  const ids = new Set();
  for (const option of options) {
    if (!option || typeof option !== "object" || Array.isArray(option)) return false;
    const keys = Object.keys(option);
    if (keys.some((key) => !["id", "label", "type", "required", "choices", "min", "max"].includes(key))) return false;
    const id = option.id;
    const label = option.label;
    const type = option.type;
    if (typeof id !== "string" || !/^[a-zA-Z0-9_-]{1,64}$/.test(id) || ids.has(id)) return false;
    if (typeof label !== "string" || !label.trim() || label.trim().length > 80) return false;
    if (!["text", "number", "select", "boolean"].includes(type)) return false;
    if (option.required !== undefined && typeof option.required !== "boolean") return false;
    if (type === "select") {
      if (!Array.isArray(option.choices) || option.choices.length < 1 || option.choices.length > 30) return false;
      const choices = option.choices;
      if (choices.some((choice) => typeof choice !== "string" || !choice.trim() || choice.trim().length > 80)) return false;
      if (new Set(choices.map((choice) => choice.trim())).size !== choices.length) return false;
    } else if (option.choices !== undefined && (!Array.isArray(option.choices) || option.choices.length !== 0)) return false;
    if (type === "number") {
      if (option.min !== undefined && (typeof option.min !== "number" || !Number.isFinite(option.min))) return false;
      if (option.max !== undefined && (typeof option.max !== "number" || !Number.isFinite(option.max))) return false;
      if (typeof option.min === "number" && typeof option.max === "number" && option.min > option.max) return false;
    } else if (option.min !== undefined || option.max !== undefined) return false;
    ids.add(id);
  }
  return true;
}

export function isValidCustomizationValues(options, values) {
  if (!isValidServiceOptions(options) || !values || typeof values !== "object" || Array.isArray(values)) return false;
  const definitions = new Map(options.map((option) => [option.id, option]));
  if (Object.keys(values).some((key) => !definitions.has(key))) return false;
  for (const option of options) {
    const value = values[option.id];
    if (value === undefined || value === null || value === "") {
      if (option.required) return false;
      continue;
    }
    if (option.type === "text" && (typeof value !== "string" || value.length > 500)) return false;
    if (option.type === "select" && (typeof value !== "string" || !option.choices.includes(value))) return false;
    if (option.type === "boolean" && typeof value !== "boolean" && value !== "true" && value !== "false") return false;
    if (option.type === "number") {
      if (typeof value !== "number" && typeof value !== "string") return false;
      const numeric = Number(value);
      if (!Number.isFinite(numeric) || (typeof option.min === "number" && numeric < option.min) || (typeof option.max === "number" && numeric > option.max)) return false;
    }
  }
  return true;
}

export function getGroupedBookingDurationMinutes(entries) {
  if (!Array.isArray(entries) || entries.length === 0) throw new Error("INVALID_DURATION");
  const durationsByService = new Map();
  for (const entry of entries) {
    const serviceId = entry?.serviceId;
    const duration = entry?.durationMinutes;
    if (typeof serviceId !== "string" || !serviceId || !Number.isInteger(duration) || duration < 5 || duration > 720) throw new Error("INVALID_DURATION");
    durationsByService.set(serviceId, Math.max(durationsByService.get(serviceId) || 0, duration));
  }
  const total = [...durationsByService.values()].reduce((sum, duration) => sum + duration, 0);
  if (!Number.isInteger(total) || total < 5 || total > 720) throw new Error("INVALID_DURATION");
  return total;
}

export function getBookingLockIds(providerId, eventDate, eventTime, durationMinutes) {
  if (typeof providerId !== "string" || !providerId.trim() || providerId.includes("/")) throw new Error("INVALID_PROVIDER");
  if (!isValidEventDate(eventDate) || !isValidEventTime(eventTime)) throw new Error("INVALID_EVENT_TIME");
  if (!Number.isInteger(durationMinutes) || durationMinutes < 5 || durationMinutes > 720) throw new Error("INVALID_DURATION");
  const startMinute = Number(eventTime.slice(0, 2)) * 60 + Number(eventTime.slice(3, 5));
  const endMinute = startMinute + durationMinutes;
  if (endMinute >= 1440) throw new Error("INVALID_EVENT_TIME");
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
