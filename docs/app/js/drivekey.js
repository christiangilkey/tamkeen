export const DRIVE_API_KEY="";export function driveMediaUrl(t,e=""){return!/^[A-Za-z0-9_-]{10,200}$/.test(String(t??""))||!/^[A-Za-z0-9_-]{20,100}$/.test(String(e??""))?"":`https://www.googleapis.com/drive/v3/files/${t}?alt=media&key=${e}`}
//# sourceMappingURL=drivekey.js.map
