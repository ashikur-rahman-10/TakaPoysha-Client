import React from "react";

// Small wrapper around the daisyUI modal
const Modal = ({ open, title, onClose, children, wide = false }) => {
    if (!open) return null;

    return (
        <div className="modal modal-open modal-bottom sm:modal-middle">
            <div className={`modal-box bg-base-100 text-base-content w-full sm:w-11/12 ${wide ? "sm:max-w-3xl" : "sm:max-w-lg"} max-h-[90dvh] overflow-x-hidden p-4 sm:p-6`}>
                <h3 className="font-bold text-lg mb-3 break-words">{title}</h3>
                {children}
            </div>
            <div className="modal-backdrop" onClick={onClose}></div>
        </div>
    );
};

export default Modal;
