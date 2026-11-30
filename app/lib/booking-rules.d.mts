export function isValidEventDate(value: unknown): value is string;
export function isValidEventTime(value: unknown): value is string;
export function getBookingLockIds(providerId: string, eventDate: string, eventTime: string, durationMinutes: number): string[];
export function canTransitionOrderStatus(currentStatus: unknown, nextStatus: unknown, actor: "customer" | "provider" | "admin"): boolean;

export function getOrderNextStatuses(currentStatus: unknown, actor: "customer" | "provider" | "admin"): string[];

export type ServiceOptionDefinition = {
  id: string;
  label: string;
  type: "text" | "number" | "select" | "boolean";
  required?: boolean;
  choices?: string[];
  min?: number;
  max?: number;
};
export function isValidServiceOptions(options: unknown): options is ServiceOptionDefinition[];
export function isValidCustomizationValues(options: unknown, values: unknown): boolean;
export function getGroupedBookingDurationMinutes(entries: { serviceId: string; durationMinutes: number }[]): number;
