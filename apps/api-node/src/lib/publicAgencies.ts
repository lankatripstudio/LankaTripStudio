import { z } from "zod";

// Internal supplier approval does not record current permission to publish an agency or its packages.
// Operations adds a supplier here after reviewing both and removes it when the evidence expires.
export const publicAgencyIds = [...new Set((process.env.PUBLIC_AGENCY_SUPPLIER_IDS ?? "").split(",")
  .map((id) => id.trim().toLowerCase())
  .filter((id) => z.uuid().safeParse(id).success))];
