import { isNative } from "./platform";

const blobToBase64 = (blob) =>
    new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).split(",")[1] || "");
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(blob);
    });

// Saves / downloads a file.
//   browser: the normal download.
//   Android app: a WebView cannot download a blob, so the file is written to the app cache and the Android share sheet opens
//   (Save to Drive / Files, WhatsApp, e-mail ...).
export const saveFile = async (filename, blob) => {
    if (!isNative()) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        return;
    }
    const [{ Filesystem, Directory }, { Share }] = await Promise.all([import("@capacitor/filesystem"), import("@capacitor/share")]);
    const data = await blobToBase64(blob);
    const written = await Filesystem.writeFile({ path: filename, data, directory: Directory.Cache });
    await Share.share({ title: filename, dialogTitle: filename, url: written.uri });
};
