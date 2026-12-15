import React from "react";

// Small wrapper around the daisyUI modal
const Modal = ({ open, title, onClose, children, wide = false }) => {
    if (!open) return null;

    return (
        <div className="modal modal-open">
            <div className={`modal-box bg-base-100 text-base-content ${wide ? "max-w-3xl w-11/12" : "max-w-lg w-11/12"} max-h-[90vh] overflow-x-hidden`}>
                <h3 className="font-bold text-lg mb-3">{title}</h3>
                {children}
            </div>
            <div className="modal-backdrop" onClick={onClose}></div>
        </div>
    );
};

export default Modal;
