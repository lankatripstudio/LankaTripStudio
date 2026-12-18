import { redirect } from "next/navigation";

export const instant = false;

// This admin page was removed; old bookmarks go to the overview.
export default function Removed() { redirect("/admin"); }
