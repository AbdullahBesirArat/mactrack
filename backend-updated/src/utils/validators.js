export const isMac = (s='') => /^([0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}$/.test(String(s).trim());
export const isEmail = (s='') => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(s).trim());