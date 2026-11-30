export function isValidEventDate(value: unknown): value is string;
export function isValidEventTime(value: unknown): value is string;
export function getBookingLockIds(providerId: string, eventDate: string, eventTime: string, durationMinutes: number): string[];
export function canTransitionOrderStatus(currentStatus: unknown, nextStatus: unknown, actor: "customer" | "provider" | "admin"): boolean;

export function getOrderNextStatuses(currentStatus: unknown, actor: "customer" | "provider" | "admin"): string[];
