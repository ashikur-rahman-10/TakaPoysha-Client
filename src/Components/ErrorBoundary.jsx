import React from "react";

// If one screen crashes, show a message instead of a blank page.
// (Error boundaries must be class components; this is the only one in the app.)
class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { error: null };
    }

    static getDerivedStateFromError(error) {
        return { error };
    }

    componentDidCatch(error, info) {
        console.error("Screen crashed:", error, info);
    }

    render() {
        if (!this.state.error) return this.props.children;
        const bn = localStorage.getItem("lang") === "bn";

        return (
            <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 p-6 text-center">
                <div className="text-lg font-semibold text-error">{bn ? "কিছু একটা সমস্যা হয়েছে" : "Something went wrong"}</div>
                <div className="text-sm opacity-70 max-w-md break-words">{String(this.state.error.message || this.state.error)}</div>
                <div className="flex gap-2">
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => this.setState({ error: null })}>
                        {bn ? "আবার চেষ্টা করুন" : "Try again"}
                    </button>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => window.location.reload()}>
                        {bn ? "রিফ্রেশ" : "Reload"}
                    </button>
                </div>
            </div>
        );
    }
}

export default ErrorBoundary;
