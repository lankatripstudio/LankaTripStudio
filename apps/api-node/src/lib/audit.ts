import { id, now } from "./core";

type Action = "Added" | "Modified" | "Deleted";
export function auditData(action: Action, entityName: string, entityId: string, before: unknown, after: unknown) {
  return { Id: id(), TimestampUtc: now(), ActorUserId: "system", ActorRole: "System",
    Action: action, EntityName: entityName, EntityId: entityId,
    BeforeJson: before == null ? null : JSON.stringify(before),
    AfterJson: after == null ? null : JSON.stringify(after), Source: "API" };
}
