// lab-tray.js — khay của Xưởng phân tử, lưu trên máy để bảng tra cứu thêm nguyên tố từ bất cứ trang nào
// (không cần chuyển trang, không mất bài đang làm).
const KEY = 'goc-phan-tu.labTray';
const MAX = 12;
const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };
let tray = read();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(tray)); } catch {} document.dispatchEvent(new CustomEvent('labtray', { detail: { ...tray } })); };

export const getTray = () => tray;
export const trayKeys = () => Object.keys(tray).filter((k) => tray[k] > 0);
export function addToTray(sym, n = 1) { tray[sym] = Math.min(MAX, (tray[sym] || 0) + n); save(); return tray[sym]; }
export function removeFromTray(sym) { if (tray[sym]) { tray[sym]--; if (!tray[sym]) delete tray[sym]; save(); } }
export function clearTray() { tray = {}; save(); }
