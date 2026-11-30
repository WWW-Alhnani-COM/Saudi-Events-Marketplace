import test from "node:test";
import assert from "node:assert/strict";
import { isValidEventDate, isValidEventTime, getBookingLockIds, canTransitionOrderStatus, getOrderNextStatuses, isValidServiceOptions, isValidCustomizationValues, getGroupedBookingDurationMinutes } from "../app/lib/booking-rules.mjs";

test("event dates reject impossible calendar dates", () => {
  assert.equal(isValidEventDate("2027-02-28"), true);
  assert.equal(isValidEventDate("2027-02-29"), false);
  assert.equal(isValidEventDate("2027-13-01"), false);
  assert.equal(isValidEventDate("2027-04-31"), false);
});

test("event times require a real 24-hour clock value", () => {
  assert.equal(isValidEventTime("09:05"), true);
  assert.equal(isValidEventTime("24:00"), false);
  assert.equal(isValidEventTime("9:05"), false);
});

test("booking locks cover every five-minute bucket touched by the service", () => {
  assert.deepEqual(getBookingLockIds("provider-1", "2027-01-01", "18:02", 60), [
    "provider-1_2027-01-01_18-00", "provider-1_2027-01-01_18-05", "provider-1_2027-01-01_18-10",
    "provider-1_2027-01-01_18-15", "provider-1_2027-01-01_18-20", "provider-1_2027-01-01_18-25",
    "provider-1_2027-01-01_18-30", "provider-1_2027-01-01_18-35", "provider-1_2027-01-01_18-40",
    "provider-1_2027-01-01_18-45", "provider-1_2027-01-01_18-50", "provider-1_2027-01-01_18-55",
    "provider-1_2027-01-01_19-00",
  ]);
});

test("booking locks reject invalid duration and end times beyond midnight", () => {
  assert.throws(() => getBookingLockIds("provider-1", "2027-01-01", "23:00", 60), /INVALID_EVENT_TIME/);
  assert.throws(() => getBookingLockIds("provider-1", "2027-01-01", "10:00", 4), /INVALID_DURATION/);
});

test("customer, provider and admin transitions follow the order lifecycle", () => {
  assert.equal(canTransitionOrderStatus("new", "cancelled", "customer"), true);
  assert.equal(canTransitionOrderStatus("accepted", "cancelled", "customer"), false);
  assert.equal(canTransitionOrderStatus("new", "completed", "provider"), false);
  assert.equal(canTransitionOrderStatus("accepted", "in_progress", "provider"), true);
  assert.equal(canTransitionOrderStatus("in_progress", "completed", "provider"), true);
  assert.equal(canTransitionOrderStatus("completed", "cancelled", "admin"), false);
  assert.equal(canTransitionOrderStatus("new", "cancelled", "admin"), true);
});

test("provider next-status choices expose only valid next steps", () => {
  assert.deepEqual(getOrderNextStatuses("new", "provider"), ["pending", "accepted", "rejected"]);
  assert.deepEqual(getOrderNextStatuses("completed", "provider"), []);
});

test("service option schemas reject duplicate IDs, invalid labels and malformed choices", () => {
  assert.equal(isValidServiceOptions([{ id: "color", label: "اللون", type: "select", choices: ["أبيض", "ذهبي"], required: true }]), true);
  assert.equal(isValidServiceOptions([{ id: "same", label: "أ", type: "text" }, { id: "same", label: "ب", type: "text" }]), false);
  assert.equal(isValidServiceOptions([{ id: "x", label: " ", type: "text" }]), false);
  assert.equal(isValidServiceOptions([{ id: "x", label: "لون", type: "select", choices: ["أبيض", "أبيض"] }]), false);
  assert.equal(isValidServiceOptions([{ id: "x", label: "رقم", type: "number", min: 10, max: 2 }]), false);
  assert.equal(isValidServiceOptions(Array.from({ length: 21 }, (_, i) => ({ id: "f" + i, label: "حقل", type: "text" }))), false);
});

test("customization values must match their declared types, choices and required fields", () => {
  const schema = [
    { id: "color", label: "اللون", type: "select", choices: ["أبيض", "ذهبي"], required: true },
    { id: "guests", label: "الضيوف", type: "number", min: 1, max: 500 },
    { id: "note", label: "ملاحظات", type: "text" },
  ];
  assert.equal(isValidCustomizationValues(schema, { color: "ذهبي", guests: "20" }), true);
  assert.equal(isValidCustomizationValues(schema, { color: "أسود" }), false);
  assert.equal(isValidCustomizationValues(schema, {}), false);
  assert.equal(isValidCustomizationValues(schema, { color: "أبيض", extra: "x" }), false);
});

test("grouped booking duration sums distinct services but not duplicate pricing rows", () => {
  assert.equal(getGroupedBookingDurationMinutes([
    { serviceId: "hall", durationMinutes: 120 },
    { serviceId: "hall", durationMinutes: 120 },
    { serviceId: "catering", durationMinutes: 60 },
  ]), 180);
  assert.throws(() => getGroupedBookingDurationMinutes([{ serviceId: "hall", durationMinutes: 720 }, { serviceId: "photo", durationMinutes: 60 }]), /INVALID_DURATION/);
});
