/**
 * Tracks whether the app has already rendered once in this browser tab.
 * The preloader only plays when the very first page of a visit (or a refresh) is the home page.
 */
let booted = false;
export const isBooted = () => booted;
export const markBooted = () => { booted = true; };
