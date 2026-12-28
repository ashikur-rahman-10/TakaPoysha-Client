import Swal from "sweetalert2";

// Yes / no question in the app's own style (instead of window.confirm). Resolves true when confirmed.
export const confirmAction = async (L, text) => {
    const res = await Swal.fire({
        title: L.confirmTitle,
        text,
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: L.confirmYes,
        cancelButtonText: L.cancel,
        reverseButtons: true,
        focusCancel: true,
        // follow the light / dark theme of the app
        background: "oklch(var(--b1))",
        color: "oklch(var(--bc))",
        buttonsStyling: false,
        customClass: { actions: "gap-2", confirmButton: "btn btn-error", cancelButton: "btn btn-ghost border border-base-300" },
    });
    return res.isConfirmed;
};
