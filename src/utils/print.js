// "Export PDF": opens the browser print dialog (choose "Save as PDF").
// Printing always uses the Light theme, so a Dark mode screen still gives a clean white page.
// This also keeps Bangla text and charts correct, because the browser draws them.
const printAsPdf = () => {
    const root = document.documentElement;
    const previous = root.getAttribute("data-theme");
    const restore = () => {
        root.setAttribute("data-theme", previous || "light");
        window.removeEventListener("afterprint", restore);
    };
    window.addEventListener("afterprint", restore);
    root.setAttribute("data-theme", "light");
    setTimeout(() => window.print(), 150);
};

export default printAsPdf;
