export const isPhone = window.matchMedia("(pointer: coarse)").matches;
// Browsers only hand out the camera on https.
export const hasCamera = isPhone && Boolean(navigator.mediaDevices);
