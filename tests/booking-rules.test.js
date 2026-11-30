const test = require("node:test");
const assert = require("node:assert/strict");
const { isValidEventDate, isValidEventTime, getBookingLockIds, canTransitionOrderStatus } = require("../app/lib/booking-rules.js");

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
  assert.throws(() => getBookingLockIds("provider-1", "2027-01-01", "23:00", 120), /INVALID_EVENT_TIME/);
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
  const { getOrderNextStatuses } = require("../app/lib/booking-rules.js");
  assert.deepEqual(getOrderNextStatuses("new", "provider"), ["pending", "accepted", "rejected"]);
  assert.deepEqual(getOrderNextStatuses("completed", "provider"), []);
});
